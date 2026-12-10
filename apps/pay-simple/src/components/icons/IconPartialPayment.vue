<script setup lang="ts">
	import { computed } from "vue";

	/** 0..1 share of the circle to fill */
	const { progress = 0.3 } = defineProps<{ progress?: number }>();

	const PIE_RADIUS = 4.5;
	const PIE_LENGTH = 2 * Math.PI * PIE_RADIUS;

	const dashArray = computed<string>(() => `${Math.min(Math.max(progress, 0), 1) * PIE_LENGTH} ${PIE_LENGTH}`);
</script>

<template>
	<svg viewBox="0 0 24 24" width="24" height="24" fill="none" aria-hidden="true">
		<circle cx="12" cy="12" r="9" stroke="currentColor" stroke-width="2" />
		<circle
			class="pie"
			cx="12"
			cy="12"
			:r="PIE_RADIUS"
			stroke="currentColor"
			:stroke-width="PIE_RADIUS * 2"
			:stroke-dasharray="dashArray"
			transform="rotate(-90 12 12)"
		/>
	</svg>
</template>

<style scoped lang="scss">
	.pie {
		transition: stroke-dasharray 0.6s cubic-bezier(0.22, 1, 0.36, 1);
		@media (prefers-reduced-motion: reduce) {
			transition: none;
		}
	}
</style>
