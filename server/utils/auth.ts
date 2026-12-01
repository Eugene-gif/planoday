import type { AuthUser } from '#shared/auth';
import type { H3Event } from 'h3';
import { sessionHash } from '../auth/credentials';
import { authError, preventAuthCaching, readSessionToken, writeSessionCookie } from '../auth/http';
import { getDatabase } from '../database';
import { refreshSession } from '../database/auth';

export async function requireAuthUser(event: H3Event): Promise<AuthUser> {
	preventAuthCaching(event);
	const token = readSessionToken(event);
	if (!token) throw authError(401, 'UNAUTHORIZED');

	const user = refreshSession(await getDatabase(event), sessionHash(token));
	if (!user) throw authError(401, 'UNAUTHORIZED');

	writeSessionCookie(event, token);
	return user;
}
