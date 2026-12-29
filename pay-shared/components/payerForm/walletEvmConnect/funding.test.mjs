import test from "node:test";
import assert from "node:assert/strict";
import { canFundUsdc } from "./funding.ts";

const shortfall = {
	enabled: true,
	chainId: 42161,
	token: "USDC",
	contract: "0xaf88d065e77c8cC2239327C5EDb3A432268e5831",
	payer: "0x" + "a".repeat(40),
	recipient: "0x" + "b".repeat(40),
	decimals: 6,
	balance: 999999n,
	required: 1000000n
};

test("a confirmed USDC shortfall can be one unit or the entire payment", () => {
	assert.equal(canFundUsdc(shortfall), true);
	assert.equal(canFundUsdc({ ...shortfall, balance: 0n }), true);
});

for (const [label, change] of Object.entries({
	"disabled by merchant": { enabled: false },
	"different chain": { chainId: 1 },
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
	test(label, () => assert.equal(canFundUsdc({ ...shortfall, ...change }), false));
}
