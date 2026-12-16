<script setup lang="ts">
	import { computed } from "vue";
	import IconClock from "@pay-simple/components/icons/IconClock.vue";
	import { useInvoiceCountdown } from "@pay-simple/views/payerForm/composables/useInvoiceCountdown";
	import { formatDeadline } from "@pay-simple/utils/helpers/date";

	const { expiresAt, startedAt } = defineProps<{
		expiresAt: string;
		startedAt: string;
	}>();

	const { isOver, isUrgent, isVisible, formattedTime } = useInvoiceCountdown(
		() => expiresAt,
		() => startedAt
	);

	const deadline = computed<string>(() => formatDeadline(expiresAt));
</script>

<template>
	<template v-if="isVisible">
		<div v-if="deadline" class="row">
			<span class="row__label">{{ $t("Pay until") }}</span>
			<time class="row__value" :datetime="expiresAt">{{ deadline }}</time>
		</div>
		<div class="row">
			<span class="row__label">{{ isOver ? $t("Payment time has expired") : $t("Time to pay") }}</span>
			<span
				class="row__timer"
				:class="{ 'row__timer--urgent': isUrgent, 'row__timer--over': isOver }"
				role="timer"
				:aria-label="$t('Time to pay')"
			>
				<icon-clock class="row__icon" />
				<time :datetime="expiresAt">{{ formattedTime }}</time>
			</span>
		</div>
	</template>
</template>

<style scoped lang="scss">
	.row {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 12px;
		color: $main-text-grey-color;
		font-size: 16px;
		font-weight: 400;
		line-height: 130%;
		animation: row-in 0.4s cubic-bezier(0.22, 1, 0.36, 1) backwards;
		@include mediamax(480) {
			flex-direction: column;
			align-items: flex-start;
			gap: 4px;
			font-size: 14px;
		}
		&__label {
			@include mediamax(480) {
				opacity: 0.6;
			}
		}
		&__value {
			color: $main-title-color;
			font-variant-numeric: tabular-nums;
		}
		&__timer {
			--accent: #{$main-text-link-and-price-color};
			display: inline-flex;
			align-items: center;
			gap: 6px;
			padding: 4px 10px 4px 8px;
			border-radius: 100px;
			background-color: color-mix(in srgb, var(--accent) 10%, transparent);
			color: var(--accent);
			font-weight: 600;
			font-variant-numeric: tabular-nums;
			white-space: nowrap;
			transition:
				color 0.4s ease,
				background-color 0.4s ease;
			&--urgent {
				--accent: #e8890c;
			}
			&--over {
				--accent: #e5484d;
			}
		}
		&__icon {
			width: 16px;
			height: 16px;
		}
		&__timer--urgent &__icon {
			animation: row-pulse 1.6s ease-in-out infinite;
		}
		@media (prefers-reduced-motion: reduce) {
			animation: none;
			&__timer--urgent &__icon {
				animation: none;
			}
		}
	}

	@keyframes row-in {
		from {
			opacity: 0;
			transform: translateY(-4px);
		}
	}

	@keyframes row-pulse {
		50% {
			transform: scale(0.85);
			opacity: 0.7;
		}
	}
</style>
