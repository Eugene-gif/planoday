<script setup lang="ts">
	defineProps<{ compact?: boolean; markOnly?: boolean }>();
</script>

<template>
	<div
		class="inline-flex items-center gap-px font-bold tracking-[-0.045em] text-highlighted"
		:class="compact ? 'text-2xl leading-7' : 'text-[2rem] leading-tight'"
		role="img"
		aria-label="Planoday"
	>
		<!-- oxfmt-ignore -->
		<img src="/planoday-mark.svg" alt="" :width="compact ? 28 : 37" :height="compact ? 28 : 37" class="shrink-0">
		<span
			class="shrink-0 motion-safe:transition-opacity motion-safe:duration-[120ms]"
			:class="{ 'opacity-0': markOnly }"
		>
			<span class="text-[#005dfe]">lan</span>oday
		</span>
	</div>
</template>
