<script setup lang="ts">
	const overflowSections = [
		{ label: 'Привычки', to: '/habits', icon: 'habits' },
		{ label: 'Заметки', to: '/notes', icon: 'notes' },
	] as const;

	const primarySections = [
		{ label: 'Сегодня', to: '/today', icon: 'today' },
		{ label: 'Входящие', to: '/inbox', icon: 'inbox' },
		{ label: 'Календарь', to: '/calendar', icon: 'calendar' },
		...overflowSections,
	] as const;

	const secondarySections = [
		{ label: 'Архив', to: '/archive', icon: 'i-lucide-archive' },
		{ label: 'Корзина', to: '/trash', icon: 'i-lucide-trash-2' },
	];

	const collapsed = useState('planoday-sidebar-collapsed', () => false);
</script>

<template>
	<div class="min-h-dvh md:flex">
		<nav
			aria-label="Разделы Planoday"
			class="fixed inset-x-0 bottom-0 z-10 flex border-t border-shell-border bg-muted pt-1 pr-[max(0.125rem,env(safe-area-inset-right))] pb-[calc(0.25rem+env(safe-area-inset-bottom))] pl-[max(0.125rem,env(safe-area-inset-left))] md:sticky md:top-0 md:h-dvh md:shrink-0 md:flex-col md:overflow-x-hidden md:overflow-y-auto md:border-t-0 md:border-r md:px-2 md:pt-6 md:pb-0 motion-safe:md:transition-[width] motion-safe:md:duration-200 motion-safe:md:ease-in-out"
			:class="collapsed ? 'md:w-[58px]' : 'md:w-52'"
			:data-collapsed="collapsed"
		>
			<div class="mb-5 hidden px-[7px] md:flex">
				<PlanodayLogo compact :mark-only="collapsed" />
			</div>

			<ul
				id="planoday-primary-sections"
				class="primary-sections grid min-w-0 flex-1 grid-cols-5 md:flex-none md:grid-cols-1 md:gap-1"
			>
				<li v-for="section in primarySections" :key="section.to" :class="`nav-${section.icon}`">
					<NuxtLink
						:to="section.to"
						class="section-link flex min-h-[3.375rem] flex-col items-center justify-center gap-1 text-center text-[0.6875rem] md:min-h-11 md:flex-row md:justify-start md:gap-3 md:px-3 md:text-base"
					>
						<SectionIcon :name="section.icon" />
						<span class="sidebar-label">{{ section.label }}</span>
					</NuxtLink>
				</li>
			</ul>

			<ul
				id="planoday-secondary-sections"
				class="mt-3 hidden gap-1 border-t border-shell-border pt-3 md:grid"
			>
				<li v-for="section in secondarySections" :key="section.to">
					<NuxtLink :to="section.to" class="section-link flex min-h-11 items-center gap-3 px-3">
						<UIcon :name="section.icon" class="size-[1.125rem] shrink-0" aria-hidden="true" />
						<span class="sidebar-label">{{ section.label }}</span>
					</NuxtLink>
				</li>
			</ul>
			<div class="-mx-2 mt-auto hidden shrink-0 pt-3 md:block">
				<UButton
					color="neutral"
					variant="ghost"
					icon="i-lucide-chevron-left"
					:ui="{ leadingIcon: 'size-[18px] shrink-0' }"
					:aria-expanded="!collapsed"
					:aria-label="collapsed ? 'Развернуть' : 'Свернуть'"
					aria-controls="planoday-primary-sections planoday-secondary-sections"
					class="sidebar-toggle min-h-[52px] w-full gap-3 rounded-none border-t border-shell-border bg-accented/55 px-5 text-base font-normal text-toned hover:bg-accented focus-visible:outline-offset-[-2px] enabled:cursor-pointer"
					@click="collapsed = !collapsed"
				>
					<span class="sidebar-label" aria-hidden="true">Свернуть</span>
				</UButton>
			</div>
			<LayoutActions
				:overflow-sections="overflowSections"
				:secondary-sections="secondarySections"
			/>
		</nav>

		<div class="min-w-0 flex-1">
			<LayoutHeader />
			<main class="px-3 pt-4 pb-[calc(4.5rem+env(safe-area-inset-bottom))] md:px-[60px] md:py-8">
				<div class="max-w-7xl">
					<slot />
				</div>
			</main>
		</div>
	</div>
</template>

<style scoped>
	.section-link {
		border-radius: var(--ui-radius);
		color: var(--ui-text-muted);
	}

	.section-link:hover {
		background-color: var(--ui-bg-elevated);
	}

	.section-link[aria-current='page'] {
		background-color: color-mix(in srgb, var(--ui-primary) 10%, transparent);
		color: var(--ui-primary);
	}

	.section-link:focus-visible {
		outline: 2px solid var(--ui-primary);
		outline-offset: -2px;
	}

	@media (width < 22.5rem) {
		.primary-sections {
			grid-template-columns: repeat(4, minmax(0, 1fr));
		}

		.nav-notes {
			display: none;
		}
	}

	@media (width < 20rem) {
		.primary-sections {
			grid-template-columns: repeat(3, minmax(0, 1fr));
		}

		.nav-habits {
			display: none;
		}
	}

	@media (width >= 48rem) {
		.sidebar-label {
			flex-shrink: 0;
			white-space: nowrap;
		}

		[data-collapsed='true'] .sidebar-label {
			opacity: 0;
		}

		[data-collapsed='true'] .sidebar-toggle :deep([data-slot='leadingIcon']) {
			rotate: 180deg;
		}

		.section-link[aria-current='page'] {
			font-weight: 600;
		}
	}

	@media (width >= 48rem) and (prefers-reduced-motion: no-preference) {
		.sidebar-label {
			transition: opacity 120ms ease-in-out;
		}

		.sidebar-toggle :deep([data-slot='leadingIcon']) {
			transition: rotate 200ms ease-in-out;
		}
	}
</style>
