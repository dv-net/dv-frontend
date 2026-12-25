import type { BlockchainType } from "@shared/utils/types/blockchain";

export const blockchainCurrencyId: Record<string, BlockchainType> = {
	bitcoincash: "BCH.Bitcoincash",
	bsc: "BNB.BNBSmartChain",
	bnbsmartchain: "BNB.BNBSmartChain",
	ethereum: "ETH.Ethereum",
	polygon: "POL.Polygon",
	bitcoin: "BTC.Bitcoin",
	litecoin: "LTC.Litecoin",
	tron: "TRX.Tron",
	dogecoin: "DOGE.Dogecoin",
	arbitrum: "ARB.Arbitrum",
	ton: "GRAM.Ton"
};

export const DEFAULT_CURRENCY_CONFIRMATION: number = 20;
export const DEFAULT_CURRENCY_DEPOSIT_TIME: number = 3;
export const DEFAULT_CURRENCY_PRECISION: number = 6;

export const DEFAULT_CURRENCIES_INFO: Record<
	BlockchainType,
	{ precision: number; depositTime: number; confirmations: number }
> = {
	"ARB.Arbitrum": { precision: 8, depositTime: 3, confirmations: 20 },
	"CAKE.Arbitrum": { precision: 8, depositTime: 3, confirmations: 20 },
	"DAI.Arbitrum": { precision: 8, depositTime: 3, confirmations: 20 },
	"ETH.Arbitrum": { precision: 8, depositTime: 3, confirmations: 20 },
	"PYUSD.Arbitrum": { precision: 6, depositTime: 3, confirmations: 20 },
	"USDC.Arbitrum": { precision: 6, depositTime: 3, confirmations: 20 },
	"USDT.Arbitrum": { precision: 6, depositTime: 3, confirmations: 20 },
	"BTC.Bitcoin": { precision: 8, depositTime: 30, confirmations: 1 },
	"BCH.Bitcoincash": { precision: 8, depositTime: 10, confirmations: 1 },
	"BNB.BNBSmartChain": { precision: 8, depositTime: 3, confirmations: 20 },
	"CAKE.BNBSmartChain": { precision: 8, depositTime: 3, confirmations: 20 },
	"DAI.BNBSmartChain": { precision: 8, depositTime: 3, confirmations: 20 },
	"SHIB.BNBSmartChain": { precision: 8, depositTime: 3, confirmations: 20 },
	"USD1.BNBSmartChain": { precision: 8, depositTime: 3, confirmations: 20 },
	"USDC.BNBSmartChain": { precision: 8, depositTime: 3, confirmations: 20 },
	"USDD.BNBSmartChain": { precision: 8, depositTime: 3, confirmations: 20 },
	"USDE.BNBSmartChain": { precision: 8, depositTime: 3, confirmations: 20 },
	"USDT.BNBSmartChain": { precision: 8, depositTime: 3, confirmations: 20 },
	"WLFI.BNBSmartChain": { precision: 8, depositTime: 3, confirmations: 20 },
	"DOGE.Dogecoin": { precision: 8, depositTime: 2, confirmations: 1 },
	"ARB.Ethereum": { precision: 8, depositTime: 3, confirmations: 12 },
	"CAKE.Ethereum": { precision: 8, depositTime: 3, confirmations: 12 },
	"DAI.Ethereum": { precision: 8, depositTime: 3, confirmations: 12 },
	"ENA.Ethereum": { precision: 8, depositTime: 3, confirmations: 12 },
	"ETH.Ethereum": { precision: 8, depositTime: 4, confirmations: 12 },
	"PEPE.Ethereum": { precision: 8, depositTime: 3, confirmations: 12 },
	"PYUSD.Ethereum": { precision: 6, depositTime: 3, confirmations: 12 },
	"SAND.Ethereum": { precision: 8, depositTime: 3, confirmations: 12 },
	"SHIB.Ethereum": { precision: 8, depositTime: 3, confirmations: 12 },
	"USD1.Ethereum": { precision: 8, depositTime: 3, confirmations: 12 },
	"USDC.Ethereum": { precision: 6, depositTime: 3, confirmations: 12 },
	"USDD.Ethereum": { precision: 8, depositTime: 3, confirmations: 12 },
	"USDE.Ethereum": { precision: 8, depositTime: 3, confirmations: 12 },
	"USDT.Ethereum": { precision: 6, depositTime: 3, confirmations: 12 },
	"WLD.Ethereum": { precision: 8, depositTime: 3, confirmations: 12 },
	"WLFI.Ethereum": { precision: 8, depositTime: 3, confirmations: 12 },
	"XAUT.Ethereum": { precision: 6, depositTime: 3, confirmations: 12 },
	"LTC.Litecoin": { precision: 8, depositTime: 3, confirmations: 1 },
	"DAI.Polygon": { precision: 8, depositTime: 3, confirmations: 12 },
	"POL.Polygon": { precision: 8, depositTime: 3, confirmations: 12 },
	"SAND.Polygon": { precision: 8, depositTime: 3, confirmations: 12 },
	"USDC.Polygon": { precision: 6, depositTime: 3, confirmations: 12 },
	"USDT.Polygon": { precision: 6, depositTime: 3, confirmations: 12 },
	"TRX.Tron": { precision: 6, depositTime: 2, confirmations: 19 },
	"USD1.Tron": { precision: 8, depositTime: 2, confirmations: 19 },
	"USDD.Tron": { precision: 8, depositTime: 2, confirmations: 19 },
	"USDT.Tron": { precision: 6, depositTime: 2, confirmations: 19 },
	"GRAM.Ton": { precision: 8, depositTime: 1, confirmations: 1 },
	"USDT.Ton": { precision: 6, depositTime: 1, confirmations: 1 }
};

const CHAIN_API_EXPLORER_URL = "https://chainapi.org";

const chainApiUrl = (chain: string, kind: "addresses" | "transactions") => `${CHAIN_API_EXPLORER_URL}/${chain}/${kind}/`;

export const blockchainPatterns: any = {
	Bitcoin: {
		addressUrl:
			import.meta.env.VITE_EXPLORER_BITCOIN_ADDRESS || chainApiUrl("bitcoin", "addresses") || "https://mempool.space/address/",
		transactionUrl:
			import.meta.env.VITE_EXPLORER_BITCOIN_TRANSACTION || chainApiUrl("bitcoin", "transactions") || "https://mempool.space/tx/"
	},
	Bitcoincash: {
		addressUrl:
			import.meta.env.VITE_EXPLORER_BITCOINCASH_ADDRESS ||
			chainApiUrl("bitcoincash", "addresses") ||
			"https://blockchair.com/bitcoin-cash/address/",
		transactionUrl:
			import.meta.env.VITE_EXPLORER_BITCOINCASH_TRANSACTION ||
			chainApiUrl("bitcoincash", "transactions") ||
			"https://blockchair.com/bitcoin-cash/transaction/"
	},
	Tron: {
		addressUrl:
			import.meta.env.VITE_EXPLORER_TRON_ADDRESS || chainApiUrl("tron", "addresses") || "https://tronscan.org/#/address/",
		transactionUrl:
			import.meta.env.VITE_EXPLORER_TRON_TRANSACTION ||
			chainApiUrl("tron", "transactions") ||
			"https://tronscan.org/#/transaction/"
	},
	Ethereum: {
		addressUrl:
			import.meta.env.VITE_EXPLORER_ETHEREUM_ADDRESS ||
			chainApiUrl("ethereum", "addresses") ||
			"https://etherscan.io/address/",
		transactionUrl:
			import.meta.env.VITE_EXPLORER_ETHEREUM_TRANSACTION || chainApiUrl("ethereum", "transactions") || "https://etherscan.io/tx/"
	},
	Litecoin: {
		addressUrl:
			import.meta.env.VITE_EXPLORER_LITECOIN_ADDRESS ||
			chainApiUrl("litecoin", "addresses") ||
			"https://litecoinspace.org/address/",
		transactionUrl:
			import.meta.env.VITE_EXPLORER_LITECOIN_TRANSACTION ||
			chainApiUrl("litecoin", "transactions") ||
			"https://litecoinspace.org/tx/"
	},
	BNBSmartChain: {
		addressUrl:
			import.meta.env.VITE_EXPLORER_BNBSMARTCHAIN_ADDRESS || chainApiUrl("bsc", "addresses") || "https://bscscan.com/address/",
		transactionUrl:
			import.meta.env.VITE_EXPLORER_BNBSMARTCHAIN_TRANSACTION || chainApiUrl("bsc", "transactions") || "https://bscscan.com/tx/"
	},
	Polygon: {
		addressUrl:
			import.meta.env.VITE_EXPLORER_POLYGON_ADDRESS ||
			chainApiUrl("polygon", "addresses") ||
			"https://polygonscan.com/address/",
		transactionUrl:
			import.meta.env.VITE_EXPLORER_POLYGON_TRANSACTION || chainApiUrl("polygon", "transactions") || "https://polygonscan.com/tx/"
	},
	Dogecoin: {
		addressUrl:
			import.meta.env.VITE_EXPLORER_DOGECOIN_ADDRESS ||
			chainApiUrl("dogecoin", "addresses") ||
			"https://blockchair.com/dogecoin/address/",
		transactionUrl:
			import.meta.env.VITE_EXPLORER_DOGECOIN_TRANSACTION ||
			chainApiUrl("dogecoin", "transactions") ||
			"https://blockchair.com/dogecoin/transaction/"
	},
	Arbitrum: {
		addressUrl:
			import.meta.env.VITE_EXPLORER_ARBITRUM_ADDRESS ||
			chainApiUrl("arbitrum", "addresses") ||
			"https://arbiscan.io/address/",
		transactionUrl:
			import.meta.env.VITE_EXPLORER_ARBITRUM_TRANSACTION || chainApiUrl("arbitrum", "transactions") || "https://arbiscan.io/tx/"
	},
	Ton: {
		addressUrl:
			import.meta.env.VITE_EXPLORER_TON_ADDRESS || chainApiUrl("ton", "addresses") || "https://tonviewer.com/",
		transactionUrl:
			import.meta.env.VITE_EXPLORER_TON_TRANSACTION ||
			chainApiUrl("ton", "transactions") ||
			"https://tonviewer.com/transaction/"
	}
};
