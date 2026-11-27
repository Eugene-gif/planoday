<script setup lang="ts">
	defineProps<{
		sections?: { label: string; to: { name: string } }[];
		sectionActive?: boolean;
	}>();

	const themes = [
		{ label: 'Как в системе', value: 'system' },
		{ label: 'Светлая', value: 'light' },
		{ label: 'Тёмная', value: 'dark' },
	];
	const colorMode = useColorMode();
	const themeId = useId();
	const { logout } = useAuth();
	const leaving = ref(false);
	const logoutError = ref('');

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
	<UPopover
		:content="sections ? { align: 'end' } : { side: 'top', align: 'start' }"
		:ui="{ content: 'w-52 p-2' }"
	>
		<UButton
			v-if="sections"
			aria-label="Дополнительные разделы и настройки"
			:color="sectionActive ? 'primary' : 'neutral'"
			:variant="sectionActive ? 'soft' : 'ghost'"
			class="size-11 justify-center focus-visible:outline-2 focus-visible:outline-primary"
		>
			<svg
				class="size-5"
				xmlns="http://www.w3.org/2000/svg"
				viewBox="0 0 24 24"
				aria-hidden="true"
				focusable="false"
				fill="currentColor"
			>
				<circle cx="5" cy="12" r="1.5" />
				<circle cx="12" cy="12" r="1.5" />
				<circle cx="19" cy="12" r="1.5" />
			</svg>
		</UButton>
		<UButton v-else color="neutral" variant="ghost" class="min-h-11 w-full px-3">
			Настройки
		</UButton>

		<template #content="{ close }">
			<div class="grid gap-2" aria-label="Настройки Planoday">
				<ul v-if="sections" class="grid gap-1 border-b border-default pb-2">
					<li v-for="section in sections" :key="section.to.name">
						<NuxtLink
							:to="section.to"
							class="flex min-h-10 items-center rounded-md px-2 hover:bg-elevated focus-visible:ring-2 focus-visible:ring-primary aria-[current=page]:bg-primary/10 aria-[current=page]:font-semibold aria-[current=page]:text-primary"
							@click="close"
						>
							{{ section.label }}
						</NuxtLink>
					</li>
				</ul>
				<div class="grid gap-1">
					<label :for="themeId" class="px-2 text-sm font-medium">Тема</label>
					<UiSelect :id="themeId" v-model="colorMode.preference" :items="themes" />
				</div>
				<UiButton
					color="neutral"
					variant="ghost"
					:loading="leaving"
					:disabled="leaving"
					@click="leave"
				>
					Выйти
				</UiButton>
				<p v-if="logoutError" role="alert" class="px-2 text-sm text-error">
					{{ logoutError }}
				</p>
			</div>
		</template>
	</UPopover>
</template>
