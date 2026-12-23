export type InvoiceType = "static" | "dynamic";

export type InvoiceStatus =
	| "created"
	| "pending"
	| "unconfirmed-payment"
	| "paid"
	| "partially-paid"
	| "overpaid"
	| "cancelled"
	| "expired";

export interface IPaySimpleShop {
	name: string;
	url: string | null;
	site_verified?: boolean;
	allowed_hosts: string[];
	preferred_host: string;
}

export interface IPaySimpleInvoice {
	type: InvoiceType;
	status: InvoiceStatus;
	amount: string | null;
	currency: string;
	description: string;
	success_redirect_url: string | null;
	failure_redirect_url: string | null;
	user_contact: string | null;
	external_id: string;
	created_at: string;
	expires_at?: string | null;
	locked_currency?: string | null;
	locked_amount?: string | null;
	locked_rate?: string | null;
	locked_until?: string | null;
	locked_at?: string | null;
}

export interface IPaySimpleRateLockRequest {
	currency: string;
}

/** Lock fields as read from the invoice */
export interface IPaySimpleRateLock {
	locked_currency: string;
	locked_amount: string;
	locked_rate: string;
	locked_until: string;
	locked_at?: string | null;
}

export interface IPaySimpleWallet {
	currency: string;
	address: string;
	rate: string;
	currency_label?: string | null;
	token_label?: string | null;
	is_native?: boolean;
	contract_address?: string | null;
	sort_order?: number | null;
}

export interface IPaySimpleInvoiceResponse {
	shop: IPaySimpleShop;
	invoice: IPaySimpleInvoice;
	wallets: IPaySimpleWallet[];
}

/** Lightweight status payload — analogue of pay's tx-find. */
export interface IPaySimpleInvoiceStatusInvoice {
	status: InvoiceStatus;
	type: InvoiceType;
	amount: string | null;
	currency: string;
	payment_amount: string;
	expires_at?: string | null;
	locked_until?: string | null;
}

export interface IPaySimplePaymentDetails {
	currency_code: string;
	currency_name: string;
	blockchain: string;
	hash: string;
	amount: string;
	fiat_amount: string;
	fiat_currency: string;
	currency_label: string | null;
	token_label: string | null;
	is_native: boolean;
	contract_address: string | null;
	sort_order?: number | null;
	created_at: string;
}

export interface IPaySimpleInvoiceStatusResponse {
	invoice: IPaySimpleInvoiceStatusInvoice;
	confirmed: IPaySimplePaymentDetails[];
	unconfirmed: IPaySimplePaymentDetails[];
}

export const INVOICE_FINAL_STATUSES: InvoiceStatus[] = ["paid", "cancelled", "overpaid", "expired"];
export const INVOICE_SUCCESS_STATUSES: InvoiceStatus[] = ["paid", "overpaid"];
/** Waiting for first payment (wallets ready, nothing received yet). */
export const INVOICE_WAITING_STATUSES: InvoiceStatus[] = ["created", "pending"];
/** Payment seen on-chain but not fully settled yet. */
export const INVOICE_PAYMENT_FOUND_STATUSES: InvoiceStatus[] = ["unconfirmed-payment", "partially-paid"];

/** Invoice no longer accepts payments, but nothing failed. */
export type TInvoiceClosedStatus = Extract<InvoiceStatus, "cancelled" | "expired">;
export const INVOICE_CLOSED_STATUSES: TInvoiceClosedStatus[] = ["cancelled", "expired"];

export const isInvoiceClosedStatus = (status: InvoiceStatus): status is TInvoiceClosedStatus =>
	(INVOICE_CLOSED_STATUSES as InvoiceStatus[]).includes(status);
export const isInvoiceFinalStatus = (status: InvoiceStatus): boolean => INVOICE_FINAL_STATUSES.includes(status);
export const isInvoiceSuccessStatus = (status: InvoiceStatus): boolean => INVOICE_SUCCESS_STATUSES.includes(status);
export const isInvoiceWaitingStatus = (status: InvoiceStatus): boolean => INVOICE_WAITING_STATUSES.includes(status);
export const isInvoicePaymentFoundStatus = (status: InvoiceStatus): boolean =>
	INVOICE_PAYMENT_FOUND_STATUSES.includes(status);
