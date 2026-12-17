<script setup lang="ts">
	import { usePayerFormStore } from "@pay-simple/stores/payerForm";
	import { storeToRefs } from "pinia";
	import { computed, onMounted, ref, watch } from "vue";
	import { UiSkeleton } from "@dv.net/ui-kit";
	import type { CurrencyType } from "@shared/utils/types/blockchain";
	import WrapperBlock from "@pay-shared/components/payerForm/wrapperBlock/WrapperBlock.vue";
	import WalletTronConnect from "@pay-shared/components/payerForm/walletTronConnect/WalletTronConnect.vue";
	import { evmArray } from "@pay-shared/utils/constants/connectWallet/evm.ts";
	import WalletEvmConnect from "@pay-shared/components/payerForm/walletEvmConnect/WalletEvmConnect.vue";
	import PaymentTopBlock from "@pay-shared/components/payerForm/paymentTopBlock/PaymentTopBlock.vue";
	import PaymentInfoBlock from "@pay-shared/components/payerForm/paymentInfoBlock/PaymentInfoBlock.vue";
	import BannerInfo from "@pay-shared/components/payerForm/bannerInfo/BannerInfo.vue";
	import AmountEditor from "@pay-shared/components/payerForm/amountEditor/AmountEditor.vue";
	import { formatFiatAmount } from "@pay-shared/utils/helpers/fiat";
	import { formatAmountBlockchain } from "@shared/utils/helpers/general";
	import PartialPaymentNotice from "@pay-simple/views/payerForm/components/partialPaymentNotice/PartialPaymentNotice.vue";
	import InvoiceCountdown from "@pay-simple/views/payerForm/components/invoiceCountdown/InvoiceCountdown.vue";
	import RateLock from "@pay-simple/views/payerForm/components/rateLock/RateLock.vue";
	import OverdueRateNote from "@pay-simple/views/payerForm/components/overdueRateNote/OverdueRateNote.vue";
	import IconLock from "@pay-simple/components/icons/IconLock.vue";
	import { formatLockedRate } from "@pay-simple/utils/helpers/rateLock";
	import { useInvoiceCountdown } from "@pay-simple/views/payerForm/composables/useInvoiceCountdown";

	const payerFormStore = usePayerFormStore();

	const {
		currentAddress,
		currentCurrency,
		currentChain,
		currentCurrencyChainId,
		currentStep,
		timeline,
		filteredBlockchains,
		addresses,
		payerId,
		store,
		amount,
		invoiceCurrency,
		isStaticInvoice,
		isPartiallyPaid,
		paidAmount,
		amountDue,
		invoice,
		isShowExpiryTimer,
		isPartiallyPaidOverdue,
		isRateLockEnabled,
		currentRateLock,
		isRateLocking,
		isRateLockFailed
	} = storeToRefs(payerFormStore);
	const { getAmountRate, lockRate, ensureRateLock } = payerFormStore;

	const isShowModalTronWallets = ref<boolean>(false);
	const walletEvmConnectRef = ref<InstanceType<typeof WalletEvmConnect> | null>(null);
	const isEvmConnected = computed(() => walletEvmConnectRef.value?.isConnected || false);
	const isLoadingEvmBtn = computed(() => walletEvmConnectRef.value?.isLoadingBtn || false);

	/** While the first lock is in flight the live estimate is hidden so the amount does not jump */
	const currentPrice = computed<string>(() => {
		if (isRateLockEnabled.value && currentRateLock.value) {
			const { locked_amount, locked_currency } = currentRateLock.value;
			return formatAmountBlockchain(locked_amount, { currencyId: locked_currency, errorValue: "" });
		}
		if (isRateLockEnabled.value && isRateLocking.value) return "";
		return getAmountRate((currentCurrencyChainId.value || currentCurrency.value) as CurrencyType);
	});
	/** The lock is capped by the invoice lifetime, so one timer covers both */
	const isRateLockInCountdown = computed<boolean>(() => {
		const expiresAt = invoice.value?.expires_at;
		if (!isShowExpiryTimer.value || !expiresAt || !currentRateLock.value) return false;
		return Date.parse(currentRateLock.value.locked_until) >= Date.parse(expiresAt);
	});
	const rateLockLabel = computed<string>(() =>
		isRateLockInCountdown.value ? "Rate locked until the end of payment" : "Rate locked for"
	);
	/** Shown in the payment timer when the lock ends sooner; otherwise one deadline covers both */
	const RATE_LOCK_WINDOW_MS = 30 * 60 * 1000;
	const rateLockUntil = computed<string>(() => currentRateLock.value?.locked_until ?? "");
	const rateLockFrom = computed<string>(() => {
		const lock = currentRateLock.value;
		if (lock?.locked_at) return lock.locked_at;
		const deadline = Date.parse(rateLockUntil.value);
		return Number.isFinite(deadline) ? new Date(deadline - RATE_LOCK_WINDOW_MS).toISOString() : "";
	});
	const { formattedTime: rateLockTime, isUrgent: isRateLockUrgent } = useInvoiceCountdown(
		rateLockUntil,
		rateLockFrom,
		{ urgentThresholdMs: 2 * 60 * 1000 }
	);
	const showRateLockCard = computed<boolean>(
		() => isRateLockEnabled.value && (!isShowExpiryTimer.value || (isRateLockFailed.value && !currentRateLock.value))
	);
	/** The first lock loads inside the top timer, so its row is reserved instead of popping in */
	const isRateLockLoadingInCountdown = computed<boolean>(
		() => isRateLockEnabled.value && isShowExpiryTimer.value && isRateLocking.value && !currentRateLock.value
	);
	const isTronSupported = computed<boolean>(() => currentChain.value === "Tron");
	const isEvmSupported = computed<boolean>(() => Boolean(currentChain.value) && evmArray.includes(currentChain.value!));
	const infoCurrentChain = computed(() => {
		const chains = filteredBlockchains.value || [];
		const isSingleChain = chains.length === 1;
		const isMultipleChains = chains.length > 1;
		const shouldDisplayChainUI = isSingleChain ? !chains[0].currency.is_native : true;
		return { shouldDisplayChainUI, isSingleNativeChain: isMultipleChains };
	});
	const currencyLabel = computed<string>(() => {
		return addresses.value.find((item) => item.currency.code === currentCurrency.value)?.currency?.currency_label || "";
	});
	const tokenLabel = computed<string>(() => {
		if (!currentCurrencyChainId.value) return "";
		return (
			addresses.value.find((item) => item.currency.id === currentCurrencyChainId.value)?.currency?.token_label || ""
		);
	});

	watch(currentCurrencyChainId, ensureRateLock, { immediate: true });

	onMounted(() => {
		timeline.value[1].isActive = infoCurrentChain.value.isSingleNativeChain;
	});
</script>

<template>
	<div class="screen">
		<wrapper-block class="screen__first-block">
			<div class="payment">
				<invoice-countdown
					v-if="isShowExpiryTimer && invoice?.expires_at"
					:expires-at="invoice.expires_at"
					:started-at="invoice.created_at"
				>
					<template v-if="isRateLockLoadingInCountdown" #footer>
						<ui-skeleton
							class="rate-locked__skeleton"
							:rows="1"
							:row-height="18"
							:item-border-radius="6"
						/>
					</template>
					<template v-else-if="currentRateLock" #footer>
						<icon-lock class="rate-locked__icon" />
						<span>{{ $t(rateLockLabel) }}</span>
						<time
							v-if="!isRateLockInCountdown"
							class="rate-locked__time"
							:class="{ 'rate-locked__time--urgent': isRateLockUrgent }"
							:datetime="currentRateLock.locked_until"
						>
							{{ rateLockTime }}
						</time>
						<span class="rate-locked__rate">{{ formatLockedRate(currentRateLock, invoiceCurrency) }}</span>
					</template>
				</invoice-countdown>
				<overdue-rate-note v-else-if="isPartiallyPaidOverdue" />
				<partial-payment-notice
					v-if="isPartiallyPaid"
					:paid="paidAmount"
					:total="amount"
					:due="amountDue"
					:currency="invoiceCurrency"
				/>
				<payment-top-block
					:current-address="currentAddress"
					:current-currency="currentCurrency"
					:current-chain="currentChain"
					:current-currency-chain-id="currentCurrencyChainId"
					:is-evm-connected="isEvmConnected"
					:is-tron-supported="isTronSupported"
					:is-evm-supported="isEvmSupported"
					:is-loading-evm-btn="isLoadingEvmBtn"
					@open-tron-modal="isShowModalTronWallets = true"
					@open-evm-modal="walletEvmConnectRef?.openConnectModal()"
				/>
				<wallet-tron-connect
					v-if="isTronSupported"
					v-model:is-show-modal-tron-wallets="isShowModalTronWallets"
					:recipient-address="currentAddress"
					:amount="currentPrice"
					:token="currentCurrency"
				/>
				<wallet-evm-connect
					ref="walletEvmConnectRef"
					v-else-if="isEvmSupported"
					:recipient-address="currentAddress"
					:amount="currentPrice"
					:token="currentCurrency"
					:chain="currentChain"
					:addresses="addresses"
				/>
				<payment-info-block
					:current-address="currentAddress"
					:current-currency="currentCurrency"
					:current-chain="currentChain"
					:current-price="currentPrice"
					:token-label="tokenLabel"
					:currency-label="currencyLabel"
					:show-change-chain="infoCurrentChain.isSingleNativeChain"
					:payer-id="payerId"
					:store="store"
					:permanent-address="isStaticInvoice"
					@change-step="currentStep = $event"
				>
					<template #amount>
						<amount-editor
							v-if="isStaticInvoice"
							v-model:amount="amount"
							size="md"
							:fiat-currency="invoiceCurrency"
							:minimal-payment="store?.minimal_payment"
						/>
						<span v-else class="payment-amount">{{ formatFiatAmount(amountDue, invoiceCurrency) }}</span>
					</template>
				</payment-info-block>
				<rate-lock
					v-if="showRateLockCard && !isRateLockLoadingInCountdown"
					:lock="currentRateLock"
					:fiat-currency="invoiceCurrency"
					:is-loading="isRateLocking"
					:is-failed="isRateLockFailed"
					@refresh="lockRate"
				/>
			</div>
		</wrapper-block>
		<banner-info />
	</div>
</template>

<style scoped lang="scss">
	.screen {
		display: flex;
		flex-direction: column;
		gap: 20px;
		@include mediamax(680) {
			gap: 16px;
		}
		&:deep(.block:first-child) {
			@include mediamax(680) {
				padding: 0;
				border: unset;
				border-radius: unset;
				background-color: transparent;
			}
		}
		.payment {
			display: flex;
			flex-direction: column;
			gap: 20px;
		}
	}

	.rate-locked {
		&__skeleton {
			width: 100%;
		}
		&__icon {
			flex-shrink: 0;
			width: 16px;
			height: 16px;
			color: $main-text-link-and-price-color;
		}
		&__time {
			color: $main-title-color;
			font-weight: 600;
			font-variant-numeric: tabular-nums;
			&--urgent {
				color: #e8890c;
			}
		}
		&__rate {
			margin-left: auto;
			color: $main-title-color;
			font-weight: 500;
			font-variant-numeric: tabular-nums;
			@include mediamax(480) {
				flex-basis: 100%;
				margin-left: 24px;
			}
		}
	}

	.payment-amount {
		color: $main-text-link-and-price-color;
		font-size: 24px;
		font-weight: 600;
		line-height: 32px;
	}
</style>
