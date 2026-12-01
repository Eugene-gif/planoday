<template>
	<UApp
		:toaster="{
			position: 'top-center',
			duration: 2000,
			ui: {
				base: 'mx-auto w-max max-w-full',
				viewport: 'top-[max(0.75rem,env(safe-area-inset-top))]',
			},
		}"
	>
		<NuxtLayout>
			<NuxtPage />
		</NuxtLayout>
	</UApp>
</template>
