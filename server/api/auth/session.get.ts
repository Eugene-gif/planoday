import { requireAuthUser } from '../../utils/auth';

export default defineEventHandler(async (event) => ({
	user: await requireAuthUser(event),
}));
