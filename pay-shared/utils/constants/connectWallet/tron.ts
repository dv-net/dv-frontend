export const TRON_CONTRACTS: Record<string, string> = {
	USDT: "TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t",
	USDD: "TPYmHEhy5n8TCEfYGqW2rPxsghSfzghPDn",
	USD1: "TPFqcBAaaUMCSVRCqPaQ9QnzKhmuoLR6Rc"
};

/** On-chain token decimals; display precision in DEFAULT_CURRENCIES_INFO can be lower. */
export const TRON_TOKEN_DECIMALS: Record<string, number> = {
	USDT: 6,
	USDD: 18,
	USD1: 18
};
