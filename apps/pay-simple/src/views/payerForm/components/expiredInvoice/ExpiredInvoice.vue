<script setup lang="ts">
	import { computed } from "vue";
	import { UiButton, UiCopyText } from "@dv.net/ui-kit";
	import WrapperBlock from "@pay-shared/components/payerForm/wrapperBlock/WrapperBlock.vue";
	import IconHourglass from "@pay-simple/components/icons/IconHourglass.vue";
	import { formatFiatAmount } from "@pay-shared/utils/helpers/fiat";
	import { formatDeadline } from "@pay-simple/utils/helpers/date";

	const {
		orderId = null,
		amount = null,
		currency,
		expiresAt = null,
		returnUrl = null,
		isPaid = false
	} = defineProps<{
		orderId?: string | null;
		amount?: number | null;
		currency: string;
		expiresAt?: string | null;
		returnUrl?: string | null;
		isPaid?: boolean;
	}>();

	const deadline = computed<string>(() => formatDeadline(expiresAt));

	const goBack = () => {
		if (returnUrl) window.location.href = returnUrl;
	};
</script>

<template>
	<wrapper-block>
		<section class="expired" aria-labelledby="expired-title">
			<div class="expired__head">
				<div class="expired__badge">
					<icon-hourglass class="expired__icon" />
				</div>
				<h2 id="expired-title" class="expired__title">{{ $t("Invoice has expired") }}</h2>
				<p class="expired__text">{{ $t("Invoice expired description") }}</p>
			</div>

			<div v-if="isPaid" class="paid" role="status">
				<span class="paid__dot" aria-hidden="true" />
				<div class="paid__info">
					<span class="paid__title">{{ $t("Payment received") }}</span>
					<span class="paid__text">{{ $t("Expired invoice paid hint") }}</span>
				</div>
			</div>

			<dl class="details">
				<div v-if="orderId" class="details__row">
					<dt>{{ $t("Order number") }}</dt>
					<dd class="details__value">
						<span class="details__id">{{ orderId }}</span>
						<ui-copy-text :copied-text="orderId" color-icon="#A4A5B1" />
					</dd>
				</div>
				<div v-if="amount != null" class="details__row">
					<dt>{{ $t("Sum") }}</dt>
					<dd class="details__value details__value--amount">{{ formatFiatAmount(amount, currency) }}</dd>
				</div>
				<div v-if="deadline" class="details__row">
					<dt>{{ $t("Valid until") }}</dt>
					<dd class="details__value">
						<time :datetime="expiresAt ?? undefined">{{ deadline }}</time>
					</dd>
				</div>
			</dl>

			<ui-button
				v-if="returnUrl"
				class="expired__action"
				size="lg"
				mode="neutral"
				left-icon-name="arrow-back"
				@click="goBack"
			>
				{{ $t("Return to store") }}
			</ui-button>
		</section>
	</wrapper-block>
</template>

<style scoped lang="scss">
	$ease-out: cubic-bezier(0.22, 1, 0.36, 1);

	.expired {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 24px;
		max-width: 480px;
		margin: 0 auto;
		padding: 24px 0 8px;
		animation: expired-in 0.45s $ease-out backwards;
		@include mediamax(480) {
			gap: 20px;
			padding: 8px 0 0;
		}
		&__head {
			display: flex;
			flex-direction: column;
			align-items: center;
			gap: 8px;
			text-align: center;
		}
		&__badge {
			--accent: #e8890c;
			@extend .center;
			width: 64px;
			height: 64px;
			margin-bottom: 8px;
			border-radius: 20px;
			border: 1px solid color-mix(in srgb, var(--accent) 18%, transparent);
			background: linear-gradient(
				180deg,
				color-mix(in srgb, var(--accent) 6%, #fff) 0%,
				color-mix(in srgb, var(--accent) 14%, #fff) 100%
			);
			box-shadow:
				0 8px 20px -10px color-mix(in srgb, var(--accent) 55%, transparent),
				inset 0 1px 0 rgba(255, 255, 255, 0.8);
			color: var(--accent);
			@include mediamax(480) {
				width: 56px;
				height: 56px;
				border-radius: 18px;
			}
		}
		&__icon {
			width: 30px;
			height: 30px;
			animation: hourglass-flip 0.9s cubic-bezier(0.65, 0, 0.35, 1) 0.35s backwards;
			@include mediamax(480) {
				width: 26px;
				height: 26px;
			}
		}
		&__title {
			color: $main-title-color;
			font-size: 20px;
			font-weight: 600;
			line-height: 24px;
			@include mediamax(768) {
				font-size: 18px;
			}
		}
		&__text {
			max-width: 400px;
			color: $main-text-grey-color;
			font-size: 14px;
			font-weight: 400;
			line-height: 20px;
		}
		&__action {
			width: 100%;
			max-width: 320px;
			@include mediamax(680) {
				max-width: none;
			}
		}
	}

	.paid {
		display: flex;
		align-items: flex-start;
		gap: 12px;
		width: 100%;
		padding: 12px 16px;
		border-radius: 12px;
		border: 1px solid rgba(25, 104, 229, 0.16);
		background-color: rgba(25, 104, 229, 0.05);
		&__dot {
			flex-shrink: 0;
			width: 8px;
			height: 8px;
			margin-top: 7px;
			border-radius: 50%;
			background-color: $main-text-link-and-price-color;
			box-shadow: 0 0 0 4px rgba(25, 104, 229, 0.15);
		}
		&__info {
			display: flex;
			flex-direction: column;
			gap: 2px;
		}
		&__title {
			color: $main-title-color;
			font-size: 14px;
			font-weight: 600;
			line-height: 20px;
		}
		&__text {
			color: $main-text-grey-color;
			font-size: 13px;
			font-weight: 400;
			line-height: 18px;
		}
	}

	.details {
		display: flex;
		flex-direction: column;
		gap: 12px;
		width: 100%;
		padding: 16px 20px;
		border-radius: 12px;
		border: 1px solid #e1e8f1;
		background-color: #f7f9fb;
		@include mediamax(480) {
			padding: 14px 16px;
		}
		&__row {
			display: flex;
			align-items: center;
			justify-content: space-between;
			gap: 16px;
			min-height: 24px;
			color: $main-text-grey-color;
			font-size: 14px;
			font-weight: 400;
			line-height: 20px;
			@include mediamax(680) {
				flex-direction: column;
				align-items: flex-start;
				gap: 2px;
			}
		}
		&__value {
			display: flex;
			align-items: center;
			gap: 8px;
			min-width: 0;
			color: $main-title-color;
			font-weight: 500;
			font-variant-numeric: tabular-nums;
			&--amount {
				color: $main-text-link-and-price-color;
				font-size: 16px;
				font-weight: 600;
			}
		}
		&__id {
			overflow: hidden;
			text-overflow: ellipsis;
			white-space: nowrap;
			@include mediamax(680) {
				overflow: visible;
				text-overflow: unset;
				white-space: normal;
				overflow-wrap: anywhere;
			}
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.expired,
		.expired__icon {
			animation: none;
		}
	}

	@keyframes hourglass-flip {
		from {
			transform: rotate(-180deg);
		}
	}

	@keyframes expired-in {
		from {
			opacity: 0;
			transform: translateY(6px);
		}
	}
</style>
