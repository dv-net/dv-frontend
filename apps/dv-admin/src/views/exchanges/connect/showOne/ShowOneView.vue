<script setup lang="ts">
	import Breadcrumbs from "@dv-admin/components/ui/breadcrumbs/Breadcrumbs.vue";
	import { computed, onMounted, onUnmounted, ref } from "vue";
	import BlockSection from "@dv-admin/components/ui/BlockSection/BlockSection.vue";
	import { useRoute } from "vue-router";
	import { storeToRefs } from "pinia";
	import { useExchangeSettingsStore } from "@dv-admin/stores/exchangeSettings";
	import InfoOneExchangeConnect from "@dv-admin/views/exchanges/connect/showOne/components/infoOneExchangeConnect/InfoOneExchangeConnect.vue";
	import { EXCHANGE_SETTING_LABELS, EXCHANGE_HELP_TOOLTIPS } from "@dv-admin/utils/constants/exchange";
	import { UiButton, UiIcon, UiInput, UiTooltip, UiConfirm, UiSkeleton } from "@dv.net/ui-kit";
	import type { IExchangeListKeysResponse, ExchangeSlugType } from "@dv-admin/utils/types/api/apiGo";
	import type { IExchangeNetworkSettingsExpose } from "@dv-admin/views/exchanges/connect/showOne/components/exchangeNetworkSettings/types";
	import { useWithdrawalStore } from "@dv-admin/stores/withdrawal";
	import ConnectAddresses from "@dv-admin/views/exchanges/connect/showOne/components/connectAddresses/ConnectAddresses.vue";
	import ExchangeNetworkSettings from "@dv-admin/views/exchanges/connect/showOne/components/exchangeNetworkSettings/ExchangeNetworkSettings.vue";
	import BannerInfo from "@dv-admin/components/ui/bannerInfo/BannerInfo.vue";

	const exchangeSettingsStore = useExchangeSettingsStore();
	const { exchangeList, isLoadingUpdateKeys, isLoadingDeleteKeys, isLoadingTestKeys, isShowBannerSuccess } =
		storeToRefs(exchangeSettingsStore);
	const { getExchangeList, postExchangeKeyUpdates, testExchangeConnection, deleteExchangeKeys, resetExchangeSettings } =
		exchangeSettingsStore;
	const withdrawalStore = useWithdrawalStore();
	const { isLoadingSetExchange, connectedExchanges } = storeToRefs(withdrawalStore);
	const { postSetExchange, getConnectedExchanges } = withdrawalStore;

	const route = useRoute();
	const slug = computed(() => route.params.slug as ExchangeSlugType);
	const isSavingNetworkBeforeConnect = ref(false);
	const isKeysLoading = ref(!exchangeList.value?.exchanges?.length);
	const networkSettingsRef = ref<IExchangeNetworkSettingsExpose | null>(null);

	const connectExchange = async (message: string) => {
		if (isSavingNetworkBeforeConnect.value || isLoadingUpdateKeys.value) return;
		isSavingNetworkBeforeConnect.value = true;
		let saved = true;
		try {
			if (networkSettingsRef.value) saved = await networkSettingsRef.value.save();
		} finally {
			isSavingNetworkBeforeConnect.value = false;
		}
		if (!saved) return;
		await postExchangeKeyUpdates(slug.value, message);
	};

	const exchangeKeys = computed<IExchangeListKeysResponse[]>(() => {
		if (!exchangeList.value?.exchanges || !exchangeList.value?.exchanges?.length) return [];
		const findIndex: number = exchangeList.value.exchanges.findIndex((item) => item.slug === slug.value);
		return findIndex === -1 ? [] : exchangeList.value.exchanges[findIndex].keys;
	});

	const hasSavedExchangeKeys = computed(
		() => exchangeKeys.value.length > 0 && exchangeKeys.value.every((item) => !!item.value)
	);
	const hasEnteredExchangeKeys = computed(
		() => exchangeKeys.value.length > 0 && exchangeKeys.value.every((item) => !!item.valueEnteredUser)
	);
	const isConnectCurrentExchange = computed(() =>
		connectedExchanges.value.some((item) => item.slug === slug.value)
	);
	const canTestExchange = computed(() => hasEnteredExchangeKeys.value || hasSavedExchangeKeys.value);

	const handleTestConnection = async () => {
		try {
			await testExchangeConnection(slug.value);
		} catch (error: any) {
			console.error(error);
		}
	};

	onMounted(async () => {
		try {
			await Promise.all([
				!exchangeList.value ? getExchangeList() : Promise.resolve(),
				!connectedExchanges.value || !connectedExchanges.value.length ? getConnectedExchanges() : Promise.resolve()
			]);
		} finally {
			isKeysLoading.value = false;
		}
	});

	onUnmounted(() => {
		resetExchangeSettings();
	});
</script>

<template>
	<div class="page">
		<breadcrumbs :back-route-title="$t('Select a crypto exchange to connect')" />
		<h1 class="global-title-h2 mb-8">
			{{ $t("Connecting a crypto exchange") }}
		</h1>
		<block-section class="page__inner">
			<info-one-exchange-connect :slug="slug" />
			<div class="page__connect">
				<form class="form" @submit.prevent>
					<div class="form__inputs">
						<template v-if="isKeysLoading">
							<div v-for="item in 2" :key="item" class="form__input">
								<ui-skeleton :rows="1" :row-height="20" :item-border-radius="8" />
								<ui-skeleton :rows="1" :row-height="52" :item-border-radius="8" />
							</div>
						</template>
						<div v-for="(item, index) in exchangeKeys" v-else :key="index" class="form__input">
							<div class="form__input-label">
								<span>
									{{ $t(item.name in EXCHANGE_SETTING_LABELS ? EXCHANGE_SETTING_LABELS[item.name] : item.name) }}
								</span>
								<ui-tooltip
									class="flex flex-y-start"
									mode="dark"
									position="top-start"
									is-gold-title
									:title="$t(item.name in EXCHANGE_HELP_TOOLTIPS ? EXCHANGE_HELP_TOOLTIPS[item.name].title : item.name)"
									:text="$t(item.name in EXCHANGE_HELP_TOOLTIPS ? EXCHANGE_HELP_TOOLTIPS[item.name].text : item.name)"
								>
									<ui-icon type="400" name="help" />
								</ui-tooltip>
							</div>
							<ui-input
								v-model="item.valueEnteredUser"
								size="lg"
								:placeholder="item.value || ''"
								filled
								showPassword
								is-empty-value-null
							/>
						</div>
					</div>
					<div class="form__actions">
						<ui-confirm
							:method="() => deleteExchangeKeys(slug)"
							@click.stop
							:title="`${$t('Delete crypto exchange')}?`"
						>
							<ui-button
								type="secondary"
								size="xl"
								left-icon-name="delete"
								left-icon-size="lg"
								:loading="isLoadingDeleteKeys"
								:disabled="!hasSavedExchangeKeys || isKeysLoading"
							>
								{{ $t("Delete keys") }}
							</ui-button>
						</ui-confirm>
						<ui-button
							type="secondary"
							size="xl"
							:left-icon-name="exchangeList?.current_exchange === slug ? 'block' : 'done'"
							left-icon-size="lg"
							:loading="isLoadingSetExchange"
							@click="postSetExchange(slug)"
							:disabled="connectedExchanges.every((item) => item.slug !== slug)"
						>
							{{ $t(exchangeList?.current_exchange === slug ? "Turn off" : "Turn on") }}
						</ui-button>
						<ui-button
							type="secondary"
							size="xl"
							left-icon-name="done"
							left-icon-size="lg"
							:loading="isLoadingTestKeys"
							:disabled="!canTestExchange || isLoadingUpdateKeys || isSavingNetworkBeforeConnect"
							@click="handleTestConnection"
						>
							{{ $t("Test connection") }}
						</ui-button>
						<ui-button
							mode="neutral"
							size="xl"
							left-icon-name="add-circle"
							left-icon-size="lg"
							:loading="isLoadingUpdateKeys || isSavingNetworkBeforeConnect"
							@click="
								connectExchange($t(isConnectCurrentExchange ? 'Crypto exchange edited' : 'Crypto exchange connected'))
							"
							:disabled="!hasEnteredExchangeKeys || isLoadingTestKeys"
						>
							{{ $t(isConnectCurrentExchange ? "Edit crypto exchange" : "Connect a crypto exchange") }}
						</ui-button>
					</div>
				</form>
				<exchange-network-settings
					ref="networkSettingsRef"
					:key="slug"
					:slug="slug"
					:disabled="!hasSavedExchangeKeys"
				/>
			</div>
		</block-section>
		<banner-info
			:is-show="isShowBannerSuccess"
			:text="$t('Success! Crypto exchange “{exchange}” verified, connection established', { exchange: slug })"
		/>
		<connect-addresses />
	</div>
</template>

<style scoped lang="scss">
	.page {
		display: flex;
		flex-direction: column;
		gap: 24px;
		&__inner {
			display: flex;
			flex-direction: column;
			gap: 40px;
			.page__connect {
				display: flex;
				flex-direction: column;
				gap: 20px;
			}
			.form {
				display: flex;
				flex-direction: column;
				gap: 20px;
				&__inputs {
					display: flex;
					flex-direction: column;
					gap: 24px;
				}
				&__input {
					display: grid;
					grid-template-columns: 200px 1fr;
					align-items: center;
					gap: 55px;
					&-label {
						display: flex;
						gap: 4px;
						color: $secondary;
						font-size: 14px;
						font-weight: 500;
						line-height: 20px;
					}
				}
				&__actions {
					display: flex;
					align-items: center;
					justify-content: flex-end;
					flex-wrap: wrap;
					gap: 12px;
				}
			}
		}
	}
</style>
