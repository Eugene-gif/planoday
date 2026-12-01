<script setup lang="ts">
	definePageMeta({ layout: false });
	useSeoMeta({ title: 'Вход и регистрация · Planoday' });
	useHead({
		htmlAttrs: { class: 'bg-muted dark:bg-neutral-950' },
		bodyAttrs: { class: 'bg-muted dark:bg-neutral-950' },
	});
	const { isDark } = usePlanodayTheme();
	const mounted = ref(false);
	onMounted(() => {
		mounted.value = true;
	});
</script>

<template>
	<main
		class="grid min-h-dvh justify-items-center bg-muted px-[clamp(1rem,5vw,3rem)] py-8 md:place-items-center md:py-[clamp(1rem,5vw,3rem)] dark:bg-neutral-950"
	>
		<div
			class="relative grid w-full max-w-md gap-[1.125rem] self-start rounded-[0.75rem] border border-[#d5deea] bg-default p-[clamp(1.25rem,5vw,2rem)] shadow-sm md:gap-7 md:self-center dark:rounded-xl dark:border-muted"
		>
			<UColorModeButton
				variant="ghost"
				square
				:aria-label="mounted && isDark ? 'Включить светлую тему' : 'Включить тёмную тему'"
				class="absolute top-2.5 right-2.5 size-11 cursor-pointer justify-center text-toned"
			/>
			<header class="grid justify-items-center gap-[0.35rem] text-center">
				<PlanodayLogo />
				<p class="text-sm/[1.3] text-toned">Простой план для сложных дел.</p>
			</header>
			<AuthLoginForm />
		</div>
	</main>
</template>
