<script setup lang="ts">
	import { computed } from "vue";
	import { formatFiatAmount } from "@pay-shared/utils/helpers/fiat";
	import IconPartialPayment from "@pay-simple/components/icons/IconPartialPayment.vue";

	const { paid, total, due, currency } = defineProps<{
		paid: number;
		total: number | null;
		due: number | null;
		currency: string;
	}>();

	const progress = computed<number>(() => {
		if (!total) return 0;
		return Math.min(Math.max(paid / total, 0), 1);
	});
</script>

<template>
	<section class="notice" role="status">
		<div class="notice__head">
			<div class="notice__icon">
				<icon-partial-payment :progress="progress" />
			</div>
			<div class="notice__info">
				<h3 class="notice__title">{{ $t("Payment partially received") }}</h3>
				<p class="notice__text">
					{{
						$t("Partial payment description", {
							paid: formatFiatAmount(paid, currency),
							total: formatFiatAmount(total, currency)
						})
					}}
				</p>
			</div>
			<div class="notice__due">
				<span class="notice__due-label">{{ $t("Left to pay") }}</span>
				<span class="notice__due-amount">{{ formatFiatAmount(due, currency) }}</span>
			</div>
		</div>
		<div
			class="notice__progress"
			role="progressbar"
			:aria-label="$t('Payment partially received')"
			aria-valuemin="0"
			aria-valuemax="100"
			:aria-valuenow="Math.round(progress * 100)"
		>
			<div class="notice__progress-fill" :style="{ '--progress': progress }" />
		</div>
	</section>
</template>

<style scoped lang="scss">
	.notice {
		display: flex;
		flex-direction: column;
		gap: 16px;
		padding: 20px;
		border-radius: 14px;
		border: 1px solid rgba(25, 104, 229, 0.16);
		background: linear-gradient(135deg, rgba(25, 104, 229, 0.08) 0%, rgba(25, 104, 229, 0.02) 100%);
		@include mediamax(480) {
			padding: 16px;
			gap: 14px;
		}
		&__head {
			display: flex;
			align-items: center;
			gap: 16px;
			@include mediamax(576) {
				flex-wrap: wrap;
				gap: 12px;
			}
		}
		&__icon {
			@extend .center;
			flex-shrink: 0;
			width: 44px;
			height: 44px;
			border-radius: 12px;
			background-color: $form-background;
			color: $main-text-link-and-price-color;
			box-shadow: 0 2px 8px rgba(25, 104, 229, 0.12);
			@include mediamax(480) {
				width: 40px;
				height: 40px;
			}
		}
		&__info {
			display: flex;
			flex-direction: column;
			gap: 2px;
			flex: 1;
			min-width: 0;
			@include mediamax(576) {
				flex-basis: calc(100% - 56px);
			}
		}
		&__title {
			color: $main-title-color;
			font-size: 16px;
			font-weight: 600;
			line-height: 22px;
		}
		&__text {
			color: $main-text-grey-color;
			font-size: 14px;
			font-weight: 400;
			line-height: 20px;
		}
		&__due {
			display: flex;
			flex-direction: column;
			align-items: flex-end;
			flex-shrink: 0;
			gap: 2px;
			padding-left: 16px;
			border-left: 1px solid rgba(25, 104, 229, 0.16);
			@include mediamax(576) {
				flex-direction: row;
				align-items: baseline;
				justify-content: space-between;
				width: 100%;
				padding: 12px 0 0;
				border-left: unset;
				border-top: 1px solid rgba(25, 104, 229, 0.16);
			}
		}
		&__due-label {
			color: $main-text-grey-color;
			font-size: 12px;
			font-weight: 500;
			line-height: 16px;
			white-space: nowrap;
			@include mediamax(576) {
				font-size: 14px;
			}
		}
		&__due-amount {
			color: $main-text-link-and-price-color;
			font-size: 24px;
			font-weight: 600;
			line-height: 32px;
			white-space: nowrap;
			font-variant-numeric: tabular-nums;
			@include mediamax(480) {
				font-size: 20px;
				line-height: 28px;
			}
		}
		&__progress {
			height: 6px;
			border-radius: 100px;
			background-color: rgba(25, 104, 229, 0.12);
			overflow: hidden;
		}
		&__progress-fill {
			height: 100%;
			border-radius: inherit;
			background: linear-gradient(90deg, #1968e5 0%, #4b8df8 100%);
			width: calc(var(--progress) * 100%);
			transition: width 0.6s cubic-bezier(0.22, 1, 0.36, 1);
			animation: progress-in 0.9s cubic-bezier(0.22, 1, 0.36, 1) 0.15s backwards;
			@media (prefers-reduced-motion: reduce) {
				transition: none;
				animation: none;
			}
		}
	}

	@keyframes progress-in {
		from {
			width: 0;
		}
	}
</style>
