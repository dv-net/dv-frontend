import test from "node:test";
import assert from "node:assert/strict";
import { getUsdcFunding } from "./funding.ts";

const shortfall = {
	chainId: 42161,
	token: "USDC",
	contract: "0xaf88d065e77c8cC2239327C5EDb3A432268e5831",
	payer: "0x" + "a".repeat(40),
	recipient: "0x" + "b".repeat(40),
	decimals: 6,
	balance: 999999n,
	required: 1000000n
};

for (const [chainId, network, gas, contract] of [
	[1, "Ethereum", "ETH", "0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48"],
	[137, "Polygon", "POL", "0x3c499c542cEF5E3811e1192ce70d8cC03d5c3359"],
	[42161, "Arbitrum", "ETH", shortfall.contract]
]) {
	test(`${network} links stay on the invoice network for partial and full shortfalls`, () => {
		const destination = network.toLowerCase();
		for (const balance of [0n, shortfall.required - 1n]) {
			const links = getUsdcFunding({ ...shortfall, chainId, contract, balance });
			assert.deepEqual(links, {
				network,
				gas,
				swap: `https://www.bitpont.com/swap/${destination}/${gas.toLowerCase()}/usdc/#swap-workspace`,
				bridges: [
					{ source: "Base", gas: "ETH", url: `https://www.bitpont.com/bridge/base/usdc/${destination}/usdc/#bridgeTicket` },
					{ source: "Solana", gas: "SOL", url: `https://www.bitpont.com/bridge/solana/usdc/${destination}/usdc/#bridgeTicket` },
					{ source: "Avalanche", gas: "AVAX", url: `https://www.bitpont.com/bridge/avalanche/usdc/${destination}/usdc/#bridgeTicket` },
					{ source: "Optimism", gas: "ETH", url: `https://www.bitpont.com/bridge/optimism/usdc/${destination}/usdc/#bridgeTicket` },
					{ source: "BNB Smart Chain (Binance-Peg USDC)", gas: "BNB", url: `https://www.bitpont.com/bridge/evm-56/usdc/${destination}/usdc/#bridgeTicket` }
				]
			});
		}
	});

	test(`${network} rejects the right token on the wrong chain and a payment to the contract`, () => {
		assert.equal(getUsdcFunding({ ...shortfall, chainId: chainId === 1 ? 137 : 1, contract }), undefined);
		assert.equal(getUsdcFunding({ ...shortfall, chainId, contract, recipient: contract.toLowerCase() }), undefined);
	});
}

for (const [label, change] of Object.entries({
	"unsupported chain": { chainId: 56 },
	"string chain ID": { chainId: "42161" },
	"missing contract": { contract: null },
	"Polygon USDC.e": { chainId: 137, contract: "0x2791Bca1f2de4661ED88A30C99A7a9449Aa84174" },
	"wrong ticker": { token: "DAI" },
	"bridged USDC.e": { contract: "0xFF970A61A04b1cA14834A43f5dE4533eBDDB5CC8" },
	"wrong precision": { decimals: 18 },
	"missing payer": { payer: undefined },
	"malformed payer": { payer: "0x1234" },
	"zero payer": { payer: "0x" + "0".repeat(40) },
	"missing recipient": { recipient: null },
	"malformed recipient": { recipient: "0x1234" },
	"zero recipient": { recipient: "0x" + "0".repeat(40) },
	"token contract as recipient": { recipient: shortfall.contract.toLowerCase() },
	"payer as recipient": { recipient: "0x" + "A".repeat(40) },
	"failed read": { balance: undefined },
	"missing balance": { balance: null },
	"malformed balance": { balance: "0" },
	"negative balance": { balance: -1n },
	"no payment": { required: 0n },
	"exact amount": { balance: shortfall.required },
	"enough USDC": { balance: 2000000n }
})) {
	test(label, () => assert.equal(getUsdcFunding({ ...shortfall, ...change }), undefined));
}

test("funding links reveal neither invoice addresses nor amounts and never imply execution", () => {
	const links = getUsdcFunding(shortfall);
	assert.equal(links.swap, "https://www.bitpont.com/swap/arbitrum/eth/usdc/#swap-workspace");
	assert.equal(new Set(links.bridges.map(({ url }) => url)).size, 5);
	for (const url of [links.swap, ...links.bridges.map((bridge) => bridge.url)]) {
		const parsed = new URL(url);
		assert.equal(parsed.origin, "https://www.bitpont.com");
		assert.equal(parsed.search, "");
		assert.equal(parsed.hash, url === links.swap ? "#swap-workspace" : "#bridgeTicket");
		assert.equal(url.includes(shortfall.payer), false);
		assert.equal(url.includes(shortfall.recipient), false);
		assert.equal(url.includes(String(shortfall.required)), false);
	}
});
