import type { RouteLocationNormalized } from 'vue-router';
import { safeAuthReturnTo } from '#shared/auth';

export function requiresAuth(route: RouteLocationNormalized) {
	return route.matched.length > 0 && route.name !== 'sign-in';
}

export function authReturnTo(route: RouteLocationNormalized) {
	const returnTo = route.query.returnTo;

	// On an HTTP redirect the browser carries the original fragment to the sign-in URL.
	const fragmentStart = route.fullPath.indexOf('#');
	if (typeof returnTo === 'string' && !returnTo.includes('#') && fragmentStart !== -1) {
		return safeAuthReturnTo(returnTo + route.fullPath.slice(fragmentStart));
	}

	return safeAuthReturnTo(returnTo);
}

export function authRedirect(route: RouteLocationNormalized, signedIn: boolean) {
	if (route.name === 'sign-in') {
		return signedIn ? authReturnTo(route) : undefined;
	}

	if (requiresAuth(route) && !signedIn) {
		return {
			name: 'sign-in',
			query: { returnTo: safeAuthReturnTo(route.fullPath) },
		};
	}
}
