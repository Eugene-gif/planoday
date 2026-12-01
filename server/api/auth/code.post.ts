import { transportClientHash } from '../../auth/credentials';
import {
	assertSameOrigin,
	authError,
	getCodeSecret,
	preventAuthCaching,
	readAuthBody,
} from '../../auth/http';
import { sendLoginCode } from '../../auth/postbox';
import { getDatabase } from '../../database';
import {
	loginCodeRetryAfter,
	rejectLoginCodeDelivery,
	reserveLoginCode,
} from '../../database/auth';

export default defineEventHandler(async (event) => {
	preventAuthCaching(event);
	assertSameOrigin(event);
	const { email } = await readAuthBody(event);
	const secret = getCodeSecret(event);
	const db = await getDatabase(event);
	// Local proxies use the app-wide budget. Only direct public peers get a per-client budget.
	const clientHash = transportClientHash(secret, event.node.req.socket.remoteAddress);
	const reservation = reserveLoginCode(db, email, secret, clientHash);

	if ('retryAfter' in reservation) {
		setResponseHeader(event, 'Retry-After', reservation.retryAfter);
		throw authError(429, reservation.error, { retryAfter: reservation.retryAfter });
	}

	try {
		await sendLoginCode(event, email, reservation.code);
	} catch (error) {
		rejectLoginCodeDelivery(db, email, reservation);
		console.error('Postbox delivery failed', error instanceof Error ? error.name : 'Unknown error');
		throw authError(503, 'CODE_DELIVERY_FAILED');
	}

	return { retryAfter: loginCodeRetryAfter(db, email) };
});
