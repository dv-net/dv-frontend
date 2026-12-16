<script setup lang="ts">
	import { computed } from "vue";
	import { UiButton } from "@dv.net/ui-kit";
	import IconLock from "@pay-simple/components/icons/IconLock.vue";
	import { useInvoiceCountdown } from "@pay-simple/views/payerForm/composables/useInvoiceCountdown";
	import { formatLockedRate } from "@pay-simple/utils/helpers/rateLock";
	import type { IPaySimpleRateLock } from "@pay-simple/utils/types/paySimple";

	type TRateLockState = "idle" | "loading" | "failed" | "locked";

	const {
		lock,
		fiatCurrency,
		isLoading = false,
		isFailed = false
	} = defineProps<{
		lock: IPaySimpleRateLock | null;
		fiatCurrency: string;
		isLoading?: boolean;
		isFailed?: boolean;
	}>();

	const emit = defineEmits<{
		(event: "refresh"): void;
	}>();

	/** Fallback window length to scale the bar when the backend omits `locked_at` */
	const RATE_LOCK_WINDOW_MS = 30 * 60 * 1000;
	const URGENT_THRESHOLD_MS = 2 * 60 * 1000;

	const lockedUntil = computed<string>(() => lock?.locked_until ?? "");
	const lockedFrom = computed<string>(() => {
		if (lock?.locked_at) return lock.locked_at;
		const deadline = Date.parse(lockedUntil.value);
		return Number.isFinite(deadline) ? new Date(deadline - RATE_LOCK_WINDOW_MS).toISOString() : "";
	});

	const { progress, isOver, isUrgent, formattedTime } = useInvoiceCountdown(lockedUntil, lockedFrom, {
		urgentThresholdMs: URGENT_THRESHOLD_MS
	});

	const state = computed<TRateLockState>(() => {
		if (lock && !isOver.value) return "locked";
		if (isFailed) return "failed";
		return isLoading ? "loading" : "idle";
	});

	const rateText = computed<string>(() => (lock ? formatLockedRate(lock, fiatCurrency) : ""));
</script>

<template>
	<transition name="rate-lock" mode="out-in">
		<section v-if="state === 'loading'" key="loading" class="lock lock--loading" aria-busy="true">
			<div class="lock__head">
				<span class="lock__label">
					<icon-lock class="lock__icon" />
					{{ $t("Locking the rate") }}
				</span>
			</div>
			<div class="lock__bar" aria-hidden="true">
				<div class="lock__bar-shimmer" />
			</div>
		</section>

		<section v-else-if="state === 'failed'" key="failed" class="lock lock--failed" role="alert">
			<div class="lock__head">
				<div class="lock__info">
					<span class="lock__label">{{ $t("Could not lock the rate") }}</span>
					<span class="lock__hint">{{ $t("The amount follows the current rate") }}</span>
				</div>
				<ui-button
					type="secondary"
					size="sm"
					left-icon-name="sync-alt"
					:loading="isLoading"
					@click="emit('refresh')"
				>
					{{ $t("Try again") }}
				</ui-button>
			</div>
		</section>

		<section
			v-else-if="state === 'locked'"
			key="locked"
			class="lock"
			:class="{ 'lock--urgent': isUrgent }"
			role="timer"
			:aria-label="$t('Rate locked for')"
		>
			<div class="lock__head">
				<span class="lock__label">
					<icon-lock class="lock__icon" />
					{{ $t("Rate locked for") }}
				</span>
				<time class="lock__time" :datetime="lock?.locked_until">{{ formattedTime }}</time>
			</div>
			<div class="lock__bar" aria-hidden="true">
				<div class="lock__bar-fill" :style="{ '--progress': progress }" />
			</div>
			<div class="lock__foot">
				<span class="lock__rate">{{ rateText }}</span>
				<transition name="rate-lock-hint">
					<span v-if="isUrgent" class="lock__soon">{{ $t("Send the transfer before the timer ends") }}</span>
				</transition>
			</div>
		</section>
	</transition>
</template>

<style scoped lang="scss">
	.lock {
		--accent: #{$main-text-link-and-price-color};
		display: flex;
		flex-direction: column;
		gap: 10px;
		padding: 16px 20px;
		border-radius: 14px;
		border: 1px solid $main-border-color;
		background-color: $form-background;
		transition: border-color 0.4s ease;
		@include mediamax(480) {
			padding: 14px 16px;
		}
		&--urgent {
			--accent: #e8890c;
			border-color: color-mix(in srgb, var(--accent) 28%, transparent);
		}
		&--failed {
			--accent: #e5484d;
			border-color: color-mix(in srgb, var(--accent) 24%, transparent);
		}
		&__head {
			display: flex;
			align-items: center;
			justify-content: space-between;
			gap: 12px;
		}
		&__info {
			display: flex;
			flex-direction: column;
			gap: 2px;
			min-width: 0;
		}
		&__label {
			display: inline-flex;
			align-items: center;
			gap: 8px;
			color: $main-title-color;
			font-size: 15px;
			font-weight: 500;
			line-height: 20px;
		}
		&__icon {
			flex-shrink: 0;
			width: 18px;
			height: 18px;
			color: var(--accent);
			transition: color 0.4s ease;
		}
		&__time {
			flex-shrink: 0;
			color: $main-title-color;
			font-size: 18px;
			font-weight: 600;
			line-height: 24px;
			letter-spacing: -0.01em;
			font-variant-numeric: tabular-nums;
			transition: color 0.4s ease;
		}
		&--urgent &__time {
			color: var(--accent);
		}
		&__bar {
			position: relative;
			height: 6px;
			border-radius: 100px;
			background-color: color-mix(in srgb, var(--accent) 12%, transparent);
			overflow: hidden;
			transition: background-color 0.4s ease;
		}
		&__bar-fill {
			height: 100%;
			width: calc(var(--progress) * 100%);
			border-radius: inherit;
			background-color: var(--accent);
			transition:
				width 1s linear,
				background-color 0.4s ease;
		}
		&__bar-shimmer {
			position: absolute;
			inset: 0;
			width: 40%;
			border-radius: inherit;
			background: linear-gradient(90deg, transparent, color-mix(in srgb, var(--accent) 45%, transparent), transparent);
			animation: lock-shimmer 1.2s ease-in-out infinite;
		}
		&__foot {
			display: flex;
			flex-wrap: wrap;
			align-items: center;
			justify-content: space-between;
			column-gap: 12px;
			row-gap: 4px;
		}
		&__rate,
		&__hint {
			color: $main-text-grey-color;
			font-size: 13px;
			font-weight: 400;
			line-height: 18px;
			font-variant-numeric: tabular-nums;
		}
		&__soon {
			color: var(--accent);
			font-size: 13px;
			font-weight: 500;
			line-height: 18px;
		}
		@media (prefers-reduced-motion: reduce) {
			&__bar-fill {
				transition: background-color 0.4s ease;
			}
			&__bar-shimmer {
				animation: none;
			}
		}
	}

	.rate-lock-enter-active,
	.rate-lock-leave-active {
		transition:
			opacity 0.25s ease,
			transform 0.3s cubic-bezier(0.22, 1, 0.36, 1);
	}
	.rate-lock-enter-from {
		opacity: 0;
		transform: translateY(6px);
	}
	.rate-lock-leave-to {
		opacity: 0;
		transform: translateY(-4px);
	}

	.rate-lock-hint-enter-active,
	.rate-lock-hint-leave-active {
		transition: opacity 0.3s ease;
	}
	.rate-lock-hint-enter-from,
	.rate-lock-hint-leave-to {
		opacity: 0;
	}

	@media (prefers-reduced-motion: reduce) {
		.rate-lock-enter-from,
		.rate-lock-leave-to {
			transform: none;
		}
	}

	@keyframes lock-shimmer {
		from {
			transform: translateX(-100%);
		}
		to {
			transform: translateX(250%);
		}
	}
</style>
