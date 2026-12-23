<script setup lang="ts">
	import IconPaymentsCount from "@dv-admin/components/icons/dashboard/IconPaymentsCount.vue";
	import { getColorBorderRow } from "@dv-admin/utils/helpers/dashboard.ts";
	import { getDeclensionTransfers } from "@dv-admin/utils/helpers/declensions.ts";

	const { countMaxTransfers } = defineProps<{ countMaxTransfers: string }>();
</script>

<template>
	<div class="payments-count">
		<icon-payments-count
			class="payments-count__icon"
			:data-level="getColorBorderRow(countMaxTransfers)"
		/>
		<span class="payments-count__text">
			{{
				$t("Enough for {count} {unit}", {
					count: countMaxTransfers,
					unit: $t(getDeclensionTransfers(Number(countMaxTransfers)))
				})
			}}
		</span>
	</div>
</template>

<style scoped lang="scss">
	.payments-count {
		display: flex;
		align-items: center;
		gap: 8px;
		color: $black;
		font-size: 14px;
		font-weight: 500;
		padding-left: 12px;
		line-height: 20px;
		&__icon {
			flex-shrink: 0;
			color: #1f9649;
			&[data-level="orange"] {
				color: #ff9e00;
			}
			&[data-level="red"] {
				color: #dd4c1e;
			}
			&[data-level="red"] :deep(g rect:nth-child(n + 2)),
			&[data-level="orange"] :deep(g rect:last-child) {
				opacity: 0.12;
			}
			@media (prefers-reduced-motion: no-preference) {
				transition: color 0.3s;
				:deep(g rect) {
					transition: opacity 0.22s;
				}
				:deep(g rect:last-child) {
					transition-delay: 50ms;
				}
			}
		}
		&__text {
			word-break: break-word;
		}
	}
</style>
