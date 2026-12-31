type Shortfall = {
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

// Match the merchant's native USDC contracts. Bridged variants are different assets.
const markets = [
	{ chainId: 1, name: "Ethereum", gas: "ETH", contract: "0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48" },
	{ chainId: 137, name: "Polygon", gas: "POL", contract: "0x3c499c542cef5e3811e1192ce70d8cc03d5c3359" },
	{ chainId: 42161, name: "Arbitrum", gas: "ETH", contract: "0xaf88d065e77c8cc2239327c5edb3a432268e5831" }
] as const;

export const getUsdcFunding = (input: Shortfall) => {
	const market = markets.find(({ chainId }) => chainId === input.chainId);
	if (
		!market ||
		input.token !== "USDC" ||
		typeof input.contract !== "string" ||
		input.contract.toLowerCase() !== market.contract ||
		input.decimals !== 6 ||
		!isNonzeroAddress(input.payer) ||
		!isNonzeroAddress(input.recipient) ||
		input.recipient.toLowerCase() === market.contract ||
		input.recipient.toLowerCase() === input.payer.toLowerCase() ||
		typeof input.balance !== "bigint" ||
		typeof input.required !== "bigint" ||
		input.balance < 0n ||
		input.balance >= input.required
	)
		return;

	// Use only fixed market identifiers. No payment or wallet data goes into the links.
	const network = market.name.toLowerCase();
	// All destinations receive native USDC. BNB Smart Chain uses Binance-Peg USDC as input.
	// Same-chain markets are review links, not executable quotes. The payer must obtain a fresh quote.
	return {
		network: market.name,
		gas: market.gas,
		swap: `https://www.bitpont.com/swap/${network}/${market.gas.toLowerCase()}/usdc/#swap-workspace`,
		bridges: [
			{ source: "Base", gas: "ETH" },
			{ source: "Solana", gas: "SOL" },
			{ source: "Avalanche", gas: "AVAX" },
			{ source: "Optimism", gas: "ETH" },
			{ source: "BNB Smart Chain (Binance-Peg USDC)", gas: "BNB", slug: "evm-56" }
		].map(({ source, gas, slug }) => ({
			source,
			gas,
			url: `https://www.bitpont.com/bridge/${slug ?? source.toLowerCase()}/usdc/${network}/usdc/#bridgeTicket`
		}))
	};
};
