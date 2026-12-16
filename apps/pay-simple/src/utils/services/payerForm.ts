import api from "@pay-simple/utils/libs/axios";
import type {
	IPaySimpleInvoiceResponse,
	IPaySimpleInvoiceStatusResponse,
	IPaySimpleRateLockRequest
} from "@pay-simple/utils/types/paySimple";

const invoicePath = (uuid: string) => `/public/invoices/${encodeURIComponent(uuid)}`;

export const getApiInvoice = async (uuid: string): Promise<IPaySimpleInvoiceResponse> => {
	const resp = await api.get(invoicePath(uuid), { suppressNotify: true } as any);
	return resp.data.data;
};

export const getApiInvoiceStatus = async (uuid: string): Promise<IPaySimpleInvoiceStatusResponse> => {
	const resp = await api.get(`${invoicePath(uuid)}/status`, { suppressNotify: true } as any);
	return resp.data.data;
};

export const postApiInvoiceLock = async (
	uuid: string,
	body: IPaySimpleRateLockRequest
): Promise<IPaySimpleInvoiceResponse> => {
	const resp = await api.post(`${invoicePath(uuid)}/lock`, body, { suppressNotify: true } as any);
	return resp.data.data;
};
