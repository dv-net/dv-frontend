<script setup lang="ts">
	import { UiButton, UiCopyText, UiSkeleton } from "@dv.net/ui-kit";
	import { onMounted, ref } from "vue";
	import BlockSection from "@dv-admin/components/ui/BlockSection/BlockSection.vue";
	import BlockchainIcon from "@shared/components/ui/blockchainIcon/BlockchainIcon.vue";
	import { changeChainBsc, getCurrentBlockchain, getCurrentCoin, truncateHash } from "@shared/utils/helpers/general";
	import type { BlockchainType } from "@shared/utils/types/blockchain";
	import { getApiErrorMessage } from "@dv-admin/utils/libs/axios";
	import { getApiTopUpAddresses } from "@dv-admin/utils/services/auth";
	import type { ITopUpAddressResponse } from "@dv-admin/utils/types/api/apiGo";

	const addresses = ref<ITopUpAddressResponse[]>([]);
	const isLoading = ref<boolean>(true);
	const errorMessage = ref<string>("");

	const loadAddresses = async () => {
		isLoading.value = true;
		errorMessage.value = "";
		try {
			const data = await getApiTopUpAddresses();
			addresses.value = Array.isArray(data) ? data : [];
		} catch (error: any) {
			addresses.value = [];
			// 404 means no addresses have been issued for the owner yet
			if (error?.response?.status !== 404) errorMessage.value = getApiErrorMessage(error);
		} finally {
			isLoading.value = false;
		}
	};

	const getNetworkLabel = (item: ITopUpAddressResponse): string =>
		changeChainBsc(getCurrentBlockchain(item.currency_id)) || item.blockchain;

	onMounted(loadAddresses);
</script>

<template>
	<block-section class="top-up" :title="$t('Top up balance')">
		<p class="top-up__text">{{ $t("Send funds to one of these addresses to top up your balance") }}</p>

		<div v-if="isLoading" class="top-up__grid">
			<ui-skeleton v-for="item in 4" :key="item" :rows="1" :row-height="58" :item-border-radius="8" />
		</div>

		<div v-else-if="errorMessage" class="top-up__state" role="alert">
			<span>{{ errorMessage }}</span>
			<ui-button type="secondary" size="sm" left-icon-name="sync-alt" @click="loadAddresses">
				{{ $t("Try again") }}
			</ui-button>
		</div>

		<div v-else-if="!addresses.length" class="top-up__state">
			{{ $t("No top-up addresses yet") }}
		</div>

		<ul v-else class="top-up__grid">
			<li v-for="item in addresses" :key="`${item.currency_id}:${item.address}`" class="address">
				<div class="address__coin">
					<blockchain-icon :type="item.currency_id as BlockchainType" width="32px" height="32px" />
					<div class="address__coin-text">
						<span class="address__coin-title">{{ getCurrentCoin(item.currency_id) }}</span>
						<span class="address__coin-network">{{ getNetworkLabel(item) }}</span>
					</div>
				</div>
				<span class="address__value" :title="item.address">{{ truncateHash(item.address, 10, 8) }}</span>
				<ui-copy-text class="address__copy" :copied-text="item.address" color-icon="#6b6d80" size-icon="md" />
			</li>
		</ul>
	</block-section>
</template>

<style scoped lang="scss">
	.top-up {
		display: flex;
		flex-direction: column;
		gap: 16px;

		&__text {
			color: $secondary;
			font-size: 14px;
			line-height: 20px;
		}

		&__grid {
			display: grid;
			grid-template-columns: repeat(2, minmax(0, 1fr));
			gap: 12px;
			margin: 0;
			padding: 0;
			list-style: none;

			@media (max-width: 1024px) {
				grid-template-columns: minmax(0, 1fr);
			}
		}

		&__state {
			display: flex;
			flex-direction: column;
			align-items: center;
			gap: 12px;
			padding: 24px;
			border: 1px dashed $grey;
			border-radius: 8px;
			color: $secondary;
			font-size: 14px;
			line-height: 20px;
			text-align: center;
		}
	}

	.address {
		display: flex;
		align-items: center;
		padding: 12px 0;
		border: 1px solid transparent;
		border-radius: 8px;
		background-color: $blue-opacity;
		transition: border-color 0.3s ease;
		animation: fadeIn 0.3s ease;

		@media (hover: hover) {
			&:hover {
				border-color: $blue;
			}
		}

		&__coin {
			display: flex;
			align-items: center;
			flex-shrink: 0;
			gap: 8px;
			min-width: 120px;
			padding: 0 12px 0 8px;
			border-right: 1px solid $grey;
		}

		&__coin-text {
			display: flex;
			flex-direction: column;
			font-weight: 500;
		}

		&__coin-title {
			color: $black;
			font-size: 14px;
			line-height: 20px;
		}

		&__coin-network {
			color: $secondary;
			font-size: 11px;
			line-height: 12px;
		}

		&__value {
			flex-grow: 1;
			min-width: 0;
			padding: 0 12px;
			overflow: hidden;
			color: $black;
			font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
			font-size: 13px;
			line-height: 18px;
			text-overflow: ellipsis;
			white-space: nowrap;
		}

		&__copy {
			flex-shrink: 0;
			padding-right: 12px;
		}
	}

	@keyframes fadeIn {
		from {
			opacity: 0;
			transform: translateY(10px);
		}
		to {
			opacity: 1;
			transform: translateY(0);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.address {
			transition: none;
			animation: none;
		}
	}
</style>
