<script setup lang="ts">
	const { user, logout } = useAuth();
	const { isDark, toggleTheme } = usePlanodayTheme();
	const { icons } = useAppConfig().ui;
	const mounted = ref(false);
	const leaving = ref(false);
	const logoutError = ref('');

	onMounted(() => {
		mounted.value = true;
	});

	async function leave() {
		leaving.value = true;
		logoutError.value = '';
		try {
			await logout();
		} catch {
			logoutError.value = 'Не удалось выйти. Проверьте подключение и попробуйте ещё раз.';
		} finally {
			leaving.value = false;
		}
	}
</script>

<template>
	<header
		class="flex min-h-14 items-center justify-end gap-1.5 border-b border-shell-border bg-muted px-[clamp(1rem,5vw,3rem)] py-1"
	>
		<PlanodayLogo compact class="mr-auto md:hidden" />
		<UButton
			color="neutral"
			variant="ghost"
			square
			:icon="mounted && isDark ? icons.dark : icons.light"
			:aria-label="mounted && isDark ? 'Включить светлую тему' : 'Включить тёмную тему'"
			:ui="{ leadingIcon: 'size-5' }"
			class="size-11 justify-center rounded-lg text-muted enabled:cursor-pointer"
			@click="toggleTheme"
		/>
		<span aria-hidden="true" class="h-5 w-px bg-shell-border" />
		<UPopover
			:content="{ side: 'bottom', align: 'end', sideOffset: 6 }"
			:ui="{
				content:
					'z-20 w-60 max-w-[calc(100vw-2rem)] max-h-(--reka-popover-content-available-height) overflow-y-auto rounded-lg bg-white p-1 dark:bg-elevated dark:shadow-lg dark:shadow-black/40 dark:ring-accented',
			}"
		>
			<UButton
				color="neutral"
				variant="ghost"
				square
				aria-label="Меню профиля: Пользователь"
				class="group size-11 justify-center rounded-full p-0 enabled:cursor-pointer"
			>
				<span
					aria-hidden="true"
					class="grid size-[2.125rem] place-items-center rounded-full bg-primary/12 text-base font-bold text-primary group-aria-expanded:ring-2 group-aria-expanded:ring-primary/50"
				>
					П
				</span>
			</UButton>

			<template #content="{ close }">
				<div aria-label="Меню профиля" role="group">
					<div
						class="mb-1 grid gap-1 border-b border-shell-border px-2.5 pt-2.5 pb-3 wrap-anywhere"
					>
						<strong class="font-semibold text-highlighted">Пользователь</strong>
						<p class="text-[0.8125rem] text-muted">{{ user?.email }}</p>
					</div>
					<UButton
						to="/profile"
						color="neutral"
						variant="ghost"
						icon="i-lucide-user-round"
						:ui="{ leadingIcon: 'size-5' }"
						class="min-h-11 w-full gap-2.5 px-2.5 text-[0.9375rem] font-normal text-highlighted dark:hover:bg-accented/60"
						@click="close"
					>
						Профиль
					</UButton>
					<UButton
						color="error"
						variant="ghost"
						icon="i-lucide-log-out"
						:ui="{ leadingIcon: 'size-5' }"
						:loading="leaving"
						:disabled="leaving"
						class="min-h-11 w-full gap-2.5 px-2.5 text-[0.9375rem] font-normal text-[#b94147] enabled:cursor-pointer dark:text-red-400"
						@click="leave"
					>
						Выйти
					</UButton>
					<p v-if="logoutError" role="alert" class="px-2.5 py-1 text-sm text-error">
						{{ logoutError }}
					</p>
				</div>
			</template>
		</UPopover>
	</header>
</template>
