import api from "@dv-admin/utils/libs/axios";
import type {
	IExternalWalletRequest,
	IExternalWithdrawRequest,
	IExternalWithdrawalResponse,
	IHotWalletsRequest,
	IHotWalletsResponse,
	IMarkIsDirtyRequest,
	IWalletSummaryResponse
} from "@dv-admin/utils/types/api/apiGo";

export const getApiWallets = async (body: IHotWalletsRequest): Promise<IHotWalletsResponse> => {
	const resp = await api.post("/dv-admin/wallet", body);
	return resp.data.data;
};

export const getApiWalletSummary = async (min_balance?: number): Promise<IWalletSummaryResponse[]> => {
	const params = { params: min_balance ? { min_balance } : {} };
	const resp = await api.get("/dv-admin/wallet/summary", params);
	return resp.data.data;
};

export const postApiWithdrawManual = async (currency_id: string, wallet_address_id: string) => {
	await api.post("/dv-admin/withdrawal/withdraw-manual", { currency_id, wallet_address_id });
};

export const postApiWithdrawProcessing = async (currency_id: string, wallet_address_id: string) => {
	await api.post("/dv-admin/withdrawal/withdraw-to-processing", { currency_id, wallet_address_id });
};

export const postApiWithdrawExternal = async (body: IExternalWithdrawRequest): Promise<IExternalWithdrawalResponse> => {
	const resp = await api.post("/dv-admin/withdrawal/withdraw-external", body, { suppressNotify: true });
	return resp.data.data;
};

export const postApiWalletAddresses = async (body: IExternalWalletRequest): Promise<string> => {
	const resp = await api.post(`/dv-admin/wallet/addresses`, body);
	return resp.data.data.pay_url;
};

export const postApiWalletAddressesMarkIsDirty = async (body: IMarkIsDirtyRequest) => {
	await api.post("/dv-admin/wallet/addresses/dirty", body);
};
