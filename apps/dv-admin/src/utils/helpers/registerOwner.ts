import { HttpStatusCode } from "axios";

export type TRegisterOwnerError = "already-registered" | "wrong-words" | "phrase-reset" | "invalid-mnemonic" | "other";

export const getRegisterOwnerError = (error: any): TRegisterOwnerError => {
	const status: number | undefined = error?.response?.status;
	const message: string = error?.response?.data?.errors?.[0]?.message ?? "";

	if (status === HttpStatusCode.BadRequest && message.includes("already registered")) return "already-registered";
	if (status !== HttpStatusCode.UnprocessableEntity) return "other";
	// After 5 wrong attempts the backend drops the phrase and appends "too many attempts" to the mismatch error
	if (message.includes("too many attempts") || message.includes("not generated or has expired")) return "phrase-reset";
	if (message.includes("do not match")) return "wrong-words";
	if (message.includes("invalid mnemonic")) return "invalid-mnemonic";
	return "other";
};
