<script setup lang="ts">
	import IconClock from "@pay-simple/components/icons/IconClock.vue";
</script>

<template>
	<section class="note" role="status">
		<icon-clock class="note__icon" />
		<p class="note__text">
			<span class="note__title">{{ $t("Rate lock time is over") }}</span>
			<span>{{ $t("Overdue partial payment note") }}</span>
		</p>
	</section>
</template>

<style scoped lang="scss">
	.note {
		display: flex;
		align-items: flex-start;
		gap: 10px;
		padding: 10px 16px;
		border-radius: 12px;
		border: 1px solid $main-border-color;
		background-color: #f7f9fb;
		animation: note-in 0.4s cubic-bezier(0.22, 1, 0.36, 1) backwards;
		@include mediamax(480) {
			padding: 10px 12px;
		}
		&__icon {
			flex-shrink: 0;
			width: 18px;
			height: 18px;
			margin-top: 1px;
			color: $main-text-grey-color;
		}
		&__text {
			display: flex;
			flex-wrap: wrap;
			column-gap: 6px;
			color: $main-text-grey-color;
			font-size: 13px;
			font-weight: 400;
			line-height: 20px;
		}
		&__title {
			color: $main-title-color;
			font-weight: 500;
		}
		@media (prefers-reduced-motion: reduce) {
			animation: none;
		}
	}

	@keyframes note-in {
		from {
			opacity: 0;
			transform: translateY(-4px);
		}
	}
</style>
