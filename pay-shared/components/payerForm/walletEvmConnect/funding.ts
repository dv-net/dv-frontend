type Shortfall = {
	enabled: boolean;
	chainId: number;
	token: string;
	contract: string;
	decimals: number;
	balance: bigint;
	required: bigint;
};

export const canFundUsdc = (input: Shortfall): boolean =>
	input.enabled &&
	input.chainId === 42161 &&
	input.token === "USDC" &&
	input.contract.toLowerCase() === "0xaf88d065e77c8cc2239327c5edb3a432268e5831" &&
	input.decimals === 6 &&
	typeof input.balance === "bigint" &&
	typeof input.required === "bigint" &&
	input.balance >= 0n &&
	input.balance < input.required;
