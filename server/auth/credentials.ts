import { createHash, createHmac, randomBytes, randomInt, timingSafeEqual } from 'node:crypto';
import { BlockList, isIP } from 'node:net';
import { domainToASCII } from 'node:url';

export const codeLifetimeMs = 10 * 60_000;
export const codeResendMs = 30_000;
export const maxCodeAttempts = 5;
export const sessionLifetimeSeconds = 7 * 24 * 60 * 60;

const localPart = /^[a-z0-9!#$%&'*+/=?^_`{|}~-]+(?:\.[a-z0-9!#$%&'*+/=?^_`{|}~-]+)*$/u;
const domain = /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/u;

const privatePeers = new BlockList();
privatePeers.addSubnet('10.0.0.0', 8);
privatePeers.addSubnet('100.64.0.0', 10);
privatePeers.addSubnet('127.0.0.0', 8);
privatePeers.addSubnet('169.254.0.0', 16);
privatePeers.addSubnet('172.16.0.0', 12);
privatePeers.addSubnet('192.168.0.0', 16);
privatePeers.addAddress('::1', 'ipv6');
privatePeers.addSubnet('fc00::', 7, 'ipv6');
privatePeers.addSubnet('fe80::', 10, 'ipv6');

export function normalizeEmail(input: unknown): string | undefined {
	if (typeof input !== 'string') return;

	const [local, host, extra] = input.trim().toLowerCase().split('@');
	if (!local || !host || extra !== undefined || local.length > 64 || !localPart.test(local)) return;
	if (/[/:?#%\\\s]/u.test(host)) return;

	const asciiHost = domainToASCII(host);
	const normalized = `${local}@${asciiHost}`;
	if (normalized.length <= 254 && domain.test(asciiHost)) return normalized;
}

export function generateCode(): string {
	return randomInt(1_000_000).toString().padStart(6, '0');
}

export function codeDigest(secret: string, id: string, code: string): string {
	return createHmac('sha256', secret).update(`${id}:${code}`).digest('hex');
}

export function transportClientHash(secret: string, ip?: string): string | undefined {
	if (!ip) return;
	const family = isIP(ip);
	if (!family || privatePeers.check(ip, family === 4 ? 'ipv4' : 'ipv6')) return;

	return createHmac('sha256', secret).update(`transport-client:${ip}`).digest('hex');
}

export function isMatchingCode(secret: string, id: string, code: string, digest: string): boolean {
	return timingSafeEqual(
		Buffer.from(codeDigest(secret, id, code), 'hex'),
		Buffer.from(digest, 'hex'),
	);
}

export function generateSessionToken(): string {
	return randomBytes(32).toString('base64url');
}

export function sessionHash(token: string): string {
	return createHash('sha256').update(token).digest('hex');
}
