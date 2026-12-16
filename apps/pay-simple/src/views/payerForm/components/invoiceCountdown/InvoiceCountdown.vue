<script setup lang="ts">
	import { computed } from "vue";
	import { useInvoiceCountdown } from "@pay-simple/views/payerForm/composables/useInvoiceCountdown";
	import { formatDeadline } from "@pay-simple/utils/helpers/date";

	const { expiresAt, startedAt } = defineProps<{
		expiresAt: string;
		startedAt: string;
	}>();

	const SEGMENTS = 30;

	const { progress, isOver, isUrgent, isVisible, formattedTime } = useInvoiceCountdown(
		() => expiresAt,
		() => startedAt
	);
	const filledSegments = computed<number>(() => Math.ceil(progress.value * SEGMENTS));
	const deadline = computed<string>(() => formatDeadline(expiresAt));
</script>

<template>
	<section
		v-if="isVisible"
		class="countdown"
		:class="{ 'countdown--urgent': isUrgent, 'countdown--over': isOver }"
		role="timer"
		:aria-label="$t('Time to pay')"
	>
		<span class="countdown__label" aria-live="polite">
			{{ isOver ? $t("Payment time has expired") : $t("Time to pay") }}
			<span v-if="deadline" class="countdown__until">{{ $t("Until {date}", { date: deadline }) }}</span>
		</span>
		<div class="countdown__scale" aria-hidden="true">
			<span
				v-for="index in SEGMENTS"
				:key="index"
				class="countdown__segment"
				:class="{
					'countdown__segment--filled': index <= filledSegments,
					'countdown__segment--live': index === filledSegments
				}"
			/>
		</div>
		<time class="countdown__time" :datetime="expiresAt">{{ formattedTime }}</time>
		<span v-if="isOver" class="countdown__hint">{{ $t("If you have already paid, keep this page open") }}</span>
		<div v-if="$slots.footer" class="countdown__footer">
			<slot name="footer" />
		</div>
	</section>
</template>

<style scoped lang="scss">
	.countdown {
		--accent: #{$main-text-link-and-price-color};
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		column-gap: 16px;
		row-gap: 8px;
		padding: 10px 16px;
		border: 1px solid $main-border-color;
		border-radius: 12px;
		transition: border-color 0.4s ease;
		animation: countdown-in 0.4s cubic-bezier(0.22, 1, 0.36, 1) backwards;
		@include mediamax(680) {
			background-color: $form-background;
		}
		@include mediamax(480) {
			padding: 10px 12px;
		}
		&--urgent {
			--accent: #e8890c;
		}
		&--over {
			--accent: #e5484d;
			border-color: color-mix(in srgb, var(--accent) 24%, transparent);
		}
		&__label {
			flex-shrink: 0;
			color: $main-text-grey-color;
			font-size: 14px;
			font-weight: 500;
			line-height: 20px;
		}
		&__until {
			margin-left: 6px;
			color: $main-subtitle-color;
			font-weight: 400;
			font-variant-numeric: tabular-nums;
			white-space: nowrap;
		}
		&__hint {
			order: 4;
			flex-basis: 100%;
			color: $main-subtitle-color;
			font-size: 13px;
			font-weight: 400;
			line-height: 18px;
		}
		&__footer {
			order: 5;
			flex-basis: 100%;
			display: flex;
			flex-wrap: wrap;
			align-items: center;
			gap: 4px 8px;
			padding-top: 8px;
			border-top: 1px solid $main-border-color;
			color: $main-text-grey-color;
			font-size: 13px;
			font-weight: 400;
			line-height: 18px;
			animation: countdown-in 0.4s cubic-bezier(0.22, 1, 0.36, 1) backwards;
		}
		&__time {
			flex-shrink: 0;
			min-width: 5ch;
			text-align: right;
			color: $main-title-color;
			font-size: 18px;
			font-weight: 600;
			line-height: 24px;
			letter-spacing: -0.01em;
			font-variant-numeric: tabular-nums;
			transition: color 0.4s ease;
			@include mediamax(680) {
				margin-left: auto;
			}
		}
		&--urgent &__time,
		&--over &__time {
			color: var(--accent);
		}
		&__scale {
			flex: 1;
			display: flex;
			gap: 2px;
			height: 6px;
			min-width: 120px;
			@include mediamax(680) {
				display: none;
			}
		}
		&__segment {
			flex: 1;
			border-radius: 100px;
			background-color: color-mix(in srgb, var(--accent) 14%, transparent);
			transition: background-color 0.5s ease;
			&--filled {
				background-color: var(--accent);
			}
			&--live {
				animation: countdown-live 1.2s ease-in-out infinite;
			}
		}
		&--over &__segment--live {
			animation: none;
		}
		@media (prefers-reduced-motion: reduce) {
			animation: none;
			&__footer {
				animation: none;
			}
			&__segment--live {
				animation: none;
			}
		}
	}

	@keyframes countdown-live {
		50% {
			opacity: 0.35;
		}
	}

	@keyframes countdown-in {
		from {
			opacity: 0;
			transform: translateY(-4px);
		}
	}
</style>
