import type { H3Event } from 'h3';
import { normalizeEmail, sessionLifetimeSeconds } from './credentials';

const sessionCookieName = 'planoday_session';
const maxAuthBodyBytes = 4 * 1024;

export function authError(
	statusCode: number,
	code: string,
	details?: { retryAfter?: number; attemptsLeft?: number },
) {
	return createError({
		statusCode,
		data: { code, ...details },
	});
}

export function preventAuthCaching(event: H3Event): void {
	setResponseHeader(event, 'Cache-Control', 'no-store');
}

export function assertSameOrigin(event: H3Event): void {
	const fetchSite = getRequestHeader(event, 'sec-fetch-site');
	const origin = getRequestHeader(event, 'origin');
	if (
		(fetchSite && fetchSite !== 'same-origin') ||
		(origin !== undefined && origin !== getRequestURL(event).origin)
	) {
		throw authError(403, 'FORBIDDEN');
	}
}

interface AuthBody {
	email?: unknown;
	code?: unknown;
	returnTo?: unknown;
}

export async function readAuthBody(event: H3Event): Promise<AuthBody & { email: string }> {
	const mediaType = getRequestHeader(event, 'content-type')?.split(';')[0]?.trim().toLowerCase();
	if (mediaType !== 'application/json') throw authError(415, 'UNSUPPORTED_MEDIA_TYPE');

	const request = event.node.req;
	const rejectLargeBody = () => {
		setResponseHeader(event, 'Connection', 'close');
		request.resume();
		return authError(413, 'BODY_TOO_LARGE');
	};
	if (Number(request.headers['content-length']) > maxAuthBodyBytes) throw rejectLargeBody();

	const chunks: Buffer[] = [];
	let size = 0;
	for await (const incoming of request.iterator({ destroyOnReturn: false })) {
		const chunk = Buffer.from(incoming);
		size += chunk.length;
		if (size > maxAuthBodyBytes) throw rejectLargeBody();
		chunks.push(chunk);
	}

	let body: AuthBody | null;
	try {
		body = JSON.parse(Buffer.concat(chunks).toString('utf8'));
	} catch {
		throw authError(400, 'INVALID_BODY');
	}

	const email = normalizeEmail(body?.email);
	if (!email) throw authError(400, 'INVALID_EMAIL');
	return { email, code: body?.code, returnTo: body?.returnTo };
}

export function getCodeSecret(event: H3Event): string {
	const { authCodeSecret } = useRuntimeConfig(event);
	if (!authCodeSecret || authCodeSecret.length < 32) throw authError(503, 'AUTH_UNAVAILABLE');
	return authCodeSecret;
}

export function readSessionToken(event: H3Event): string | undefined {
	const token = getCookie(event, sessionCookieName);
	if (token && /^[A-Za-z0-9_-]{43}$/u.test(token)) return token;
}

export function writeSessionCookie(event: H3Event, token: string): void {
	setCookie(event, sessionCookieName, token, {
		httpOnly: true,
		secure: !import.meta.dev || getRequestProtocol(event) === 'https',
		sameSite: 'lax',
		path: '/',
		maxAge: token ? sessionLifetimeSeconds : 0,
	});
}
