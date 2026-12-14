<script setup lang="ts">
	import { UiIcon, UiIconButton, UiInput, UiSelect } from "@dv.net/ui-kit";
	import { storeToRefs } from "pinia";
	import { useHotWalletsStore } from "@dv-admin/stores/hotWallets";
	import { debounce } from "@shared/utils/helpers/debounce";
	import { computed } from "vue";
	import { useI18n } from "vue-i18n";
	import { USER } from "@dv-admin/utils/constants/user";

	const { t } = useI18n();
	const { walletsFilter, balanceFiatFrom } = storeToRefs(useHotWalletsStore());
	const { getWallets } = useHotWalletsStore();

	const toggleView = defineModel<boolean>("toggleView", { required: true, default: false });

	const debouncedSearch = debounce(getWallets, 500);

	const dirtyFilterOptions = computed(() => [
		{ value: "all", label: t("All") },
		{ value: "dirty", label: t("Dirty addresses") },
		{ value: "clean", label: t("Clean addresses") }
	]);

	const dirtyFilter = computed({
		get: () =>
			walletsFilter.value.is_dirty === true ? "dirty" : walletsFilter.value.is_dirty === false ? "clean" : "all",
		set: (value: string) => {
			walletsFilter.value.is_dirty = value === "dirty" ? true : value === "clean" ? false : null;
		}
	});

	const handleChangeView = (value: boolean) => {
		toggleView.value = value;
		localStorage.setItem(USER.HOT_WALLETS_VIEW, JSON.stringify(value));
	};

	const handleSortWallets = async () => {
		walletsFilter.value.is_sort_by_balance = !walletsFilter.value.is_sort_by_balance;
		await getWallets();
	};
</script>

<template>
	<div class="filters">
		<div class="filters__top">
			<div class="inner">
				<ui-input
					is-empty-value-null
					class="inner__input inner__input--address"
					v-model="walletsFilter.address"
					size="sm"
					:placeholder="$t('Wallet address')"
					@input="debouncedSearch"
				>
					<template #prepend>
						<ui-icon name="search  1" type="100" />
					</template>
				</ui-input>

				<ui-input
					is-empty-value-null
					class="inner__input"
					type="number"
					size="sm"
					v-model.number="balanceFiatFrom"
					placeholder="Min $"
					@input="debouncedSearch"
				/>

				<ui-input
					is-empty-value-null
					class="inner__input"
					type="number"
					size="sm"
					v-model.number="walletsFilter.balance_fiat_to"
					placeholder="Max $"
					@input="debouncedSearch"
				/>

				<ui-select
					class="inner__select"
					size="sm"
					v-model="dirtyFilter"
					:options="dirtyFilterOptions"
					@change="getWallets"
				/>

				<span class="button" @click="handleSortWallets">
					<ui-icon-button
						class="button__sort"
						:class="{ rotate: !walletsFilter.is_sort_by_balance }"
						icon-color="#6b6d80"
						icon-name="filter"
					/>
				</span>
			</div>

			<div class="inner">
				<div class="inner__toggle">
					<div class="inner__toggle-item" @click="handleChangeView(true)">
						<ui-icon type="400" name="list" :color="toggleView ? '#303345' : '#A4A5B1'" size="md" />
					</div>
					<div class="inner__toggle-item" @click="handleChangeView(false)">
						<ui-icon type="400" name="grid-view" :color="toggleView ? '#A4A5B1' : '#303345'" size="md" />
					</div>
				</div>
			</div>
		</div>
	</div>
</template>

<style scoped lang="scss">
	.filters {
		display: flex;
		flex-direction: column;

		&__top {
			display: flex;
			justify-content: space-between;
			align-items: center;
			gap: 20px;
			padding: 16px 24px;

			.button {
				cursor: pointer;
				border-radius: 8px;
				border: 1px solid $grey;
				background-color: $white;
				width: 32px;
				height: 32px;
				@extend .center;

				&.active {
					border: 1px solid $blue;
				}

				&__sort {
					transition: transform ease 0.3s;
					&.rotate {
						transform: rotate(180deg);
					}
				}
			}

			.inner {
				display: flex;
				align-items: center;
				gap: 8px;

				&__input {
					height: 32px;
					width: 82px;

					&--address {
						width: 196px;
					}
				}

				&__select {
					width: 180px;
					height: 32px;
					:deep(.ui-select) {
						height: 32px;
					}
				}

				&__toggle {
					user-select: none;
					display: grid;
					grid-template-columns: 1fr 1fr;
					height: 32px;
					width: 80px;
					border-radius: 8px;
					border: 1px solid $grey;
					background-color: $white;
					cursor: pointer;

					&-item {
						@extend .center;
						transition: transform 0.3s ease-in-out;
						@media (hover: hover) {
							&:hover {
								transform: scale(1.1);
							}
						}
					}
				}
			}
		}
	}
</style>
