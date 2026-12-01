import type { AuthSignInResult, AuthUser } from '#shared/auth';

type AuthSession = {
	user: AuthUser | null;
	checked: boolean;
};

function isUnauthorized(error: unknown) {
	return (
		typeof error === 'object' && error !== null && 'statusCode' in error && error.statusCode === 401
	);
}

export function useAuth() {
	const session = useState<AuthSession>('auth-session', () => ({ user: null, checked: false }));
	const revision = useState('auth-revision', () => 0);
	const user = computed(() => session.value.user);
	const checked = computed(() => session.value.checked);
	const requestFetch = useRequestFetch();
	const requestEvent = useRequestEvent();
	const router = useRouter();
	const toast = useToast();

	async function refreshSession() {
		const requestRevision = revision.value;

		try {
			const response = await requestFetch.raw<{ user: AuthUser }>('/api/auth/session', {
				retry: false,
			});
			if (revision.value === requestRevision && response._data) {
				session.value = { user: response._data.user, checked: true };

				if (import.meta.server) {
					for (const cookie of response.headers.getSetCookie()) {
						requestEvent?.node.res.appendHeader('set-cookie', cookie);
					}
				}
			}
		} catch (error) {
			if (revision.value === requestRevision && isUnauthorized(error)) {
				session.value = { user: null, checked: true };
			}
		}
	}

	async function signIn(email: string, code: string, returnTo: string) {
		const response = await $fetch<AuthSignInResult>('/api/auth/verify', {
			method: 'POST',
			body: { email, code, returnTo },
		});
		revision.value += 1;
		session.value = { user: response.user, checked: true };
		await router.replace(response.redirectTo);

		toast.add({ title: 'Вы вошли в Planoday', color: 'success', icon: 'i-lucide-check' });
		if (response.accountCreated) {
			// The top-center toaster places the newest notification above the others.
			toast.add({ title: 'Аккаунт создан', color: 'success', icon: 'i-lucide-check' });
		}
	}

	async function logout() {
		try {
			await $fetch('/api/auth/logout', { method: 'POST' });
		} catch (error) {
			if (!isUnauthorized(error)) {
				throw error;
			}
		}

		revision.value += 1;
		session.value = { user: null, checked: true };
		await router.replace('/sign-in');
	}

	return { user, checked, refreshSession, signIn, logout };
}
