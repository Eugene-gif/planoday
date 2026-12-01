<script setup lang="ts">
	const value = defineModel<string>({ required: true });

	defineProps<{
		id: string;
		name: string;
		type?: 'text' | 'email';
		autocomplete?: 'email' | 'one-time-code' | 'off';
		placeholder?: string;
		required?: boolean;
	}>();

	const input = useTemplateRef('input');

	function focus(select = false) {
		const element = input.value?.inputRef;
		element?.focus();
		if (select) {
			element?.select();
		}
	}

	defineExpose({ focus });
</script>

<template>
	<UInput
		:id="id"
		ref="input"
		v-model="value"
		:name="name"
		:type="type"
		:autocomplete="autocomplete"
		:placeholder="placeholder"
		:required="required"
		:ui="{ base: 'min-h-11 text-base focus-visible:outline-2 focus-visible:outline-primary' }"
		class="w-full"
	/>
</template>
