import { safeAuthReturnTo, type AuthSignInResult } from '#shared/auth';
import { generateSessionToken, sessionHash } from '../../auth/credentials';
import {
	assertSameOrigin,
	authError,
	getCodeSecret,
	preventAuthCaching,
	readAuthBody,
	writeSessionCookie,
} from '../../auth/http';
import { getDatabase } from '../../database';
import { verifyLoginCode } from '../../database/auth';

export default defineEventHandler(async (event) => {
	preventAuthCaching(event);
	assertSameOrigin(event);
	const { email, code, returnTo } = await readAuthBody(event);
	if (typeof code !== 'string' || !/^\d{6}$/u.test(code)) {
		throw authError(400, 'INVALID_CODE_FORMAT');
	}

	const secret = getCodeSecret(event);
	const db = await getDatabase(event);
	const token = generateSessionToken();
	const verification = verifyLoginCode(db, email, code, secret, sessionHash(token));
	if ('error' in verification) {
		throw authError(400, verification.error, { attemptsLeft: verification.attemptsLeft });
	}

	writeSessionCookie(event, token);
	return {
		user: verification.user,
		redirectTo: safeAuthReturnTo(returnTo),
		accountCreated: verification.accountCreated,
	} satisfies AuthSignInResult;
});
