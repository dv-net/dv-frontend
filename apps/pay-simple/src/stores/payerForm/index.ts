import { defineStore } from "pinia";
import { computed, ref, watch } from "vue";
import { getApiInvoice, getApiInvoiceStatus, postApiInvoiceLock } from "@pay-simple/utils/services/payerForm.ts";
import type { IPayerAddressResponse, IPayerStoreResponse } from "@pay-shared/utils/types/payer";
import type { ITransactionsLsSnapshot, IWalletTransactionResponse } from "@pay-shared/utils/types/transaction";
import {
	changeChainBsc,
	formatAmountBlockchain,
	getCurrentBlockchain,
	getCurrentCoin
} from "@shared/utils/helpers/general.ts";
import { isLessThan1Hour } from "@pay-shared/utils/helpers/dateParse";
import { getSafeUrl } from "@shared/utils/helpers/url";
import type { BlockchainType } from "@shared/utils/types/blockchain";
import type { CurrencyType } from "@shared/utils/types/blockchain";
import { SORT_CHAIN } from "@pay-shared/utils/constants/blockchain";
import { loaderShutdown } from "@pay-shared/utils/helpers/general";
import type { IPayerFormTimelineItem, TFormErrorType } from "@pay-shared/utils/types/payerForm";
import { PAYER_STEP } from "@pay-shared/utils/constants/payerForm";
import { isPaymentDetected, isPaymentStage } from "@pay-shared/utils/helpers/payerStep";
import {
	mapPaySimpleInvoiceToPayerResponse,
	mapPaySimplePaymentToTransaction,
	parseFiatAmount
} from "@pay-simple/utils/helpers/mapPaySimpleInvoice";
import type {
	IPaySimpleInvoice,
	IPaySimpleInvoiceStatusResponse,
	IPaySimpleRateLock,
	InvoiceStatus,
	TInvoiceClosedStatus
} from "@pay-simple/utils/types/paySimple";
import {
	isInvoiceClosedStatus,
	isInvoiceFinalStatus,
	isInvoiceSuccessStatus
} from "@pay-simple/utils/types/paySimple";
import { TRANSACTIONS_LS_PREFIX } from "@pay-simple/utils/constants/payerForm";
import {
	clearTransactionsSnapshot,
	readTransactionsSnapshot,
	writeTransactionsSnapshot
} from "@pay-shared/utils/helpers/transactionsLs";
import { isInvoiceHostAllowed } from "@pay-simple/utils/helpers/invoiceHost";

export const usePayerFormStore = defineStore("payerForm", () => {
	const isLoading = ref<boolean>(false);
	const isPreparingWallets = ref<boolean>(false);
	const isPoolingProgress = ref<boolean>(true);
	const currentStep = ref<number>(PAYER_STEP.selectCurrency);
	const currentCurrency = ref<string | null>(null);
	const currentChain = ref<string | null>(null);
	const payerId = ref<string | null>(null);
	const invoiceUuid = ref<string | null>(null);
	const amount = ref<number | null>(null);
	const paidAmount = ref<number>(0);
	const rates = ref<Record<string, string> | null>(null);
	const store = ref<IPayerStoreResponse | null>(null);
	const invoice = ref<IPaySimpleInvoice | null>(null);
	const siteVerified = ref<boolean | null>(null);
	const addresses = ref<IPayerAddressResponse[]>([]);
	const arrayCurrencyIds = ref<string[]>([]);
	const transactionsConfirmed = ref<IWalletTransactionResponse[]>([]);
	const transactionsUnconfirmed = ref<IWalletTransactionResponse[]>([]);
	const isTransactionsSynced = ref<boolean>(false);
	const currentTransaction = ref<IWalletTransactionResponse | null>(null);
	const errorStore = ref<TFormErrorType | null>(null);
	const rateLock = ref<IPaySimpleRateLock | null>(null);
	const isRateLocking = ref<boolean>(false);
	const isRateLockFailed = ref<boolean>(false);
	/** Fiat remainder is already shown; the crypto lock stays old until a full invoice read succeeds */
	const rateLockReloadPending = ref<boolean>(false);
	/** `locked_until` has passed; the amount falls back to the live rate */
	const isRateLockOverdue = ref<boolean>(false);
	let rateLockRequestId = 0;
	let rateLockRequestCurrency: string | null = null;
	const moneyCameAudioRef = ref<HTMLAudioElement | null>(null);
	const paymentFoundAudioRef = ref<HTMLAudioElement | null>(null);
	/** Form step → timeline item id */
	const stepMap = ref<Record<number, number>>({
		[PAYER_STEP.selectCurrency]: 1,
		[PAYER_STEP.selectChain]: 2,
		[PAYER_STEP.sendPayment]: 3,
		[PAYER_STEP.confirmation]: 3,
		[PAYER_STEP.result]: 4
	});
	const timeline = ref<IPayerFormTimelineItem[]>([
		{
			id: 1,
			label: "Select currency",
			isActive: true,
			callback: () =>
				isPaymentDetected(currentStep.value) ? false : (currentStep.value = PAYER_STEP.selectCurrency)
		},
		{
			id: 2,
			label: "select-blockchain.one",
			isActive: false,
			callback: () =>
				filteredBlockchains.value.length > 1 && !isPaymentDetected(currentStep.value)
					? (currentStep.value = PAYER_STEP.selectChain)
					: false,
			isAvailable: () => filteredBlockchains.value.length > 1
		},
		{ id: 3, label: "Sending a payment", isActive: false },
		{ id: 4, label: "Ready", isActive: false }
	]);

	const invoiceCurrency = computed<string>(() => invoice.value?.currency || store.value?.currency_id || "USD");
	const isStaticInvoice = computed<boolean>(() => invoice.value?.type === "static");
	const isPartiallyPaid = computed<boolean>(() => invoice.value?.status === "partially-paid");
	const amountDue = computed<number | null>(() => {
		if (!isPartiallyPaid.value || amount.value == null) return amount.value;
		const dueCents = Math.ceil(Number((amount.value * 100 - paidAmount.value * 100).toFixed(6)));
		return Math.max(dueCents, 0) / 100;
	});
	const returnUrl = computed<string | null>(
		() => getSafeUrl(invoice.value?.failure_redirect_url) || getSafeUrl(store.value?.site_url)
	);
	const isSiteUnverified = computed<boolean>(() => siteVerified.value === false);

	const isTransactionFound = computed<boolean>(
		() =>
			Boolean(currentTransaction.value) ||
			transactionsConfirmed.value.length > 0 ||
			transactionsUnconfirmed.value.length > 0
	);
	/** `expires_at` has passed; flips on time, not on the next poll */
	const isInvoiceOverdue = ref<boolean>(false);
	let overdueTimeout: ReturnType<typeof setTimeout> | null = null;
	watch(
		() => invoice.value?.expires_at,
		(expiresAt) => {
			if (overdueTimeout) clearTimeout(overdueTimeout);
			overdueTimeout = null;
			const leftMs = expiresAt ? Date.parse(expiresAt) - Date.now() : NaN;
			isInvoiceOverdue.value = Number.isFinite(leftMs) && leftMs <= 0;
			if (leftMs > 0) overdueTimeout = setTimeout(() => (isInvoiceOverdue.value = true), Math.min(leftMs, 2 ** 31 - 1));
		},
		{ immediate: true }
	);
	/** Backend never expires a partially paid invoice: the rest is still accepted at the live rate */
	const isPartiallyPaidOverdue = computed<boolean>(() => isPartiallyPaid.value && isInvoiceOverdue.value);

	/** Partially paid invoice still waits for the rest, so earlier payments must not hide the timer */
	const isShowExpiryTimer = computed<boolean>(
		() =>
			!isStaticInvoice.value &&
			Boolean(invoice.value?.expires_at) &&
			isTransactionsSynced.value &&
			!currentTransaction.value &&
			!isPartiallyPaidOverdue.value &&
			(isPartiallyPaid.value || !isTransactionFound.value) &&
			!errorStore.value
	);

	const isShowAdvertising = computed<boolean>(() => !isPaymentStage(currentStep.value));
	const isShowBlockLatestTransactions = computed<boolean>(() => {
		return !errorStore.value && !isPaymentStage(currentStep.value) && Boolean(transactionsConfirmed.value.length);
	});

	const applyPayerData = (
		mapped: ReturnType<typeof mapPaySimpleInvoiceToPayerResponse>,
		invoiceData: IPaySimpleInvoice
	) => {
		store.value = mapped.store;
		rates.value = mapped.rates;
		addresses.value = mapped.addresses;
		arrayCurrencyIds.value = mapped.addresses.map((item) => item.currency.id).filter(Boolean);
		invoice.value = invoiceData;
		amount.value = parseFiatAmount(invoiceData.amount);
		rateLock.value = pickRateLock(invoiceData);
	};

	const pickRateLock = (data: IPaySimpleInvoice): IPaySimpleRateLock | null => {
		const { locked_currency, locked_amount, locked_rate, locked_until, locked_at } = data;
		if (!locked_currency || !locked_amount || !locked_rate || !locked_until) return null;
		return { locked_currency, locked_amount, locked_rate, locked_until, locked_at };
	};

	const rejectForeignHost = () => {
		errorStore.value = "wrong-host";
		isPoolingProgress.value = false;
		timeline.value.forEach((item) => (item.isActive = false));
	};

	const getInvoiceInfo = async (uuid: string) => {
		try {
			const data = await getApiInvoice(uuid);
			if (!isInvoiceHostAllowed(window.location.hostname, data.shop.allowed_hosts)) {
				rejectForeignHost();
				throw new Error("Invoice host is not allowed");
			}
			applyPayerData(mapPaySimpleInvoiceToPayerResponse(data), data.invoice);
			siteVerified.value = data.shop.site_verified ?? null;
			if (isInvoiceClosedStatus(data.invoice.status)) finishAsClosed(data.invoice.status);
			return data.invoice;
		} catch (error: any) {
			if (errorStore.value !== "wrong-host") getError(error?.response?.status ?? error?.status);
			throw error;
		}
	};

	const getStartInfo = async (uuid?: string) => {
		try {
			isLoading.value = true;
			invoiceUuid.value = uuid || null;
			payerId.value = uuid || null;
			if (invoiceUuid.value) await getInvoiceInfo(invoiceUuid.value);
		} catch (error: any) {
			throw error;
		} finally {
			isLoading.value = false;
			isPreparingWallets.value = !errorStore.value && addresses.value.length === 0;
			loaderShutdown();
		}
	};

	/** Re-fetches the invoice (and wallets) without the initial loading skeleton. */
	const pollWalletsInfo = async (): Promise<boolean> => {
		try {
			if (invoiceUuid.value) await getInvoiceInfo(invoiceUuid.value);
			if (errorStore.value) {
				isPreparingWallets.value = false;
				return false;
			}
			if (addresses.value.length > 0) {
				isPreparingWallets.value = false;
				return true;
			}
			return false;
		} catch (error: any) {
			isPreparingWallets.value = false;
			throw error;
		}
	};

	const syncInvoiceStatus = (status: InvoiceStatus, expiresAt?: string | null, lockedUntil?: string | null) => {
		if (!invoice.value) return;
		invoice.value = {
			...invoice.value,
			status,
			...(expiresAt !== undefined && { expires_at: expiresAt })
		};
		if (lockedUntil && rateLock.value && rateLock.value.locked_until !== lockedUntil) {
			rateLock.value = { ...rateLock.value, locked_until: lockedUntil };
		}
	};

	/** Static invoices have a payer-editable amount; after `expires_at` the backend refuses to lock */
	const isRateLockEnabled = computed<boolean>(
		() => Boolean(invoice.value) && !isStaticInvoice.value && !isInvoiceOverdue.value
	);

	const currentRateLock = computed<IPaySimpleRateLock | null>(() =>
		rateLock.value && !isRateLockOverdue.value && rateLock.value.locked_currency === currentCurrencyChainId.value
			? rateLock.value
			: null
	);

	/**
	 * The in-memory lock still quotes the amount from before this payment.
	 * A full invoice read is what a refresh does, and it carries the remainder.
	 */
	const reloadRateLock = async (uuid: string): Promise<boolean> => {
		const requestId = ++rateLockRequestId;
		rateLockRequestCurrency = null;
		isRateLocking.value = false;
		try {
			const data = await getApiInvoice(uuid);
			if (requestId !== rateLockRequestId) return false;
			if (!isInvoiceHostAllowed(window.location.hostname, data.shop.allowed_hosts)) {
				rateLockReloadPending.value = false;
				rejectForeignHost();
				return false;
			}
			rateLock.value = pickRateLock(data.invoice);
			siteVerified.value = data.shop.site_verified ?? null;
			if (data.wallets.length) rates.value = mapPaySimpleInvoiceToPayerResponse(data).rates;
			if (invoice.value) {
				const { locked_currency, locked_amount, locked_rate, locked_until, locked_at } = data.invoice;
				invoice.value = {
					...invoice.value,
					locked_currency,
					locked_amount,
					locked_rate,
					locked_until,
					locked_at
				};
			}
			rateLockReloadPending.value = false;
			return true;
		} catch {
			return false;
		}
	};

	/** Same currency inside the window returns the same lock; otherwise the backend starts a new one */
	const lockRate = async () => {
		const uuid = invoiceUuid.value;
		const currency = currentCurrencyChainId.value;
		if (!uuid || !currency || !isRateLockEnabled.value) return;
		if (isRateLocking.value && rateLockRequestCurrency === currency) return;
		const requestId = ++rateLockRequestId;
		rateLockRequestCurrency = currency;
		isRateLocking.value = true;
		isRateLockFailed.value = false;
		try {
			const data = await postApiInvoiceLock(uuid, { currency });
			if (requestId !== rateLockRequestId) return;
			const lock = pickRateLock(data.invoice);
			if (!lock) throw new Error("Rate lock is missing in the response");
			invoice.value = data.invoice;
			rates.value = mapPaySimpleInvoiceToPayerResponse(data).rates;
			rateLock.value = lock;
		} catch {
			if (requestId === rateLockRequestId) isRateLockFailed.value = true;
		} finally {
			if (requestId === rateLockRequestId) isRateLocking.value = false;
		}
	};

	const applyStatusPayments = (data: IPaySimpleInvoiceStatusResponse) => {
		paidAmount.value = parseFiatAmount(data.invoice.payment_amount) ?? 0;
		transactionsConfirmed.value = data.confirmed.map((payment) => {
			const mapped = mapPaySimplePaymentToTransaction(payment);
			return {
				...mapped,
				is_less_than_1_hour: isLessThan1Hour(mapped.created_at, new Date().toISOString())
			};
		});
		transactionsUnconfirmed.value = data.unconfirmed.map((payment) => mapPaySimplePaymentToTransaction(payment));
		isTransactionsSynced.value = true;
	};

	/** Polling stops on a closed invoice, so payments are fetched once to tell "expired" from "expired but paid" */
	const loadExpiredInvoicePayments = async (uuid: string) => {
		try {
			applyStatusPayments(await getApiInvoiceStatus(uuid));
		} catch {
			// The closed screen still renders without the paid hint
		}
	};

	const hasExpiredInvoicePayment = computed<boolean>(
		() => paidAmount.value > 0 || isTransactionFound.value
	);

	const finishAsClosed = (status: TInvoiceClosedStatus) => {
		isPoolingProgress.value = false;
		errorStore.value = status;
		timeline.value.forEach((item) => (item.isActive = false));
		if (invoiceUuid.value) clearTransactionsSnapshot(TRANSACTIONS_LS_PREFIX, invoiceUuid.value);
		if (status === "expired" && invoiceUuid.value && !isTransactionsSynced.value) {
			void loadExpiredInvoicePayments(invoiceUuid.value);
		}
	};

	const finishWithSuccess = (tx?: IWalletTransactionResponse | null, options?: { redirect?: boolean }) => {
		if (currentStep.value === PAYER_STEP.result) return;
		if (tx) currentTransaction.value = tx;
		isPoolingProgress.value = false;
		if (invoiceUuid.value) clearTransactionsSnapshot(TRANSACTIONS_LS_PREFIX, invoiceUuid.value);
		currentStep.value = PAYER_STEP.result;
		moneyCameAudioRef.value?.play();
		const successUrl = options?.redirect ? getSafeUrl(invoice.value?.success_redirect_url) : null;
		if (successUrl) window.location.href = successUrl;
	};

	/** The confirmed payment did not cover the invoice: back to sending the rest */
	const continueAfterPartialPayment = (uuid: string) => {
		currentTransaction.value = null;
		writeTransactionsSnapshot(TRANSACTIONS_LS_PREFIX, uuid, {
			confirmed: transactionsConfirmed.value,
			unconfirmed: transactionsUnconfirmed.value
		});
		currentStep.value = PAYER_STEP.sendPayment;
	};

	/** A static invoice is always `pending`, so a confirmed tx means success; a dynamic one waits for its status */
	const resolveConfirmedTransaction = (tx: IWalletTransactionResponse, uuid: string) => {
		if (isPartiallyPaid.value) return continueAfterPartialPayment(uuid);
		if (isStaticInvoice.value) return finishWithSuccess(tx);
		currentTransaction.value = tx;
		if (currentStep.value === PAYER_STEP.confirmation) return;
		currentStep.value = PAYER_STEP.confirmation;
		paymentFoundAudioRef.value?.play();
	};

	/**
	 * Polls `/public/invoices/{uuid}/status`.
	 * Step 3 → new unconfirmed → 4 → confirmed → 5.
	 * If payment appears only in confirmed (skipped unconfirmed) → jump to 5 from step 3.
	 * Dynamic invoice reaches 5 only on paid/overpaid; partially-paid returns to 3 for the rest.
	 */
	const getInvoiceStatusPoll = async (uuid: string) => {
		try {
			const data = await getApiInvoiceStatus(uuid);
			const wasPartiallyPaid = isPartiallyPaid.value;
			const prevPaid = paidAmount.value;
			syncInvoiceStatus(data.invoice.status, data.invoice.expires_at, data.invoice.locked_until);
			applyStatusPayments(data);
			// Status carries the paid fiat, but the crypto sum stays on the previous lock until the invoice is reread
			if (!isPartiallyPaid.value) {
				rateLockReloadPending.value = false;
			} else if (!wasPartiallyPaid || paidAmount.value > prevPaid || rateLockReloadPending.value) {
				rateLockReloadPending.value = true;
				await reloadRateLock(uuid);
			}

			const currentHash = currentTransaction.value?.hash;
			if (currentHash) {
				const fresh =
					transactionsUnconfirmed.value.find((item) => item.hash === currentHash) ??
					transactionsConfirmed.value.find((item) => item.hash === currentHash);
				if (fresh) currentTransaction.value = fresh;
			}

			if (isInvoiceClosedStatus(data.invoice.status)) {
				finishAsClosed(data.invoice.status);
				return;
			}

			// Fully paid dynamic invoice — keep user on success step even after refresh
			if (isInvoiceSuccessStatus(data.invoice.status)) {
				finishWithSuccess(transactionsConfirmed.value[0] || currentTransaction.value, { redirect: true });
				return;
			}

			const transactionsLs = readTransactionsSnapshot(TRANSACTIONS_LS_PREFIX, uuid);
			if (!transactionsLs) {
				writeTransactionsSnapshot(TRANSACTIONS_LS_PREFIX, uuid, {
					confirmed: transactionsConfirmed.value,
					unconfirmed: transactionsUnconfirmed.value
				});
				return;
			}

			// Step 3: new unconfirmed → step 4; new confirmed (skipped unconfirmed) → step 5
			if (currentStep.value === PAYER_STEP.sendPayment) {
				const newUnconfirmed = checkForNewUnconfirmedTransactions(transactionsLs);
				if (newUnconfirmed.length) {
					currentTransaction.value = newUnconfirmed[0];
					currentStep.value = PAYER_STEP.confirmation;
					paymentFoundAudioRef.value?.play();
					return;
				}
				const newConfirmed = checkForNewConfirmedTransactions(transactionsLs);
				if (newConfirmed.length) {
					resolveConfirmedTransaction(newConfirmed[0], uuid);
					return;
				}
			}

			// Step 4: tracked tx moved to confirmed
			if (currentStep.value === PAYER_STEP.confirmation) {
				const find = transactionsConfirmed.value.find((item) => item.hash === currentTransaction.value?.hash);
				if (find) {
					resolveConfirmedTransaction(find, uuid);
					return;
				}
				if (isInvoiceFinalStatus(data.invoice.status)) {
					isPoolingProgress.value = false;
				}
			}
		} catch (error: any) {
			throw error;
		}
	};

	const currentCurrencyChainId = computed<string | null>(() => {
		if (!currentCurrency.value || !currentChain.value) return null;
		return `${currentCurrency.value}.${currentChain.value}`;
	});

	let rateLockTimeout: ReturnType<typeof setTimeout> | null = null;
	watch(
		() => (rateLock.value?.locked_currency === currentCurrencyChainId.value ? rateLock.value.locked_until : null),
		(lockedUntil) => {
			if (rateLockTimeout) clearTimeout(rateLockTimeout);
			rateLockTimeout = null;
			const leftMs = lockedUntil ? Date.parse(lockedUntil) - Date.now() : NaN;
			isRateLockOverdue.value = Number.isFinite(leftMs) && leftMs <= 0;
			if (leftMs > 0) {
				rateLockTimeout = setTimeout(() => (isRateLockOverdue.value = true), Math.min(leftMs, 2 ** 31 - 1));
			}
		},
		{ immediate: true }
	);

	/** Locks when the selected currency has no active lock */
	const ensureRateLock = () => {
		if (!currentCurrencyChainId.value || errorStore.value || currentRateLock.value) return;
		void lockRate();
	};

	const currentAddress = computed<string | null>(() => {
		if (!currentCurrencyChainId.value) return null;
		const findAddress = addresses.value.find((item) => item.currency.id === currentCurrencyChainId.value);
		return findAddress ? findAddress.address : null;
	});

	const filteredBlockchains = computed<IPayerAddressResponse[]>(() => {
		if (!currentCurrency.value) return [];
		const filteredCurrency: IPayerAddressResponse[] = addresses.value.filter(
			(item) => currentCurrency.value === getCurrentCoin(item.currency.id)
		);
		const unique = new Map<BlockchainType, IPayerAddressResponse>();
		filteredCurrency.forEach((item) => {
			if (!unique.has(item.currency.id)) unique.set(item.currency.id, item);
		});
		return Array.from(unique.values()).sort((a, b) => {
			const aChain = getCurrentBlockchain(a.currency.id);
			const bChain = getCurrentBlockchain(b.currency.id);
			const ia = SORT_CHAIN.indexOf(aChain);
			const ib = SORT_CHAIN.indexOf(bChain);
			const ra = ia === -1 ? Number.MAX_SAFE_INTEGER : ia;
			const rb = ib === -1 ? Number.MAX_SAFE_INTEGER : ib;
			return ra === rb ? aChain.localeCompare(bChain) : ra - rb;
		});
	});

	const filteredCurrencies = computed<IPayerAddressResponse[]>(() => {
		const unique = new Map<CurrencyType, IPayerAddressResponse>();
		addresses.value.forEach((item) => {
			const coin = getCurrentCoin(item.currency.id) as CurrencyType;
			if (!unique.has(coin)) {
				const blockchains = addresses.value
					.filter((el) => getCurrentCoin(el.currency.id) === coin)
					.map((c) => changeChainBsc(getCurrentBlockchain(c.currency.id)))
					.filter(Boolean) as string[];
				const sortedBlockchains = [...new Set(blockchains)].sort((a, b) => {
					const ia = SORT_CHAIN.indexOf(a);
					const ib = SORT_CHAIN.indexOf(b);
					const ra = ia === -1 ? Number.MAX_SAFE_INTEGER : ia;
					const rb = ib === -1 ? Number.MAX_SAFE_INTEGER : ib;
					return ra === rb ? a.localeCompare(b) : ra - rb;
				});
				unique.set(coin, {
					...item,
					currency: {
						...item.currency,
						blockchains: sortedBlockchains.map((item) => ({ blockchain: item, isActive: false }))
					}
				});
			}
		});
		return Array.from(unique.values()).sort((a, b) => {
			const aSort = a.currency.sort_order ?? Number.MAX_SAFE_INTEGER;
			const bSort = b.currency.sort_order ?? Number.MAX_SAFE_INTEGER;
			return aSort - bSort;
		});
	});

	const getAmountRate = (currency: string): string => {
		if (!amountDue.value || !rates.value || !currency) return "0";
		// Exact id first, then coin part only (BNB ≠ USDC.BNBSmartChain)
		const entries = Object.entries(rates.value);
		const find = entries.find(([key]) => key === currency) || entries.find(([key]) => getCurrentCoin(key) === currency);
		if (!find) return "0";
		const result: number = amountDue.value / parseFloat(find[1]);
		return formatAmountBlockchain(result, { currencyId: find[0], errorValue: "0" });
	};

	const checkValidationCurrencyAndChain = (
		token?: string | null,
		chain?: string | null,
		currencyId?: string | null
	): boolean => {
		if (currencyId) return arrayCurrencyIds.value.includes(currencyId);
		if (token && chain) return arrayCurrencyIds.value.includes(`${token}.${chain}`);
		if (token) return arrayCurrencyIds.value.some((item) => getCurrentCoin(item) === token);
		if (chain) return arrayCurrencyIds.value.some((item) => getCurrentBlockchain(item) === chain);
		return false;
	};

	const checkForNewUnconfirmedTransactions = (
		transactionsLs: ITransactionsLsSnapshot
	): IWalletTransactionResponse[] => {
		if (!currentCurrencyChainId.value) return [];
		return transactionsUnconfirmed.value.filter(
			(newTx) =>
				Boolean(newTx.hash) &&
				newTx.currency_code === currentCurrencyChainId.value &&
				!transactionsLs.unconfirmed.some((oldTx) => oldTx.hash === newTx.hash)
		);
	};

	const checkForNewConfirmedTransactions = (transactionsLs: ITransactionsLsSnapshot): IWalletTransactionResponse[] => {
		if (!currentCurrencyChainId.value) return [];
		return transactionsConfirmed.value.filter(
			(newTx) =>
				Boolean(newTx.hash) &&
				newTx.currency_code === currentCurrencyChainId.value &&
				!transactionsLs.confirmed.some((oldTx) => oldTx.hash === newTx.hash)
		);
	};

	const getError = (code?: number) => {
		errorStore.value = code === 410 ? "store-disabled" : "error";
		timeline.value.forEach((item) => (item.isActive = false));
	};

	return {
		isLoading,
		isPreparingWallets,
		currentChain,
		currentCurrency,
		currentStep,
		amount,
		payerId,
		invoiceUuid,
		invoice,
		invoiceCurrency,
		isSiteUnverified,
		isStaticInvoice,
		isPartiallyPaid,
		paidAmount,
		amountDue,
		returnUrl,
		timeline,
		isPoolingProgress,
		rates,
		store,
		addresses,
		transactionsConfirmed,
		transactionsUnconfirmed,
		arrayCurrencyIds,
		currentTransaction,
		errorStore,
		currentCurrencyChainId,
		currentAddress,
		filteredBlockchains,
		isShowAdvertising,
		isShowBlockLatestTransactions,
		isShowExpiryTimer,
		isPartiallyPaidOverdue,
		hasExpiredInvoicePayment,
		isRateLockEnabled,
		currentRateLock,
		isRateLocking,
		isRateLockFailed,
		stepMap,
		filteredCurrencies,
		moneyCameAudioRef,
		paymentFoundAudioRef,

		getAmountRate,
		getInvoiceInfo,
		getInvoiceStatusPoll,
		checkValidationCurrencyAndChain,
		getStartInfo,
		pollWalletsInfo,
		lockRate,
		ensureRateLock
	};
});
