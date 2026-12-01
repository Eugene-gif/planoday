export default defineNuxtConfig({
	modules: ['@nuxt/ui', '@nuxt/eslint'],
	css: ['~/assets/css/main.css'],
	compatibilityDate: '2026-11-26',
	devtools: { enabled: false },
	colorMode: {
		preference: 'system',
	},
	runtimeConfig: {
		databasePath: '',
		postboxAccessKeyId: '',
		postboxAccessKeySecret: '',
		authCodeSecret: '',
	},
	nitro: {
		serverAssets: [{ baseName: 'drizzle', dir: './drizzle' }],
	},
	app: {
		head: {
			title: 'Planoday',
			htmlAttrs: { lang: 'ru' },
			link: [{ rel: 'icon', type: 'image/svg+xml', href: '/planoday-mark.svg' }],
		},
	},
	ui: {
		fonts: false,
	},
});
