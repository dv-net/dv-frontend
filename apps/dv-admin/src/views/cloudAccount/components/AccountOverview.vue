<script setup lang="ts">
	import { UiCopyText } from "@dv.net/ui-kit";
	import BlockSection from "@dv-admin/components/ui/BlockSection/BlockSection.vue";
	import IconUser from "@dv-admin/components/icons/IconUser.vue";
	import { formatDollars, truncateHash } from "@shared/utils/helpers/general";
	import type { IOwnerDataResponse } from "@dv-admin/utils/types/api/apiGo";

	const { ownerData } = defineProps<{ ownerData: IOwnerDataResponse }>();
</script>

<template>
	<block-section class="account" mode="white" padding="none">
		<div class="account__cell account__cell--balance">
			<div class="account__icon">
				<icon-user />
			</div>
			<div class="account__content">
				<span class="account__label">{{ $t("Balance") }}</span>
				<span class="account__balance">{{ formatDollars(ownerData.balance) }}</span>
			</div>
		</div>

		<div class="account__cell">
			<div class="account__content">
				<span class="account__label">{{ $t("Status") }}</span>
				<span class="account__status-text">{{ $t("Connected") }}</span>
			</div>
		</div>

		<div class="account__cell">
			<div class="account__content">
				<span class="account__label">{{ $t("Account ID") }}</span>
				<div class="account__id">
					<span class="account__id-value" :title="ownerData.owner_id">
						{{ truncateHash(ownerData.owner_id, 8, 6) }}
					</span>
					<ui-copy-text :copied-text="ownerData.owner_id" color-icon="#6b6d80" size-icon="sm" />
				</div>
			</div>
		</div>
	</block-section>
</template>

<style scoped lang="scss">
	.account {
		display: grid;
		grid-template-columns: minmax(0, 1.2fr) minmax(0, 1fr) minmax(0, 1fr);

		@media (max-width: 768px) {
			grid-template-columns: minmax(0, 1fr);
		}

		&__cell {
			display: flex;
			align-items: flex-start;
			gap: 16px;
			min-width: 0;
			padding: 24px;

			& + & {
				border-left: 1px solid $grey;

				@media (max-width: 768px) {
					border-top: 1px solid $grey;
					border-left: none;
				}
			}

			@media (max-width: 768px) {
				padding: 16px;
			}
		}

		&__icon {
			@extend .center;
			flex-shrink: 0;
			width: 60px;
			height: 60px;
			border-radius: 12px;
			background-color: #fff3e0;
			color: rgb(255, 95, 0);
		}

		&__content {
			display: flex;
			flex-direction: column;
			gap: 4px;
			min-width: 0;
		}

		&__label {
			color: $secondary;
			font-size: 14px;
			font-weight: 500;
			line-height: 20px;
		}

		&__balance {
			color: #000;
			font-size: 32px;
			font-weight: 600;
			line-height: 40px;
		}

		&__status-text {
			display: inline-flex;
			align-items: center;
			gap: 6px;
			color: #1f9649;
			font-size: 14px;
			font-weight: 500;
			line-height: 20px;

			&::before {
				content: "";
				width: 6px;
				height: 6px;
				border-radius: 50%;
				background-color: currentColor;
				box-shadow: 0 0 0 3px rgba(31, 150, 73, 0.15);
			}
		}

		&__id {
			display: flex;
			align-items: center;
			gap: 8px;
		}

		&__id-value {
			overflow: hidden;
			color: $black;
			font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
			font-size: 14px;
			line-height: 20px;
			text-overflow: ellipsis;
			white-space: nowrap;
		}
	}
</style>
