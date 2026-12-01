export default defineAppConfig({
	ui: {
		colors: {
			primary: 'blue',
			neutral: 'slate',
		},
		button: {
			defaultVariants: {
				variant: 'soft',
			},
		},
		input: {
			defaultVariants: {
				variant: 'subtle',
			},
		},
		toast: {
			slots: {
				root: 'bg-elevated px-3.5 py-2.5',
				wrapper: 'min-w-0 w-auto',
				title: 'text-sm/[1.3]',
				description: 'text-sm/[1.3] text-default',
				icon: 'size-[1.125rem]',
				close: 'size-7 justify-center rounded-md hover:bg-black/5 dark:hover:bg-white/10',
				progress: '[&>[data-slot=base]]:h-0.5',
			},
			defaultVariants: {
				orientation: 'horizontal',
				close: { 'aria-label': 'Закрыть уведомление' },
			},
			variants: {
				color: {
					success: {
						root: 'bg-[#f2f8f4] ring-[#b9d1c3] dark:bg-[color:color-mix(in_srgb,var(--ui-success)_12%,var(--ui-bg-elevated))] dark:ring-success/30',
						icon: 'text-[#176944] dark:text-success',
					},
					error: {
						root: 'bg-[#fff0f1] ring-[#e8bbc0] dark:bg-[color:color-mix(in_srgb,var(--ui-error)_12%,var(--ui-bg-elevated))] dark:ring-error/30',
						icon: 'text-[#a72831] dark:text-error',
					},
					info: {
						root: 'bg-[#eaf5ff] ring-[#9ccbed] dark:bg-[color:color-mix(in_srgb,var(--ui-info)_12%,var(--ui-bg-elevated))] dark:ring-info/30',
						icon: 'text-[#075884] dark:text-info',
					},
				},
			},
		},
	},
});
