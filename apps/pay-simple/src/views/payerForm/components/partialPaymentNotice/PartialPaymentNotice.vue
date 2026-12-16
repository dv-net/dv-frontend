<script setup lang="ts">
	import { computed, useId } from "vue";
	import { formatFiatAmount } from "@pay-shared/utils/helpers/fiat";

	const { paid, total, due, currency } = defineProps<{
		paid: number;
		total: number | null;
		due: number | null;
		currency: string;
	}>();

	const RING_SIZE = 40;
	const RING_STROKE = 4;
	const RING_RADIUS = (RING_SIZE - RING_STROKE) / 2;
	const RING_LENGTH = 2 * Math.PI * RING_RADIUS;

	const gradientId = `partial-ring-${useId()}`;

	const progress = computed<number>(() => {
		if (!total) return 0;
		return Math.min(Math.max(paid / total, 0), 1);
	});
	const percent = computed<number>(() => Math.floor(progress.value * 100));
	const dashOffset = computed<number>(() => RING_LENGTH * (1 - progress.value));
</script>

<template>
	<section class="notice" role="status">
		<div
			class="ring"
			role="progressbar"
			:aria-label="$t('Payment partially received')"
			aria-valuemin="0"
			aria-valuemax="100"
			:aria-valuenow="percent"
		>
			<svg class="ring__svg" :viewBox="`0 0 ${RING_SIZE} ${RING_SIZE}`" aria-hidden="true">
				<defs>
					<linearGradient :id="gradientId" x1="0" y1="0" x2="1" y2="1">
						<stop offset="0%" stop-color="#4b8df8" />
						<stop offset="100%" stop-color="#1968e5" />
					</linearGradient>
				</defs>
				<circle
					class="ring__track"
					:cx="RING_SIZE / 2"
					:cy="RING_SIZE / 2"
					:r="RING_RADIUS"
					:stroke-width="RING_STROKE"
				/>
				<circle
					class="ring__arc"
					:cx="RING_SIZE / 2"
					:cy="RING_SIZE / 2"
					:r="RING_RADIUS"
					:stroke="`url(#${gradientId})`"
					:stroke-width="RING_STROKE"
					:stroke-dasharray="RING_LENGTH"
					:stroke-dashoffset="dashOffset"
					:style="{ '--ring-length': RING_LENGTH }"
				/>
			</svg>
			<span class="ring__value">{{ percent }}%</span>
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
	</section>
</template>

<style scoped lang="scss">
	$ease-out: cubic-bezier(0.22, 1, 0.36, 1);

	.notice {
		display: flex;
		align-items: center;
		gap: 14px;
		padding: 10px 10px 10px 16px;
		border-radius: 14px;
		border: 1px solid $main-border-color;
		background-color: $form-background;
		box-shadow: 0 1px 2px rgba(16, 24, 40, 0.04);
		animation: notice-in 0.45s $ease-out backwards;
		@include mediamax(576) {
			flex-wrap: wrap;
			gap: 10px 12px;
			padding: 12px;
		}
		&__info {
			display: flex;
			flex-direction: column;
			gap: 2px;
			flex: 1;
			min-width: 0;
			@include mediamax(576) {
				flex-basis: calc(100% - 52px);
			}
		}
		&__title {
			color: $main-title-color;
			font-size: 15px;
			font-weight: 600;
			line-height: 20px;
		}
		&__text {
			color: $main-text-grey-color;
			font-size: 13px;
			font-weight: 400;
			line-height: 18px;
		}
		&__due {
			display: flex;
			flex-direction: column;
			align-items: flex-end;
			flex-shrink: 0;
			gap: 0;
			padding: 6px 14px;
			border-radius: 10px;
			background-color: color-mix(in srgb, $main-text-link-and-price-color 7%, transparent);
			@include mediamax(576) {
				flex-direction: row;
				align-items: baseline;
				justify-content: space-between;
				width: 100%;
			}
		}
		&__due-label {
			color: $main-text-grey-color;
			font-size: 11px;
			font-weight: 500;
			line-height: 14px;
			white-space: nowrap;
			@include mediamax(576) {
				font-size: 13px;
			}
		}
		&__due-amount {
			color: $main-text-link-and-price-color;
			font-size: 20px;
			font-weight: 600;
			line-height: 26px;
			letter-spacing: -0.01em;
			white-space: nowrap;
			font-variant-numeric: tabular-nums;
		}
	}

	.ring {
		position: relative;
		flex-shrink: 0;
		width: 40px;
		height: 40px;
		&__svg {
			width: 100%;
			height: 100%;
			transform: rotate(-90deg);
			fill: none;
		}
		&__track {
			stroke: color-mix(in srgb, $main-text-link-and-price-color 12%, transparent);
		}
		&__arc {
			stroke-linecap: round;
			transition: stroke-dashoffset 0.8s $ease-out;
			animation: ring-draw 1s $ease-out 0.15s backwards;
		}
		&__value {
			position: absolute;
			inset: 0;
			@extend .center;
			color: $main-title-color;
			font-size: 11px;
			font-weight: 600;
			line-height: 1;
			letter-spacing: -0.02em;
			font-variant-numeric: tabular-nums;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.notice {
			animation: none;
		}
		.ring__arc {
			transition: none;
			animation: none;
		}
	}

	@keyframes notice-in {
		from {
			opacity: 0;
			transform: translateY(-4px);
		}
	}

	@keyframes ring-draw {
		from {
			stroke-dashoffset: var(--ring-length);
		}
	}
</style>
