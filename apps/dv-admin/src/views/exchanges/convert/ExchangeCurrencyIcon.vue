<script setup lang="ts">
	import { computed, ref } from "vue";
	import CurrencyIcon from "@pay-shared/components/ui/currencyIcon/CurrencyIcon.vue";
	import { getCurrencyIconUrl } from "@pay-shared/components/ui/currencyIcon/currencyIconLoaders";
	import type { CurrencyType } from "@shared/utils/types/blockchain";

	const { symbol } = defineProps<{ symbol: string }>();
	const ticker = computed(() => symbol.trim().toUpperCase() as CurrencyType);
	const failedTicker = ref<string>();
	const hasLogo = computed(
		() => failedTicker.value !== ticker.value && getCurrencyIconUrl(ticker.value) !== getCurrencyIconUrl()
	);
	const initial = computed(() => Array.from(ticker.value)[0] ?? "·");
</script>

<template>
	<span class="exchange-coin" aria-hidden="true">
		<currency-icon
			v-if="hasLogo"
			:key="ticker"
			:type="ticker"
			width="22px"
			height="22px"
			@error="failedTicker = ticker"
		/>
		<span v-else class="graphite">
			<span class="graphite__initial">{{ initial }}</span>
		</span>
	</span>
</template>

<style scoped lang="scss">
	.exchange-coin {
		display: block;
		flex: none;
		width: 22px;
		height: 22px;
	}

	.graphite {
		position: relative;
		display: grid;
		place-items: center;
		height: 100%;
		border-radius: 50%;
		background: linear-gradient(141deg, #697689, #2b3345 54%, #131929);

		&::before {
			content: "";
			position: absolute;
			inset: 1.4px;
			border-radius: inherit;
			box-shadow: inset 0 0 0 0.6px rgba(218, 227, 240, 0.72);
		}

		&__initial {
			font-size: 11.25px;
			line-height: 1;
			font-weight: 700;
			color: $white;
			@supports (background-clip: text) {
				background: linear-gradient(147deg, $white, #b6c4d7 49%, $white 55%, #b6c4d7);
				background-clip: text;
				color: transparent;
			}
		}
	}
</style>
