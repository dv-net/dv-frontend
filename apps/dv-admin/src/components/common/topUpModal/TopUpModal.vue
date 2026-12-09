<script setup lang="ts">
	import { UiButton, UiCopyText, UiModal, UiSkeleton } from "@dv.net/ui-kit";
	import { ref, watch } from "vue";
	import BlockchainIcon from "@shared/components/ui/blockchainIcon/BlockchainIcon.vue";
	import { changeChainBsc, getCurrentBlockchain, getCurrentCoin } from "@shared/utils/helpers/general";
	import type { BlockchainType } from "@shared/utils/types/blockchain";
	import { getApiErrorMessage } from "@dv-admin/utils/libs/axios";
	import { getApiTopUpAddresses } from "@dv-admin/utils/services/auth";
	import type { ITopUpAddressResponse } from "@dv-admin/utils/types/api/apiGo";

	const isShow = defineModel<boolean>("isShow", { required: true, default: false });

	const addresses = ref<ITopUpAddressResponse[]>([]);
	const isLoading = ref<boolean>(false);
	const errorMessage = ref<string>("");
	let requestId = 0;

	const loadAddresses = async () => {
		const currentRequest = ++requestId;
		isLoading.value = true;
		errorMessage.value = "";
		try {
			const data = await getApiTopUpAddresses();
			if (currentRequest !== requestId) return;
			addresses.value = Array.isArray(data) ? data : [];
		} catch (error: any) {
			if (currentRequest !== requestId) return;
			addresses.value = [];
			errorMessage.value = getApiErrorMessage(error);
		} finally {
			if (currentRequest === requestId) isLoading.value = false;
		}
	};

	const resetState = () => {
		requestId++;
		addresses.value = [];
		errorMessage.value = "";
		isLoading.value = false;
	};

	const getNetworkLabel = (item: ITopUpAddressResponse): string =>
		changeChainBsc(getCurrentBlockchain(item.currency_id)) || item.blockchain;

	watch(
		isShow,
		(open) => {
			if (open) void loadAddresses();
			else resetState();
		},
		{ immediate: true }
	);
</script>

<template>
	<ui-modal v-model="isShow" width="520" padding="32" @close="isShow = false">
		<div class="top-up-modal">
			<div class="top-up-modal__header">
				<h3 class="top-up-modal__title global-title-h3">{{ $t("Top up balance") }}</h3>
				<p class="top-up-modal__text">{{ $t("Send funds to one of these addresses to top up your balance") }}</p>
			</div>

			<ui-skeleton v-if="isLoading" :rows="3" :row-height="64" :item-border-radius="16" />

			<div v-else-if="errorMessage" class="top-up-modal__state" role="alert">
				<p class="top-up-modal__state-text">{{ errorMessage }}</p>
				<ui-button type="secondary" size="md" left-icon-name="sync-alt" @click="loadAddresses">
					{{ $t("Try again") }}
				</ui-button>
			</div>

			<p v-else-if="!addresses.length" class="top-up-modal__state top-up-modal__state-text">
				{{ $t("No top-up addresses yet") }}
			</p>

			<ul v-else class="top-up-modal__list">
				<li v-for="item in addresses" :key="`${item.currency_id}:${item.address}`" class="address">
					<blockchain-icon :type="item.currency_id as BlockchainType" width="32px" height="32px" />
					<div class="address__body">
						<div class="address__head">
							<span class="address__coin">{{ getCurrentCoin(item.currency_id) }}</span>
							<span class="address__network">{{ getNetworkLabel(item) }}</span>
						</div>
						<span class="address__value">{{ item.address }}</span>
					</div>
					<ui-copy-text :copied-text="item.address" color-icon="#6b6d80" size-icon="md" />
				</li>
			</ul>

			<ui-button class="top-up-modal__close" type="secondary" size="xl" native-type="button" @click="isShow = false">
				{{ $t("Close") }}
			</ui-button>
		</div>
	</ui-modal>
</template>

<style scoped lang="scss">
	.top-up-modal {
		display: flex;
		flex-direction: column;
		gap: 24px;

		&__header {
			display: flex;
			flex-direction: column;
			gap: 8px;
		}

		&__title {
			margin: 0;
		}

		&__text {
			color: $secondary;
			font-size: 14px;
			font-weight: 400;
			line-height: 20px;
		}

		&__state {
			display: flex;
			flex-direction: column;
			align-items: flex-start;
			gap: 12px;
			padding: 16px;
			border-radius: 16px;
			background: rgba(247, 249, 251, 1);
		}

		&__state-text {
			color: $secondary;
			font-size: 14px;
			line-height: 20px;
		}

		&__list {
			display: flex;
			flex-direction: column;
			gap: 8px;
			margin: 0;
			padding: 0;
			list-style: none;
		}

		&__close {
			width: 100%;
		}
	}

	.address {
		display: flex;
		align-items: center;
		gap: 12px;
		padding: 12px 16px;
		border-radius: 16px;
		background: rgba(247, 249, 251, 1);
		transition: background-color 0.2s ease;

		&:hover {
			background: rgba(240, 243, 247, 1);
		}

		&__body {
			display: flex;
			flex: 1;
			flex-direction: column;
			gap: 2px;
			min-width: 0;
		}

		&__head {
			display: flex;
			align-items: baseline;
			gap: 8px;
		}

		&__coin {
			color: rgba(48, 51, 69, 1);
			font-size: 14px;
			font-weight: 600;
			line-height: 20px;
		}

		&__network {
			color: rgba(164, 165, 177, 1);
			font-size: 12px;
			line-height: 16px;
		}

		&__value {
			color: rgba(48, 51, 69, 1);
			font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
			font-size: 13px;
			line-height: 18px;
			overflow-wrap: anywhere;
		}
	}
</style>
