<script setup lang="ts">
	const props = defineProps<{
		overflowSections: readonly {
			label: string;
			to: string;
			icon: 'habits' | 'notes';
		}[];
		secondarySections: readonly { label: string; to: string; icon: string }[];
	}>();

	const route = useRoute();
	const activePath = computed(() => route.path.replace(/\/$/u, ''));
	const activeOverflow = computed(() =>
		props.overflowSections.find((section) => section.to === activePath.value),
	);
	const secondaryActive = computed(() =>
		props.secondarySections.some((section) => section.to === activePath.value),
	);
</script>

<template>
	<div class="ml-0.5 w-[3.125rem] shrink-0 border-l border-shell-border pl-0.5 md:hidden">
		<UPopover
			:content="{ side: 'top', align: 'end', sideOffset: 10 }"
			:ui="{
				content:
					'z-20 w-56 max-w-[calc(100vw-1.75rem)] max-h-(--reka-popover-content-available-height) overflow-y-auto rounded-lg bg-white p-1 dark:bg-elevated dark:shadow-lg dark:shadow-black/40 dark:ring-accented',
			}"
		>
			<UButton
				color="neutral"
				variant="ghost"
				icon="i-lucide-ellipsis"
				aria-label="Ещё"
				:ui="{ leadingIcon: 'size-5' }"
				:class="{
					'more-active': secondaryActive,
					'more-active-notes': activeOverflow?.icon === 'notes',
					'more-active-habits': activeOverflow?.icon === 'habits',
				}"
				class="min-h-[3.375rem] w-full justify-center px-0 text-muted focus-visible:outline-primary enabled:cursor-pointer"
			/>

			<template #content="{ close }">
				<ul class="grid" aria-label="Дополнительные разделы Planoday">
					<li
						v-for="section in overflowSections"
						:key="section.to"
						class="overflow-section"
						:class="`overflow-${section.icon}`"
					>
						<NuxtLink :to="section.to" class="popover-item" @click="close">
							<SectionIcon :name="section.icon" menu />
							{{ section.label }}
						</NuxtLink>
					</li>
					<li v-for="section in secondarySections" :key="section.to">
						<NuxtLink :to="section.to" class="popover-item" @click="close">
							<UIcon :name="section.icon" class="size-5 shrink-0" aria-hidden="true" />
							{{ section.label }}
						</NuxtLink>
					</li>
				</ul>
			</template>
		</UPopover>
	</div>
</template>

<style scoped>
	.popover-item {
		display: flex;
		min-height: 2.75rem;
		align-items: center;
		gap: 0.625rem;
		padding-inline: 0.625rem;
		border-radius: var(--ui-radius);
		color: var(--ui-text);
		font-size: 0.9375rem;
	}

	.popover-item:hover {
		background-color: var(--ui-bg-elevated);
	}

	.dark .popover-item:hover {
		background-color: color-mix(in oklab, var(--ui-bg-accented) 60%, transparent);
	}

	.popover-item:focus-visible {
		outline: 2px solid var(--ui-primary);
		outline-offset: -2px;
	}

	.popover-item[aria-current='page'],
	.more-active {
		background-color: color-mix(in srgb, var(--ui-primary) 10%, transparent);
		color: var(--ui-primary);
	}

	.overflow-section {
		display: none;
	}

	@media (width < 22.5rem) {
		.overflow-notes {
			display: list-item;
		}

		.more-active-notes {
			background-color: color-mix(in srgb, var(--ui-primary) 10%, transparent);
			color: var(--ui-primary);
		}
	}

	@media (width < 20rem) {
		.overflow-habits {
			display: list-item;
		}

		.more-active-habits {
			background-color: color-mix(in srgb, var(--ui-primary) 10%, transparent);
			color: var(--ui-primary);
		}
	}
</style>
