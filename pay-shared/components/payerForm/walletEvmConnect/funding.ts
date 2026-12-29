type Shortfall = {
	enabled: boolean;
	chainId: number;
	token: string;
	contract: string;
	payer: string;
	recipient: string | null;
	decimals: number;
	balance: bigint;
	required: bigint;
};

const isNonzeroAddress = (address: unknown): address is string =>
	typeof address === "string" && /^0x[0-9a-fA-F]{40}$/.test(address) && !/^0x0{40}$/.test(address);

export const canFundUsdc = (input: Shortfall): boolean =>
	input.enabled &&
	input.chainId === 42161 &&
	input.token === "USDC" &&
	typeof input.contract === "string" &&
	input.contract.toLowerCase() === "0xaf88d065e77c8cc2239327c5edb3a432268e5831" &&
	input.decimals === 6 &&
	isNonzeroAddress(input.payer) &&
	isNonzeroAddress(input.recipient) &&
	input.recipient.toLowerCase() !== input.contract.toLowerCase() &&
	input.recipient.toLowerCase() !== input.payer.toLowerCase() &&
	typeof input.balance === "bigint" &&
	typeof input.required === "bigint" &&
	input.balance >= 0n &&
	input.balance < input.required;
