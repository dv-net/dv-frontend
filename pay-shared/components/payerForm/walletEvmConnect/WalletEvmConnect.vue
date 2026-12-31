<script setup lang="ts">
	import { computed, onMounted, onUnmounted, ref, watch } from "vue";
	import {
		useAccount,
		useDisconnect,
		useSendTransaction,
		useWriteContract,
		useSwitchChain,
		useReadContract
	} from "@wagmi/vue";
	import { chainIdMap, getAppKitModal, wagmiAdapter } from "@pay-shared/utils/constants/connectWallet/evm.ts";
	import { UiButton, UiCopyText, UiIcon, UiInput } from "@dv.net/ui-kit";
	import IconWalletConnect from "@pay-shared/components/icons/IconWalletConnect.vue";
	import iconMetaMask from "@pay-shared/assets/images/wallets/metaMask.png";
	import iconTrustWallet from "@pay-shared/assets/images/wallets/trustWallet.png";
	import iconOkxWallet from "@pay-shared/assets/images/wallets/okx.png";
	import iconRabbyWallet from "@pay-shared/assets/images/wallets/rabbyWallet.png";
	import type { IProps } from "./IProps";
	import { getUsdcFunding } from "./funding";
	import { parseEther, parseUnits, type Address, erc20Abi } from "viem";
	import { getBalance } from "viem/actions";
	import { useNotifications } from "@shared/utils/composables/useNotifications.ts";
	import { useI18n } from "vue-i18n";
	import { getPublicClient } from "@wagmi/core";
	import IconDisconnectWallet from "@pay-shared/components/icons/IconDisconnectWallet.vue";

	const { notify } = useNotifications();
	const { t } = useI18n();

	const { address, isConnected, connector } = useAccount();
	const { disconnect } = useDisconnect();
	const {
		sendTransaction,
		isPending: isPendingSendTransaction,
		error: errorSendTransaction,
		data: transactionHash
	} = useSendTransaction();
	const { switchChainAsync } = useSwitchChain();
	const {
		writeContract,
		isPending: isPendingContract,
		error: errorWriteContract,
		data: contractHash
	} = useWriteContract();

	const { chain, recipientAddress, token, amount, addresses } = defineProps<IProps>();

	const modalConnectWallet = getAppKitModal();

	const walletName = computed<string>(() => {
		if (!isConnected.value || !connector.value) return "";
		return connector.value.name || "WalletConnect";
	});

	const walletIcon = computed(() => {
		const iconByName: Record<string, string> = {
			metamask: iconMetaMask,
			trustwallet: iconTrustWallet,
			okxwallet: iconOkxWallet,
			rabbywallet: iconRabbyWallet
		};
		const normalized = walletName.value.toLowerCase().replace(/\s+/g, "");
		if (normalized === "walletconnect") return { type: "walletconnect", src: "" };
		if (iconByName[normalized]) return { type: "image", src: iconByName[normalized] };
		return { type: "default", src: "" };
	});

	/** Covers balance, decimals and chain switch, before wagmi marks the request pending */
	const isPaymentInFlight = ref(false);
	const isLoadingBtn = computed<boolean>(
		() => isPaymentInFlight.value || isPendingSendTransaction.value || isPendingContract.value
	);

	const tokenInfo = computed(() => {
		if (!token || !chain) return null;
		const currencyId = `${token}.${chain}`;
		return addresses.find((item) => item.currency.id === currencyId)?.currency;
	});

	const contractAddress = computed(() => {
		if (!tokenInfo.value || tokenInfo.value.is_native || !tokenInfo.value.contract_address) return undefined;
		return tokenInfo.value.contract_address as Address;
	});

	const { data: tokenDecimals, refetch: refetchTokenDecimals } = useReadContract({
		chainId: computed(() => (chain && chain in chainIdMap ? chainIdMap[chain] : undefined)),
		address: contractAddress,
		abi: erc20Abi,
		functionName: "decimals",
		query: { enabled: computed(() => Boolean(contractAddress.value)) }
	});

	/** A missing read is not 18. USDT and USDC on Polygon are 6, so that guess rejects a sufficient balance. */
	const resolveTokenDecimals = async (): Promise<number> => {
		if (typeof tokenDecimals.value === "number") return tokenDecimals.value;
		const result = await refetchTokenDecimals();
		if (typeof result.data !== "number") throw new Error(t("Transaction failed"));
		return result.data;
	};

	const fundingLinks = ref<ReturnType<typeof getUsdcFunding>>();
	let paymentRevision = 0;
	const invalidateFunding = () => {
		paymentRevision++;
		fundingLinks.value = undefined;
	};
	watch(
		() => [address.value, isConnected.value, chain, token, contractAddress.value, recipientAddress, amount],
		invalidateFunding,
		{ flush: "sync" }
	);

	// A wallet balance read predating a tab change should not reopen the offer.
	onMounted(() => document.addEventListener("visibilitychange", invalidateFunding));
	onUnmounted(() => document.removeEventListener("visibilitychange", invalidateFunding));

	const handlePayment = async () => {
		if (isPaymentInFlight.value || isPendingSendTransaction.value || isPendingContract.value) return;
		fundingLinks.value = undefined;
		const revision = paymentRevision;
		isPaymentInFlight.value = true;
		let handedToWallet = false;
		try {
			if (!recipientAddress || !amount || !token || !chain || !tokenInfo.value) return;
			const targetChainId = chainIdMap[chain];
			if (!targetChainId) {
				notify(t("This currency or blockchain is not supported"));
				return;
			}
			if (!address.value) {
				notify(t("Connect wallet"));
				return;
			}
			const userAddress = address.value as Address;
			const publicClient = getPublicClient(wagmiAdapter.wagmiConfig, { chainId: targetChainId });
			if (!publicClient) {
				notify(t("Transaction failed"));
				return;
			}
			if (tokenInfo.value.is_native) {
				const nativeBalance = await getBalance(publicClient, { address: userAddress });
				const needed = parseEther(amount);
				if (nativeBalance < needed) {
					notify(t("Insufficient funds"));
					return;
				}
				await switchChainAsync({ chainId: targetChainId });
				sendTransaction({
					chainId: targetChainId,
					to: recipientAddress as Address,
					value: needed
				});
				handedToWallet = true;
				return;
			}
			if (!tokenInfo.value.contract_address) {
				notify(t("Contract address not found for token"));
				return;
			}
			const decimals = await resolveTokenDecimals();
			const tokenAmount = parseUnits(amount, decimals);
			const tokenBalance = (await publicClient.readContract({
				address: tokenInfo.value.contract_address as Address,
				abi: erc20Abi,
				functionName: "balanceOf",
				args: [userAddress]
			})) as bigint;
			if (tokenBalance < tokenAmount) {
				if (import.meta.env.VITE_ENABLE_BITPONT_FUNDING === "true" && revision === paymentRevision) {
					fundingLinks.value = getUsdcFunding({
						chainId: targetChainId,
						token,
						contract: tokenInfo.value.contract_address,
						payer: userAddress,
						recipient: recipientAddress,
						decimals,
						balance: tokenBalance,
						required: tokenAmount
					});
				}
				notify(t("Insufficient funds"));
				return;
			}
			await switchChainAsync({ chainId: targetChainId });
			writeContract({
				chainId: targetChainId,
				address: tokenInfo.value.contract_address as Address,
				abi: erc20Abi,
				functionName: "transfer",
				args: [recipientAddress as Address, tokenAmount]
			});
			handedToWallet = true;
		} catch (error: any) {
			console.error(error);
			notify(error?.message || t("Transaction failed"));
		} finally {
			if (!handedToWallet) isPaymentInFlight.value = false;
		}
	};

	const openConnectModal = () => modalConnectWallet.open();

	const getError = (message: string) => {
		if (!message) {
			notify(t("User rejected the request"));
			return;
		}
		if (message.includes("User rejected the request")) {
			notify(t("User rejected the request"));
		} else if (message.includes("The current chain of the wallet") || message.includes("An unknown RPC error")) {
			notify(t("An unexpected error occurred"));
		} else {
			notify(message);
		}
	};

	watch([isPendingSendTransaction, isPendingContract], ([sendPending, contractPending], [wasSend, wasContract]) => {
		if ((wasSend || wasContract) && !sendPending && !contractPending) isPaymentInFlight.value = false;
	});
	watch(errorSendTransaction, (error) => {
		if (!error) return;
		isPaymentInFlight.value = false;
		getError(error.message);
	});
	watch(errorWriteContract, (error) => {
		if (!error) return;
		isPaymentInFlight.value = false;
		getError(error.message);
	});
	watch(transactionHash, (hash) => {
		if (hash) notify(`${t("Transaction sent")}: ${hash}`, "success");
	});
	watch(contractHash, (hash) => {
		if (hash) notify(`${t("Transaction sent")}: ${hash}`, "success");
	});

	defineExpose({ openConnectModal, isConnected, isLoadingBtn });
</script>

<template>
	<div v-if="isConnected && address" class="wallets">
		<div class="wallets__item">
			<div class="header">
				<div class="header__wallet">
					<div class="header__icon">
						<icon-wallet-connect v-if="walletIcon.type === 'walletconnect'" />
						<img v-else-if="walletIcon.type === 'image'" :src="walletIcon.src" alt="wallet" />
						<ui-icon v-else name="account-balance_wallet  2" type="100" />
					</div>
					<span class="header__name">{{ walletName }}</span>
				</div>
				<span class="header__status">
					<span class="header__dot" />
					{{ $t("Connected") }}
				</span>
			</div>
			<div class="info">
				<ui-input v-model="address" size="sm" filled readonly-interactive>
					<template #append>
						<ui-copy-text v-if="address" :copied-text="address" size-icon="sm" color-icon="#A4A5B1" />
					</template>
				</ui-input>
				<div class="info__inner">
					<ui-button @click="disconnect()" type="secondary" size="lg" class="info__btn">
						<icon-disconnect-wallet />
					</ui-button>
					<ui-button :loading="isLoadingBtn" @click="handlePayment" size="lg" mode="neutral" class="info__btn">
						{{ $t("Pay") }}
					</ui-button>
				</div>
			</div>
			<details v-if="fundingLinks && !isLoadingBtn" class="funding">
				<summary>{{ $t("Get USDC on {network}", { network: fundingLinks.network }) }}</summary>
				<p>
					{{
						$t("Use your own {network} wallet as the destination. Keep {gas} for gas. Bitpont may earn fees.", {
							network: fundingLinks.network,
							gas: fundingLinks.gas
						})
					}}
					{{ $t("Receive native USDC, not USDC.e. Review a fresh quote, minimum received, fees and source gas.") }}
					{{ $t("Return here to check the amount and pay separately.") }}
				</p>
				<a
					:href="fundingLinks.swap"
					target="_blank"
					rel="noopener noreferrer"
					@click="invalidateFunding"
					@auxclick.middle="invalidateFunding"
				>
					{{ $t("Review swapping spare {gas} to USDC on {network}", { gas: fundingLinks.gas, network: fundingLinks.network }) }}
				</a>
				<a
					v-for="bridge in fundingLinks.bridges"
					:key="bridge.source"
					:href="bridge.url"
					target="_blank"
					rel="noopener noreferrer"
					@click="invalidateFunding"
					@auxclick.middle="invalidateFunding"
				>
					{{ $t("Bridge USDC from {source} (gas: {gas})", { source: bridge.source, gas: bridge.gas }) }}
				</a>
			</details>
		</div>
	</div>
</template>

<style scoped lang="scss">
	.funding {
		font-size: 14px;
		line-height: 1.5;
		summary {
			cursor: pointer;
		}
		a {
			display: block;
			padding: 6px 0;
			text-decoration: underline;
		}
	}

	.wallets {
		display: flex;
		flex-direction: column;
		gap: 4px;
		border-radius: 14px;
		border: 1px solid #e1e8f1;
		background-color: #f7f9fb;
		padding: 4px;
		width: 100%;
		align-self: center;
		@include mediamax(680) {
			padding: 0;
			border-radius: unset;
			max-width: unset;
			gap: 24px;
			border: unset;
			background-color: transparent;
		}
		&__item {
			display: flex;
			flex-direction: column;
			background-color: $form-background;
			border-radius: 12px;
			border: 1px solid #e1e8f1;
			padding: 16px;
			gap: 16px;
			width: 100%;
			.header {
				display: flex;
				align-items: center;
				justify-content: space-between;
				gap: 8px;
				&__wallet {
					display: flex;
					align-items: center;
					gap: 8px;
				}
				&__icon {
					width: 24px;
					height: 24px;
					object-fit: contain;
					border-radius: 4px;
					img {
						width: 24px;
						height: 24px;
						object-fit: contain;
					}
					:deep(svg) {
						width: 24px;
						height: 24px;
					}
				}
				&__name {
					color: #303345;
					font-size: 14px;
					font-weight: 500;
					line-height: 20px;
				}
				&__status {
					display: inline-flex;
					align-items: center;
					gap: 6px;
					padding: 4px 8px;
					border-radius: 24px;
					font-size: 12px;
					min-height: 24px;
					background: rgba(#16a34a, 0.12);
					color: #16a34a;
				}
				&__dot {
					display: inline-block;
					width: 8px;
					height: 8px;
					border-radius: 100%;
					background: #16a34a;
				}
			}
			.info {
				display: flex;
				align-items: center;
				gap: 16px;
				@include mediamax(680) {
					flex-direction: column;
					align-items: unset;
				}
				&__inner {
					display: flex;
					align-items: center;
					gap: 8px;
				}
				&__btn {
					flex-grow: 1;
				}
			}
		}
	}
</style>
