<script setup lang="ts">
	definePageMeta({ layout: false });
	useSeoMeta({ title: 'Вход и регистрация · Planoday' });
</script>

<template>
	<main
		class="mx-auto grid min-h-dvh w-full max-w-3xl content-start gap-12 px-5 py-6 md:gap-24 md:px-8 md:py-10"
	>
		<p class="text-2xl font-semibold tracking-tight text-highlighted">Planoday</p>
		<AuthLoginForm class="mx-auto w-full max-w-80" />
	</main>
</template>
