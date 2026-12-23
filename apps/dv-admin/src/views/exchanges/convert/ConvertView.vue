<script setup lang="ts">
	import BlockSection from "@dv-admin/components/ui/BlockSection/BlockSection.vue";
	import { UiButton, UiIcon, UiRadio, UiRadioGroup, UiSelect, UiSkeleton } from "@dv.net/ui-kit";
	import { computed, onMounted, ref } from "vue";
	import GlobalInput from "@dv-admin/components/ui/globalInput/GlobalInput.vue";
	import type { IUiSelectOptions } from "@dv-admin/utils/types/general";
	import { UiInput } from "@dv.net/ui-kit/dist";
	import { storeToRefs } from "pinia";
	import { useAutoExchangeStore } from "@dv-admin/stores/withdrawal/autoExchange";
	import { RecycleScroller } from "vue-virtual-scroller";
	import { useRoute, useRouter } from "vue-router";
	import { hasExchangeCycle } from "@dv-admin/utils/helpers/autoExchange";
	import type { IExchangePairsResponse } from "@dv-admin/utils/types/api/apiGo";
	import BannerAttention from "@dv-admin/components/ui/bannerAttention/BannerAttention.vue";
	import NotFoundMessage from "@dv-admin/components/ui/notFoundMessage/NotFoundMessage.vue";
	import Breadcrumbs from "@dv-admin/components/ui/breadcrumbs/Breadcrumbs.vue";
	import { ONLY_LETTERS_AND_NUMBERS_REGEX, WITHOUT_SLASH_REGEX } from "@shared/utils/constants/regex";
	import BlockBalancesExchange from "@dv-admin/views/exchanges/components/blockBalancesExchange/BlockBalancesExchange.vue";
	import ExchangeCurrencyIcon from "./ExchangeCurrencyIcon.vue";
	import { animatePair, cycleThroughPair } from "./pairMotion";

	const { exchangePairs, exchangeUserPairs, isLoading, isLoadingPutExchangePairs } =
		storeToRefs(useAutoExchangeStore());
	const { putExchangePairs, getAllExchangePairs } = useAutoExchangeStore();
	const route = useRoute();
	const router = useRouter();

	const slug = route.params.slug as string;
	const isShowWarning = ref<boolean>(false);
	const currentBlockCurrency = ref<string>("usdt");
	const currentBlock = ref<string>("2");
	const searchPairs = ref<string>("");
	const options: IUiSelectOptions[] = [{ value: "usdt", label: "USDT" }];
	const pairsContainer = ref<HTMLElement | null>(null);
	const selectedPairs = computed(() => new Set(exchangeUserPairs.value));
	const pendingCycles = ref<string[][]>([]);
	const highlightedCycle = computed(() => pendingCycles.value.at(-1) ?? []);
	const closingPair = computed(() => highlightedCycle.value.at(-1));

	const handleAddPairs = (displayName: string) => {
		if (selectedPairs.value.has(displayName)) return;
		exchangeUserPairs.value.push(displayName);
		isShowWarning.value = hasExchangeCycle(exchangeUserPairs.value);
		const cycle = isShowWarning.value ? cycleThroughPair(exchangeUserPairs.value, displayName) : [];
		if (cycle.length) pendingCycles.value.push(cycle);
		void animatePair(pairsContainer.value, displayName, true, cycle);
	};

	const handleDeletePair = (displayName: string) => {
		exchangeUserPairs.value = exchangeUserPairs.value.filter((item) => item !== displayName);
		isShowWarning.value = hasExchangeCycle(exchangeUserPairs.value);
		// Undoing one conflict may reveal an earlier one.
		pendingCycles.value = pendingCycles.value
			.filter((cycle) => cycle.at(-1) !== displayName)
			.map((cycle) =>
				cycle.includes(displayName) ? cycleThroughPair(exchangeUserPairs.value, cycle[cycle.length - 1]) : cycle
			)
			.filter((cycle) => cycle.length);
		void animatePair(pairsContainer.value, displayName, false);
	};

	const filteredExchangePairs = computed<IExchangePairsResponse[]>(() => {
		const regex = new RegExp(searchPairs.value.replace(ONLY_LETTERS_AND_NUMBERS_REGEX, ""), "i");

		return searchPairs.value
			? exchangePairs.value.filter((item) => item.display_name.replace(WITHOUT_SLASH_REGEX, "").match(regex))
			: exchangePairs.value;
	});

	const getOnlyPair = (pairs: string): { base: string; quote: string } => {
		const [base, quote] = pairs.split("/");
		return { base, quote };
	};

	onMounted(async () => {
		await getAllExchangePairs(slug);
	});
</script>

<template>
	<div class="page">
		<breadcrumbs :back-route-title="$t('Crypto exchanges')" back-name-route="exchanges" />

		<div class="flex flex-y-center flex-x-between mb-8">
			<h1 class="global-title-h2">{{ $t("Auto-exchange") }}</h1>
			<ui-button
				type="secondary"
				right-icon-name="arrow-forward 1"
				right-icon-size="lg"
				@click="router.push({ name: 'exchanges-convert-history', params: { slug } })"
			>
				{{ $t("View exchanges") }}
			</ui-button>
		</div>

		<block-balances-exchange :slug="slug" />

		<ui-radio-group class="page__blocks" v-model="currentBlock">
			<block-section class="section w-full" :class="{ 'section--inactive': currentBlock !== '1' }">
				<div class="section__top">
					<ui-radio value="1" />
					<h2 class="global-title-h3">{{ $t("Automatically convert all income into one selected currency") }}</h2>
				</div>
				<p class="section__text">
					{{
						$t(
							'All incoming cryptocurrency will be automatically converted into the currency you choose. In addition, on the "Auto Withdrawal" tab, you can set up automatic sending of funds from the crypto exchange to your cold wallet'
						)
					}}.
				</p>
				<block-section mode="grey-border">
					<global-input title="Select which currency to convert all receipts into">
						<ui-select v-model="currentBlockCurrency" :options="options" size="lg" />
					</global-input>
				</block-section>
			</block-section>

			<block-section class="section w-full" :class="{ 'section--inactive': currentBlock !== '2' }">
				<div class="section__top">
					<ui-radio value="2" />
					<h2 class="global-title-h3">{{ $t("Select the pairs you want to convert") }}</h2>
				</div>
				<p class="section__text">
					{{
						$t(
							"The exchange will be carried out only for the selected currency pairs and in the specified direction. If a pair is not selected, the currency will remain on the exchange unchanged"
						)
					}}.
				</p>
				<div ref="pairsContainer" class="section__blocks">
					<block-section class="select-pairs" mode="grey-border" padding="lg">
						<h3 class="select-pairs__title">{{ $t("Select the currency pairs you want to convert") }}</h3>
						<div class="select-pairs__inner">
							<ui-input v-model="searchPairs" :placeholder="$t('Search')">
								<template #prepend>
									<ui-icon type="400" size="sm" name="search" />
								</template>
							</ui-input>

							<ui-skeleton v-if="isLoading" :rows="5" :row-height="34" :item-border-radius="8" :rows-gap="8" />

							<div v-else>
								<recycle-scroller
									v-if="filteredExchangePairs.length"
									class="select-pairs__list"
									:items="filteredExchangePairs"
									:item-size="42"
									key-field="display_name"
									v-slot="{ item }"
								>
									<button
										type="button"
										class="select-pairs__item"
										:data-available="item.display_name"
										:aria-pressed="selectedPairs.has(item.display_name)"
										:disabled="selectedPairs.has(item.display_name) || currentBlock !== '2'"
										:aria-label="$t('Convert all {base} to {quote}', getOnlyPair(item.display_name))"
										@click="handleAddPairs(item.display_name)"
									>
										<exchange-currency-icon data-pair-icon :symbol="getOnlyPair(item.display_name).base" />
										{{ getOnlyPair(item.display_name).base }}
										<span class="select-pairs__direction" aria-hidden="true">→</span>
										{{ getOnlyPair(item.display_name).quote }}
										<span class="select-pairs__item-button" aria-hidden="true" />
									</button>
								</recycle-scroller>
								<not-found-message v-else size="sm" />
							</div>
						</div>
					</block-section>
					<block-section class="auto-pairs" mode="grey-border" padding="lg">
						<div class="auto-pairs__header">
							<h3 class="auto-pairs__title">{{ $t("Auto-exchange pairs") }}</h3>
							<button
								v-if="closingPair"
								type="button"
								class="auto-pairs__undo"
								:disabled="currentBlock !== '2'"
								@click="handleDeletePair(closingPair)"
							>
								{{ $t("Cancel.verb") }} {{ closingPair }}
							</button>
						</div>
						<transition-group name="pair" tag="ul" class="auto-pairs__list">
							<li
								v-for="item in exchangeUserPairs"
								:key="item"
								:data-selected="item"
								class="auto-pairs__item"
								:class="{ 'auto-pairs__item--cycle': highlightedCycle.includes(item) }"
							>
								<b>{{ getOnlyPair(item).base }}</b>
								<span class="auto-pairs__arrow" aria-hidden="true" />
								<b>{{ getOnlyPair(item).quote }}</b>
								<button
									type="button"
									class="auto-pairs__item-close"
									:disabled="currentBlock !== '2'"
									:aria-label="$t('Delete') + ' ' + item"
									@click="handleDeletePair(item)"
								>
									<ui-icon type="400" name="close" size="sm" color="currentColor" />
								</button>
							</li>
						</transition-group>
					</block-section>
				</div>
			</block-section>
		</ui-radio-group>

		<banner-attention
			:text="$t('Attention! An exchange cycle was detected in the selected pairs. Remove duplicate or circular links')"
			:is-show-banner="isShowWarning"
		/>

		<ui-button
			mode="neutral"
			size="xl"
			left-icon-name="check-circle"
			left-icon-type="400"
			:loading="isLoadingPutExchangePairs"
			:disabled="isShowWarning"
			@click="putExchangePairs(slug)"
		>
			{{ $t("Save") }}
		</ui-button>
	</div>
</template>

<style scoped lang="scss">
	.page {
		display: flex;
		flex-direction: column;
		gap: 24px;

		&__actions {
			display: flex;
			align-items: center;
			gap: 8px;
		}

		&__blocks {
			display: flex;
			flex-direction: column;
			gap: 24px;
		}
	}

	.section {
		display: flex;
		flex-direction: column;

		&--inactive {
			opacity: 0.6;
			pointer-events: none;
		}

		&__top {
			display: flex;
			align-items: center;
			gap: 16px;
		}

		&__text {
			color: $secondary;
			font-size: 14px;
			font-weight: 500;
			line-height: 20px;
			margin: 12px 0 20px;
		}

		&__blocks {
			position: relative;
			isolation: isolate;
			display: grid;
			grid-template-columns: repeat(2, minmax(0, 1fr));
			gap: 16px;
			@media (max-width: 720px) {
				grid-template-columns: 1fr;
			}
		}

		.select-pairs,
		.auto-pairs {
			min-width: 0;
			&__title {
				color: #202229;
				font-size: 16px;
				font-weight: 500;
				line-height: 20px;
			}
			button:focus-visible {
				outline-offset: -2px;
			}
		}

		.select-pairs {
			&__inner {
				display: flex;
				flex-direction: column;
				gap: 12px;
				margin-top: 16px;
			}

			&__list {
				height: 210px;
				overflow-y: auto;
			}

			&__direction {
				font-size: 19px;
				color: $secondary;
			}

			&__item {
				display: flex;
				align-items: center;
				gap: 8px;
				width: 100%;
				height: 42px;
				padding-right: 8px;
				border-radius: 6px;
				color: $black;
				font-size: 14px;
				font-weight: 400;
				white-space: nowrap;

				&:enabled:hover {
					color: $blue;
					.select-pairs__item-button {
						background: $blue-light;
					}
				}
				&-button {
					position: relative;
					flex: none;
					margin-left: auto;
					width: 26px;
					height: 26px;
					border-radius: 6px;
					background: #ecf0f5;
					transition:
						background-color 0.2s,
						transform 0.26s;

					&::before,
					&::after {
						content: "";
						position: absolute;
						left: 6.5px;
						top: 12.2px;
						width: 13px;
						height: 1.6px;
						border-radius: 2px;
						background: currentColor;
						transition:
							width 0.18s,
							translate 0.18s;
					}
					&::after {
						transform: rotate(90deg);
					}
				}
				&:disabled {
					cursor: default;
					color: $secondary;
					opacity: 1;
				}
				&[aria-pressed="true"] .select-pairs__item-button {
					color: $blue;
					background: transparent;
					transform: rotate(45deg);
					&::before {
						width: 6px;
						translate: -1px 5.5px;
					}
					&::after {
						translate: -1.5px 0;
					}
				}
			}
		}

		.auto-pairs {
			&__header {
				display: flex;
				align-items: center;
				justify-content: space-between;
				gap: 4px 12px;
				flex-wrap: wrap;
				margin-bottom: 16px;
			}
			&__undo {
				color: #ab3b17;
				font-size: 13px;
				font-weight: 500;
				line-height: 20px;
				&:hover {
					text-decoration: underline;
				}
			}
			&__list {
				position: relative;
				display: flex;
				flex-direction: column;
				gap: 8px;
				height: 254px;
				overflow-y: auto;
				padding-right: 8px;
				overflow-anchor: none;
			}
			&__item {
				display: flex;
				flex-shrink: 0;
				min-height: 34px;
				padding-left: 12px;
				align-items: center;
				gap: 10px;
				border: 1px solid currentColor;
				border-radius: 4px;
				color: $blue;
				font-size: 13px;
				line-height: 16px;
				transition:
					background-color 0.2s,
					color 0.2s;

				b {
					font-weight: 500;
					overflow-wrap: anywhere;
				}
				&:hover {
					background: $blue-light;
				}
				&--cycle {
					color: #ab3b17;
					border-color: #dd4c1e;
					background: #fff5ef;
					&:hover {
						background: #ffe8dc;
					}
				}
				&-close {
					@extend .center;
					width: 36px;
					height: 32px;
					flex: none;
					border-radius: 4px;
				}
			}
			&__arrow {
				position: relative;
				flex: 1;
				min-width: 12px;
				height: 1px;
				opacity: 0.72;
				background: currentColor;
				transform-origin: left;
				&::after {
					content: "";
					position: absolute;
					right: 0;
					top: 50%;
					width: 7px;
					height: 7px;
					border-top: 1px solid;
					border-right: 1px solid;
					transform: translateY(-50%) rotate(45deg);
				}
			}
			.pair-leave-active {
				display: none;
			}
			.pair-move {
				transition: transform 0.25s cubic-bezier(0.22, 0.8, 0.2, 1);
			}
		}
		@media (prefers-reduced-motion: reduce) {
			.select-pairs__item-button,
			.select-pairs__item-button::before,
			.select-pairs__item-button::after,
			.auto-pairs__item,
			.auto-pairs .pair-move {
				transition: none;
			}
		}
	}
</style>
