export default defineNuxtRouteMiddleware(async (to) => {
	if (to.name !== 'sign-in' && !requiresAuth(to)) {
		return;
	}

	if (import.meta.server) {
		useResponseHeader('cache-control').value = 'private, no-store';
	}

	const nuxt = useNuxtApp();
	const { user, checked, refreshSession } = useAuth();

	if (import.meta.server || !(nuxt.isHydrating && nuxt.payload.serverRendered)) {
		await refreshSession();
	}

	if (requiresAuth(to) && !checked.value) {
		throw createError({ statusCode: 503, message: 'Не удалось проверить сессию' });
	}

	const redirect = authRedirect(to, Boolean(user.value));
	if (redirect) {
		return navigateTo(redirect, { replace: true });
	}
});
