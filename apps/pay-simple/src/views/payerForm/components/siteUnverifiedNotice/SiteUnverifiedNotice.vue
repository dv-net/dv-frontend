<script setup lang="ts">
	import { computed } from "vue";
	import IconWarningTriangle from "@pay-simple/components/icons/IconWarningTriangle.vue";

	const { host = "", compact = false } = defineProps<{
		host?: string;
		compact?: boolean;
	}>();

	const hasHost = computed(() => Boolean(host));
</script>

<template>
	<section class="notice" :class="{ 'notice--compact': compact }" role="status">
		<icon-warning-triangle class="notice__icon" />
		<div class="notice__body">
			<h2 class="notice__title">{{ $t("Shop site is not verified") }}</h2>
			<p class="notice__text">
				<template v-if="hasHost">{{ $t("Unverified shop site warning", { host }) }}</template>
				<template v-else>{{ $t("Unverified shop site warning without host") }}</template>
			</p>
		</div>
	</section>
</template>

<style scoped lang="scss">
	.notice {
		display: flex;
		align-items: flex-start;
		gap: 12px;
		padding: 16px 20px;
		border-radius: 16px;
		border: 1px solid #f3c2c2;
		background-color: #fff5f5;
		@include mediamax(480) {
			gap: 10px;
			padding: 12px 14px;
		}
		&--compact {
			padding: 16px;
			@include mediamax(480) {
				padding: 14px;
			}
		}
		&__icon {
			flex-shrink: 0;
			width: 20px;
			height: 20px;
			margin-top: 1px;
			color: #d14343;
		}
		&__body {
			display: flex;
			flex-direction: column;
			gap: 4px;
			min-width: 0;
		}
		&__title {
			margin: 0;
			color: #b42318;
			font-size: 15px;
			font-weight: 600;
			line-height: 130%;
			@include mediamax(480) {
				font-size: 14px;
			}
		}
		&__text {
			margin: 0;
			color: #7a2e2e;
			font-size: 14px;
			font-weight: 400;
			line-height: 140%;
			overflow-wrap: anywhere;
			@include mediamax(480) {
				font-size: 13px;
			}
		}
	}
</style>
