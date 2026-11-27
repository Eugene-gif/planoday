import { sessionHash } from '../../auth/credentials';
import {
	assertSameOrigin,
	preventAuthCaching,
	readSessionToken,
	writeSessionCookie,
} from '../../auth/http';
import { getDatabase } from '../../database';
import { revokeSession } from '../../database/auth';

export default defineEventHandler(async (event) => {
	preventAuthCaching(event);
	assertSameOrigin(event);
	const token = readSessionToken(event);
	if (token) revokeSession(await getDatabase(event), sessionHash(token));

	writeSessionCookie(event, '');
	return sendNoContent(event);
});
