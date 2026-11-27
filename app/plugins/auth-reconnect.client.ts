export default defineNuxtPlugin(() => {
	const router = useRouter();
	const { user, checked, refreshSession } = useAuth();

	window.addEventListener('online', async () => {
		await refreshSession();

		if (checked.value) {
			const redirect = authRedirect(router.currentRoute.value, Boolean(user.value));
			if (redirect) {
				await router.replace(redirect);
			}
		}
	});
});
