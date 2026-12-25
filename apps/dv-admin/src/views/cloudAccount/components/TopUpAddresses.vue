<script setup lang="ts">
	import { UiButton, UiCopyText, UiIcon, UiSkeleton, UiTooltip } from "@dv.net/ui-kit";
	import { onMounted, ref } from "vue";
	import { QrcodeSvg } from "qrcode.vue";
	import IconWalletBold from "@dv-admin/components/icons/projects/IconWalletBold.vue";
	import BlockSection from "@dv-admin/components/ui/BlockSection/BlockSection.vue";
	import BlockchainIcon from "@shared/components/ui/blockchainIcon/BlockchainIcon.vue";
	import { changeChainBsc, getCurrentBlockchain, getCurrentCoin } from "@shared/utils/helpers/general";
	import type { BlockchainType } from "@shared/utils/types/blockchain";
	import { getApiErrorMessage } from "@dv-admin/utils/libs/axios";
	import { getApiTopUpAddresses } from "@dv-admin/utils/services/auth";
	import type { ITopUpAddressResponse } from "@dv-admin/utils/types/api/apiGo";

	const addresses = ref<ITopUpAddressResponse[]>([]);
	const isLoading = ref<boolean>(true);
	const errorMessage = ref<string>("");
	const qrAddress = ref<ITopUpAddressResponse | null>(null);

	const loadAddresses = async () => {
		isLoading.value = true;
		errorMessage.value = "";
		try {
			const data = await getApiTopUpAddresses();
			addresses.value = Array.isArray(data) ? data : [];
		} catch (error: any) {
			addresses.value = [];
			errorMessage.value = getApiErrorMessage(error);
		} finally {
			isLoading.value = false;
		}
	};

	const getNetworkLabel = (item: ITopUpAddressResponse): string =>
		changeChainBsc(getCurrentBlockchain(item.currency_id)) || item.blockchain;

	const getCurrencyLabel = (item: ITopUpAddressResponse): string =>
		`${getCurrentCoin(item.currency_id)} · ${getNetworkLabel(item)}`;

	onMounted(loadAddresses);
</script>

<template>
	<block-section class="top-up" mode="grey-border" :aria-busy="isLoading">
		<header class="top-up__header">
			<span class="top-up__icon" aria-hidden="true">
				<icon-wallet-bold width="26" height="26" />
			</span>
			<div>
				<h2 class="global-title-h3">{{ $t("Top up balance") }}</h2>
				<p class="top-up__text">{{ $t("Send funds to one of these addresses to top up your balance") }}</p>
			</div>
		</header>

		<div v-if="isLoading" class="top-up__grid" aria-hidden="true">
			<ui-skeleton
				v-for="item in 4"
				:key="item"
				:rows="1"
				:row-height="98"
				:item-border-radius="12"
				first-color="#fff"
			/>
		</div>

		<div v-else-if="errorMessage" class="top-up__state" role="alert">
			<ui-icon name="error" type="400" size="lg" color="#DD4C1E" aria-hidden="true" />
			<span>{{ errorMessage }}</span>
			<ui-button type="secondary" size="sm" left-icon-name="sync-alt" @click="loadAddresses">
				{{ $t("Try again") }}
			</ui-button>
		</div>

		<div v-else-if="!addresses.length" class="top-up__state" role="status">
			{{ $t("No top-up addresses yet") }}
		</div>

		<ul v-else class="top-up__grid">
			<li
				v-for="(item, index) in addresses"
				:key="`${item.currency_id}:${item.blockchain}:${item.address}`"
				class="address"
				:class="{ 'address--active': qrAddress === item }"
				:style="{ '--index': Math.min(index, 6) }"
			>
				<blockchain-icon :type="item.currency_id as BlockchainType" width="32px" height="32px" aria-hidden="true" />
				<div class="address__currency">
					<span>{{ getCurrentCoin(item.currency_id) }}</span>
					<span class="address__network">{{ getNetworkLabel(item) }}</span>
				</div>

				<div class="address__actions">
					<ui-tooltip
						:model-value="qrAddress === item"
						show-event="click"
						position="bottom"
						background-color="#fff"
						padding="14px 8px 6px"
						:border-radius="14"
						:tabindex="-1"
						popper-class="top-up-qr"
						@update:model-value="qrAddress = $event ? item : null"
					>
						<button
							type="button"
							class="address__action"
							:aria-expanded="qrAddress === item"
							:aria-label="`${$t(qrAddress === item ? 'Hide QR' : 'Show QR')} ${getCurrencyLabel(item)}`"
							@keydown.enter.stop
							@keyup.tab.stop
						>
							<ui-icon name="qr-code-scanner" type="400" size="md" />
						</button>
						<template #append>
							<div class="qr-currency">
								<blockchain-icon
									:type="item.currency_id as BlockchainType"
									width="22px"
									height="22px"
									aria-hidden="true"
								/>
								<span>{{ getCurrentCoin(item.currency_id) }}</span>
								<span class="address__network">{{ getNetworkLabel(item) }}</span>
							</div>
							<transition appear name="qr-swap">
								<qrcode-svg
									class="qr-code"
									:value="item.address"
									:size="180"
									:margin="4"
									level="H"
									:aria-label="`${$t('Scan the QR code')} ${getCurrencyLabel(item)}`"
								/>
							</transition>
						</template>
					</ui-tooltip>
					<ui-copy-text
						class="address__action"
						:copied-text="item.address"
						:title="$t('Copy')"
						:aria-label="`${$t('Copy')} ${getCurrencyLabel(item)}`"
						size-icon="md"
					/>
				</div>

				<span class="address__value" dir="ltr">{{ item.address }}</span>
			</li>
		</ul>
	</block-section>
</template>

<style scoped lang="scss">
	.top-up {
		display: flex;
		flex-direction: column;
		gap: 20px;
		overflow-wrap: anywhere;

		&__header {
			display: flex;
			align-items: center;
			gap: 12px;
		}

		&__icon {
			@extend .center;
			flex-shrink: 0;
			width: 48px;
			height: 48px;
			border-radius: 12px;
			color: $blue;
			background-color: $blue-light;
		}

		&__text {
			margin-top: 4px;
			color: $secondary;
			font-size: 14px;
			font-weight: 400;
			line-height: 20px;
		}

		&__grid {
			display: grid;
			grid-template-columns: repeat(auto-fit, minmax(min(100%, 400px), 1fr));
			gap: 12px;
		}

		&__state {
			@extend .center;
			flex-direction: column;
			gap: 12px;
			padding: 24px;
			border: 1px dashed $grey-light;
			border-radius: 12px;
			background-color: $white;
			color: $secondary;
			font-size: 14px;
			line-height: 20px;
			text-align: center;
		}

		@media (max-width: 768px) {
			&.block-section {
				gap: 16px;
				padding: 16px;
			}

			&__header {
				align-items: flex-start;
			}

			&__icon {
				width: 40px;
				height: 40px;
			}
		}
	}

	.address {
		display: grid;
		grid-template-columns: auto minmax(0, 1fr) auto;
		align-items: center;
		align-content: start;
		gap: 12px 10px;
		padding: 16px;
		border: 1px solid $grey;
		border-radius: 12px;
		background-color: $white;

		&__currency {
			display: flex;
			flex-wrap: wrap;
			align-items: center;
			gap: 4px 8px;
			font-size: 16px;
			font-weight: 600;
			line-height: 20px;
		}

		&__network {
			padding: 3px 8px;
			border-radius: 6px;
			background-color: $blue-opacity;
			color: $secondary;
			font-size: 12px;
			font-weight: 500;
			line-height: 16px;
		}

		&__actions {
			display: flex;
			gap: 4px;
		}

		&__action {
			@extend .center;
			width: 32px;
			height: 32px;
			border-radius: 8px;
			color: $secondary;

			&.ui-copy {
				color: $grey-opacity;
			}

			@media (pointer: coarse) {
				width: 40px;
				height: 40px;
			}

			&[aria-expanded="true"],
			&:focus-visible {
				color: $blue;
				background-color: $blue-light;
			}

			&:focus-visible {
				outline: 2px solid $blue;
				outline-offset: 2px;
			}

			@media (hover: hover) {
				&:hover {
					color: $blue;
					background-color: $blue-light;
				}
			}
		}

		&__value {
			grid-column: 1 / -1;
			color: $black;
			font-size: 14px;
			font-weight: 400;
			line-height: 20px;
			user-select: all;
		}

		@media (hover: hover) {
			&:hover {
				border-color: #b6d2fb;
				box-shadow: 0 4px 12px rgba(48, 51, 69, 0.06);
			}
		}

		&.address--active,
		&:focus-within {
			border-color: $blue;
		}
	}

	.qr-currency {
		@extend .center;
		flex-wrap: wrap;
		gap: 6px;
		overflow-wrap: anywhere;
		color: $black;
		font-size: 14px;
		font-weight: 600;
		line-height: 20px;
	}

	.qr-code {
		display: block;
		margin: 0 auto;
		clip-path: inset(0);
	}

	@media (prefers-reduced-motion: no-preference) {
		.qr-swap-enter-active {
			transition:
				opacity 0.45s ease-out,
				transform 0.7s cubic-bezier(0.16, 1, 0.3, 1),
				filter 0.5s ease-out,
				clip-path 0.65s cubic-bezier(0.65, 0, 0.35, 1) 0.12s;
		}

		.qr-swap-enter-from {
			opacity: 0;
			transform: scale(0.9);
			filter: blur(8px);
			clip-path: inset(0 0 100% 0);
		}

		.address {
			animation: address-in 0.32s ease-out calc(var(--index) * 40ms) backwards;
			transition:
				border-color 0.2s ease,
				box-shadow 0.2s ease;

			&__action {
				transition:
					color 0.18s ease,
					background-color 0.18s ease,
					transform 0.18s ease;

				&:active {
					transform: scale(0.92);
				}
			}
		}
	}

	@keyframes address-in {
		from {
			opacity: 0;
			transform: translateY(6px);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.top-up__grid :deep(.ui-skeleton__item),
		.address__action :deep(.ui-icon:hover),
		:global(.top-up-qr.ui-tooltip__content-wrapper) {
			animation: none;
			transition: none;
			scale: none;
		}
	}
</style>
