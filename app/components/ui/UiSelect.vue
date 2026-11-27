<script setup lang="ts">
	defineProps<{
		id: string;
		items: { label: string; value: string }[];
	}>();

	const value = defineModel<string>({ required: true });
</script>

<template>
	<USelect :id="id" v-model="value" :items="items" />
</template>
