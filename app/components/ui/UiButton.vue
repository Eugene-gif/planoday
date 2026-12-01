<script setup lang="ts">
	withDefaults(
		defineProps<{
			type?: 'button' | 'submit' | 'reset';
			variant?: 'solid' | 'soft' | 'ghost' | 'link';
			disabled?: boolean;
			loading?: boolean;
		}>(),
		{ type: 'button', variant: 'soft' },
	);
</script>

<template>
	<UButton :type="type" :variant="variant" :disabled="disabled" :loading="loading">
		<slot />
	</UButton>
</template>
