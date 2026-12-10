import type { TFormErrorType } from "@pay-shared/utils/types/payerForm";

export const PAYER_STEP = {
	selectCurrency: 1,
	selectChain: 2,
	sendPayment: 3,
	confirmation: 4,
	result: 5
} as const;

export type TPayerStep = (typeof PAYER_STEP)[keyof typeof PAYER_STEP];

/** i18n keys for the form error screen */
export const FORM_ERROR_CONTENT: Record<TFormErrorType, { title: string; message: string }> = {
	error: {
		title: "Error",
		message: "An unexpected error occurred. Try again later or contact support"
	},
	"store-disabled": {
		title: "Error",
		message: "This store has been disabled by the administrator. Try again later or contact support"
	},
	"wrong-host": {
		title: "Error",
		message: "This payment page is not available at this address"
	},
	expired: {
		title: "Payment time has expired",
		message: "Invoice expired description"
	},
	cancelled: {
		title: "Invoice cancelled",
		message: "Invoice cancelled description"
	}
};

export const FORM_ERROR_CLOSED_TYPES: TFormErrorType[] = ["expired", "cancelled"];
