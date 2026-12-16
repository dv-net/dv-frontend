<script setup lang="ts">
	import StepTwoShared from "@pay-shared/components/payerForm/steps/stepTwo/StepTwo.vue";
	import { usePayerFormStore } from "@pay/stores/payerForm";
	import { storeToRefs } from "pinia";
	import { getCurrentBlockchain } from "@shared/utils/helpers/general.ts";
	import { useRouter, useRoute } from "vue-router";
	import { computed } from "vue";
	import { PAYER_STEP } from "@pay-shared/utils/constants/payerForm";

	const payerFormStore = usePayerFormStore();
	const {
		filteredBlockchains,
		isLoading,
		currentStep,
		currentCurrency,
		currentChain,
		currentCurrencyChainId,
		addresses
	} = storeToRefs(payerFormStore);
	const { getAmountRate } = payerFormStore;

	const router = useRouter();
	const route = useRoute();

	const selectedCurrencyId = computed(
		() => filteredBlockchains.value.find((item) => item.currency.id === currentCurrencyChainId.value)?.currency.id
	);
	const amountRate = computed(() => getAmountRate(currentCurrencyChainId.value ?? currentCurrency.value));

	const setBlockchain = async (currencyId: string) => {
		if (!currencyId) return;
		const chain = getCurrentBlockchain(currencyId);
		currentChain.value = chain;
		const query = { ...route.query, chain, step: PAYER_STEP.sendPayment };
		await router.push({ query });
		currentStep.value = PAYER_STEP.sendPayment;
	};

	const changeCurrency = () => {
		currentStep.value = PAYER_STEP.selectCurrency;
	};
</script>

<template>
	<step-two-shared
		:filtered-blockchains="filteredBlockchains"
		:is-loading="isLoading"
		:current-currency="currentCurrency"
		:current-chain="currentChain"
		:addresses="addresses"
		:currency-id="selectedCurrencyId"
		:amount-rate="amountRate"
		@select-blockchain="setBlockchain"
		@change-currency="changeCurrency"
	/>
</template>
