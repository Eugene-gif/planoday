import { randomUUID } from 'node:crypto';
import { and, count, eq, gt, lte, min, sql } from 'drizzle-orm';
import type { AuthUser } from '#shared/auth';
import {
	codeDigest,
	codeLifetimeMs,
	codeResendMs,
	generateCode,
	isMatchingCode,
	maxCodeAttempts,
	sessionLifetimeSeconds,
} from '../auth/credentials';
import type { Database } from './index';
import { loginCodeRequests, loginCodes, sessions, users } from './schema';

// Limit mail deliveries over a rolling ten-minute window, including failed sends.
const deliveryWindowMs = 10 * 60_000;
const maxDeliveriesPerClient = 20;
const maxDeliveriesOverall = 200;

interface NewCode {
	id: string;
	code: string;
	previous: typeof loginCodes.$inferSelect | undefined;
}

type CodeReservation =
	| NewCode
	| { retryAfter: number; error: 'CODE_COOLDOWN' | 'CODE_RATE_LIMITED' };
type CodeVerification =
	| { user: AuthUser; accountCreated: boolean }
	| { error: 'CODE_INCORRECT'; attemptsLeft: number }
	| { error: 'CODE_UNAVAILABLE'; attemptsLeft?: undefined };

function remainingSeconds(deadline: number, now = Date.now()): number {
	return Math.max(0, Math.ceil((deadline - now) / 1000));
}

function resendAllowedAt(code: { issuedAt: number; lastRequestedAt: number }): number {
	return Math.max(code.issuedAt, code.lastRequestedAt) + codeResendMs;
}

export function loginCodeRetryAfter(db: Database, email: string): number {
	const current = db
		.select({ issuedAt: loginCodes.issuedAt, lastRequestedAt: loginCodes.lastRequestedAt })
		.from(loginCodes)
		.where(eq(loginCodes.email, email))
		.get();
	return current ? remainingSeconds(resendAllowedAt(current)) : 0;
}

export function reserveLoginCode(
	db: Database,
	email: string,
	secret: string,
	clientHash?: string,
): CodeReservation {
	return db.transaction(
		(tx) => {
			const now = Date.now();
			const previous = tx.select().from(loginCodes).where(eq(loginCodes.email, email)).get();
			const cooldown = previous ? remainingSeconds(resendAllowedAt(previous), now) : 0;
			if (cooldown) return { retryAfter: cooldown, error: 'CODE_COOLDOWN' };

			tx.delete(loginCodeRequests)
				.where(lte(loginCodeRequests.requestedAt, now - deliveryWindowMs))
				.run();

			const limits = [
				{ max: maxDeliveriesOverall },
				...(clientHash
					? [{ max: maxDeliveriesPerClient, filter: eq(loginCodeRequests.clientHash, clientHash) }]
					: []),
			];
			let retryAfter = 0;
			for (const { max, filter } of limits) {
				const usage = tx
					.select({ total: count(), oldest: min(loginCodeRequests.requestedAt) })
					.from(loginCodeRequests)
					.where(filter)
					.get();
				if (usage && usage.total >= max && usage.oldest !== null) {
					retryAfter = Math.max(retryAfter, remainingSeconds(usage.oldest + deliveryWindowMs, now));
				}
			}
			if (retryAfter) return { retryAfter, error: 'CODE_RATE_LIMITED' };

			const id = randomUUID();
			let code = generateCode();
			while (previous && isMatchingCode(secret, previous.id, code, previous.digest)) {
				code = generateCode();
			}

			const values = {
				id,
				digest: codeDigest(secret, id, code),
				issuedAt: now,
				lastRequestedAt: now,
				attempts: 0,
				invalidated: false,
			};
			tx.delete(loginCodes)
				.where(
					and(
						lte(loginCodes.issuedAt, now - codeLifetimeMs),
						lte(loginCodes.lastRequestedAt, now - codeResendMs),
					),
				)
				.run();
			tx.insert(loginCodes)
				.values({ email, ...values })
				.onConflictDoUpdate({ target: loginCodes.email, set: values })
				.run();
			tx.insert(loginCodeRequests)
				.values({ clientHash: clientHash ?? '', requestedAt: now })
				.run();

			return { id, code, previous };
		},
		{ behavior: 'immediate' },
	);
}

export function rejectLoginCodeDelivery(
	db: Database,
	email: string,
	{ id, previous }: NewCode,
): void {
	const canRestore =
		previous &&
		!previous.invalidated &&
		previous.attempts < maxCodeAttempts &&
		Date.now() < previous.issuedAt + codeLifetimeMs;
	const values = canRestore
		? {
				id: previous.id,
				digest: previous.digest,
				issuedAt: previous.issuedAt,
				attempts: previous.attempts,
			}
		: { invalidated: true };

	// Keep the new request's cooldown and leave a newer or consumed code untouched.
	db.update(loginCodes)
		.set(values)
		.where(
			and(eq(loginCodes.email, email), eq(loginCodes.id, id), eq(loginCodes.invalidated, false)),
		)
		.run();
}

export function verifyLoginCode(
	db: Database,
	email: string,
	code: string,
	secret: string,
	tokenHash: string,
): CodeVerification {
	return db.transaction(
		(tx) => {
			const now = Date.now();
			const challenge = tx.select().from(loginCodes).where(eq(loginCodes.email, email)).get();
			if (
				!challenge ||
				challenge.invalidated ||
				challenge.attempts >= maxCodeAttempts ||
				now >= challenge.issuedAt + codeLifetimeMs
			) {
				return { error: 'CODE_UNAVAILABLE' };
			}

			if (!isMatchingCode(secret, challenge.id, code, challenge.digest)) {
				const attempts = challenge.attempts + 1;
				tx.update(loginCodes).set({ attempts }).where(eq(loginCodes.email, email)).run();
				const attemptsLeft = maxCodeAttempts - attempts;
				return attemptsLeft > 0
					? { error: 'CODE_INCORRECT', attemptsLeft }
					: { error: 'CODE_UNAVAILABLE' };
			}

			tx.update(loginCodes).set({ invalidated: true }).where(eq(loginCodes.email, email)).run();

			let user = tx.select().from(users).where(eq(users.email, email)).get();
			const accountCreated = !user;
			if (!user) {
				user = { id: randomUUID(), email };
				tx.insert(users).values(user).run();
			}

			tx.delete(sessions).where(lte(sessions.expiresAt, now)).run();
			tx.insert(sessions)
				.values({ tokenHash, userId: user.id, expiresAt: now + sessionLifetimeSeconds * 1000 })
				.run();

			return { user: { id: user.id, email: user.email }, accountCreated };
		},
		{ behavior: 'immediate' },
	);
}

export function refreshSession(db: Database, tokenHash: string): AuthUser | undefined {
	return db.transaction(
		(tx) => {
			const now = Date.now();
			const expiresAt = now + sessionLifetimeSeconds * 1000;
			const session = tx
				.update(sessions)
				.set({ expiresAt: sql`max(${sessions.expiresAt}, ${expiresAt})` })
				.where(and(eq(sessions.tokenHash, tokenHash), gt(sessions.expiresAt, now)))
				.returning({ userId: sessions.userId })
				.get();

			if (!session) return;

			return tx
				.select({ id: users.id, email: users.email })
				.from(users)
				.where(eq(users.id, session.userId))
				.get();
		},
		{ behavior: 'immediate' },
	);
}

export function revokeSession(db: Database, tokenHash: string): void {
	db.delete(sessions).where(eq(sessions.tokenHash, tokenHash)).run();
}
