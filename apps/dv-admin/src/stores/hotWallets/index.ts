import { defineStore, storeToRefs } from "pinia";
import { ref } from "vue";
import { getApiWalletSummary, getApiWallets } from "@dv-admin/utils/services/hotWallets";
import type { IHotWalletsItem, IHotWalletsRequest, IWalletSummaryResponse } from "@dv-admin/utils/types/api/apiGo";
import { useProjectsStore } from "@dv-admin/stores/projects";
import { walletsFilterStartData } from "@dv-admin/stores/hotWallets/utils";
import { getApiWalletBalancesHot } from "@dv-admin/utils/services/dashboard";
import type { UItableMeta } from "@dv.net/ui-kit/dist/components/UiTable/types";
import { parsePagination } from "@dv-admin/utils/helpers/parsePagination";

export const useHotWalletsStore = defineStore("hotWallets", () => {
	const { projects } = storeToRefs(useProjectsStore());
	const { getProjects } = useProjectsStore();

	const isLoading = ref<boolean>(true);
	const isLoadingWalletSummary = ref<boolean>(false);
	const currentBlockchainHotWallets = ref<string>("all");
	const selectedBlockchainFromDashboard = ref<string>();
	const walletBalancesHot = ref<string>("");
	const isLoadingWalletBalancesHot = ref<boolean>(true);
	const isHideLowBalance = ref<boolean>(true);
	const balanceFiatFrom = ref<number | null>(null);
	const wallets = ref<IHotWalletsItem[]>([]);
	const walletsPagination = ref<UItableMeta | null>(null);
	const walletSummary = ref<IWalletSummaryResponse[]>([]);
	const walletsFilter = ref<IHotWalletsRequest>(structuredClone(walletsFilterStartData));
	const displayedWallets = ref<number>(3);

	const getWallets = async (typeRequest?: "pagination") => {
		try {
			isLoading.value = true;
			if (!projects.value || !projects.value.length) await getProjects();
			if (!projects.value || !projects.value.length) return;
			walletsFilter.value.store_ids = projects.value.map((item) => item.id);
			walletsFilter.value.page =
				typeRequest === "pagination" && walletsPagination.value?.page ? walletsPagination.value.page : 1;
			walletsFilter.value.balance_fiat_from = balanceFiatFrom.value
				? balanceFiatFrom.value
				: isHideLowBalance.value
					? 1
					: null;
			walletsFilter.value.currency_id =
				currentBlockchainHotWallets.value && currentBlockchainHotWallets.value !== "all"
					? currentBlockchainHotWallets.value
					: null;

			const data = await getApiWallets(walletsFilter.value);
			if (data.items) wallets.value = data.items;
			if (data.pagination) walletsPagination.value = parsePagination(data.pagination);
		} catch (error: any) {
			wallets.value = [];
			walletsPagination.value = null;
			throw error;
		} finally {
			isLoading.value = false;
		}
	};

	const getWalletSummary = async (minBalance?: number, isTakeIntoAccountMinBalance?: boolean) => {
		try {
			isLoadingWalletSummary.value = true;
			const data = await getApiWalletSummary(
				minBalance || (isTakeIntoAccountMinBalance && isHideLowBalance.value ? 1 : undefined)
			);
			if (data) walletSummary.value = data;
			displayedWallets.value =
				walletSummary.value.slice(0, 3).some((item) => item.currency.id === currentBlockchainHotWallets.value) ||
				currentBlockchainHotWallets.value === "all"
					? 3
					: 4;
		} catch (error: any) {
			throw error;
		} finally {
			isLoadingWalletSummary.value = false;
		}
	};

	const getWalletBalancesHot = async () => {
		try {
			const data = await getApiWalletBalancesHot();
			if (data) walletBalancesHot.value = data;
		} catch (error: any) {
			throw error;
		} finally {
			isLoadingWalletBalancesHot.value = false;
		}
	};

	const setWalletHotBalancePolling = async () => {
		try {
			await getWalletBalancesHot();
			setTimeout(setWalletHotBalancePolling, 10_000);
		} catch (error: any) {
			console.error(error);
		}
	};

	const resetDataHotWallets = () => {
		isHideLowBalance.value = true;
		walletsFilter.value = structuredClone(walletsFilterStartData);
		currentBlockchainHotWallets.value = "all";
		walletSummary.value = [];
	};

	return {
		isLoading,
		wallets,
		walletSummary,
		walletsPagination,
		walletsFilter,
		walletBalancesHot,
		isHideLowBalance,
		isLoadingWalletSummary,
		currentBlockchainHotWallets,
		selectedBlockchainFromDashboard,
		balanceFiatFrom,
		displayedWallets,
		isLoadingWalletBalancesHot,
		getWallets,
		getWalletBalancesHot,
		getWalletSummary,
		setWalletHotBalancePolling,
		resetDataHotWallets
	};
});
