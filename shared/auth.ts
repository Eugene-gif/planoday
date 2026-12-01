export interface AuthUser {
	id: string;
	email: string;
}

export interface AuthSignInResult {
	user: AuthUser;
	redirectTo: string;
	accountCreated: boolean;
}

const sections = new Set([
	'/today',
	'/inbox',
	'/calendar',
	'/habits',
	'/notes',
	'/archive',
	'/trash',
	'/profile',
]);

export function safeAuthReturnTo(input: unknown): string {
	// Reject characters the URL parser can drop or interpret as path separators.
	// eslint-disable-next-line no-control-regex
	if (typeof input !== 'string' || /[\\\u0000-\u0020\u007f]/u.test(input)) return '/today';

	const [path = ''] = input.split(/[?#]/, 1);
	return sections.has(path.replace(/\/$/u, '')) ? input : '/today';
}
