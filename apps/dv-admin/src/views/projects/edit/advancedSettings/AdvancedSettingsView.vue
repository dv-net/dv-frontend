<script setup lang="ts">
	import {
		UiButton,
		UiCopyText,
		UiInput,
		UiTextarea,
		UiSwitch,
		UiCheckbox,
		UiCheckboxGroup,
		UiFormItem
	} from "@dv.net/ui-kit/dist";
	import { useProjectsStore } from "@dv-admin/stores/projects";
	import { storeToRefs } from "pinia";
	import BlockSection from "@dv-admin/components/ui/BlockSection/BlockSection.vue";
	import BlockchainCard from "@dv-admin/components/ui/blockchainCard/BlockchainCard.vue";
	import { useRoute } from "vue-router";
	import TooltipHelper from "@dv-admin/components/ui/tooltipHelper/TooltipHelper.vue";
	import { computed, ref } from "vue";
	import { useI18n } from "vue-i18n";
	import { postApiStoreSetting, putApiCurrenciesProject } from "@dv-admin/utils/services/projects.ts";
	import { useGeneralStore } from "@dv-admin/stores/general";
	import { UiForm, UiTable } from "@dv.net/ui-kit";
	import type { UiFormRules } from "@dv.net/ui-kit/dist/components/UiForm/types";
	import { isValidUrl } from "@shared/utils/helpers/general.ts";
	import {
		AML_REFUND_EMAIL_SETTING,
		DEPOSIT_AML_BLOCKED_EMAIL_SETTING,
		STORE_SETTING_LABELS,
		STORE_SETTING_TOOLTIPS
	} from "@dv-admin/utils/constants/projects";
	import DialogWhitelist from "@dv-admin/views/projects/edit/advancedSettings/components/dialogWhitelist/DialogWhitelist.vue";
	import { useWhiteListProjectStore } from "@dv-admin/stores/projects/whiteList";
	import type { UiTableHeader } from "@dv.net/ui-kit/dist/components/UiTable/types";
	import DisplayMessage from "@dv-admin/components/ui/displayMessage/DisplayMessage.vue";

	const { currentProject, currenciesProject, checkedCurrenciesProject, selectAllCurrenciesProject, storeSettingList } =
		storeToRefs(useProjectsStore());
	const { dictionary } = storeToRefs(useGeneralStore());
	const { putOneProject, getCurrenciesProject } = useProjectsStore();
	const { whitelistsProject, isLoadingDeleteWhiteList } = storeToRefs(useWhiteListProjectStore());
	const { deleteWhitelistsProject } = useWhiteListProjectStore();
	const { t } = useI18n();

	const route = useRoute();
	const uuid = route.params.id as string;
	const isSaving = ref<boolean>(false);
	const formRef = ref<HTMLFormElement | null>(null);
	const isOpenDialogWhitelists = ref<boolean>(false);
	const feedbackMessage = ref<string>("");

	const storeSettingOrder = [
		"user_crypto_receipt_email_notification",
		"external_wallet_email_notification",
		DEPOSIT_AML_BLOCKED_EMAIL_SETTING,
		AML_REFUND_EMAIL_SETTING
	];

	const orderedStoreSettings = computed(() =>
		[...storeSettingList.value].sort((left, right) => {
			const leftIndex = storeSettingOrder.indexOf(left.name);
			const rightIndex = storeSettingOrder.indexOf(right.name);
			const leftRank = leftIndex === -1 ? storeSettingOrder.length : leftIndex;
			const rightRank = rightIndex === -1 ? storeSettingOrder.length : rightIndex;
			return leftRank - rightRank;
		})
	);

	const linkPayForm = computed<string>(() => {
		if (!dictionary.value || !currentProject.value) return "";
		const findSetting = dictionary.value.general_settings.find((item) => item.name === "merchant_pay_form_domain");
		const location = findSetting && findSetting.value ? findSetting.value : window.location.origin;
		return `${location}/pay/store/${currentProject.value.id}/<${t("your client ID")}>`;
	});

	const headers = computed<UiTableHeader[]>(() => [
		{ name: "ip", label: "IP" },
		{ name: "action", label: t("Actions"), width: "150" }
	]);

	const rulesForm = computed<UiFormRules>(() => {
		return {
			name: [{ required: true, message: t("Enter the store name") }],
			site: [
				{
					validator: () => (currentProject.value?.site !== null ? isValidUrl(currentProject.value?.site) : true),
					message: t("Please enter a valid URL")
				}
			],
			description: [
				{
					validator: () =>
						!currentProject.value?.description || currentProject.value.description.length <= 255,
					message: t("Maximum 255 characters")
				}
			],
			return_url: [
				{
					validator: () =>
						currentProject.value?.return_url !== null ? isValidUrl(currentProject.value?.return_url) : true,
					message: t("Please enter a valid URL")
				}
			],
			success_url: [
				{
					validator: () =>
						currentProject.value?.success_url !== null ? isValidUrl(currentProject.value?.success_url) : true,
					message: t("Please enter a valid URL")
				}
			],
			minimal_payment: [
				{ required: true, message: t("The minimum deposit amount must be at least {amount}", { amount: "$0.1" }) },
				{
					validator: () =>
						Boolean(currentProject.value?.minimal_payment && currentProject.value.minimal_payment >= 0.1),
					message: t("The minimum deposit amount must be at least {amount}", { amount: "$0.1" })
				}
			]
		};
	});

	const handlePutOneProject = async () => {
		if (!currentProject.value) return;
		if (!formRef.value || !(await formRef.value.validate())) return;

		try {
			isSaving.value = true;
			await putApiCurrenciesProject(uuid, { currency_ids: checkedCurrenciesProject.value });
			await Promise.all(
				storeSettingList.value.map(({ name, value }) =>
					postApiStoreSetting(uuid, { name, value: value ? "enabled" : "disabled" })
				)
			);
			await putOneProject();
			await getCurrenciesProject(uuid);
			feedbackMessage.value = "The project has been saved";
		} catch (error) {
			console.error(error);
		} finally {
			isSaving.value = false;
		}
	};

	const handleChangeSelectAll = () => {
		selectAllCurrenciesProject.value = !selectAllCurrenciesProject.value;
		checkedCurrenciesProject.value = selectAllCurrenciesProject.value
			? currenciesProject.value.map((item) => item.currency_id)
			: [];
	};

	const handleClickCard = async (currencyId: string) => {
		if (checkedCurrenciesProject.value.includes(currencyId)) {
			checkedCurrenciesProject.value = checkedCurrenciesProject.value.filter((item) => item !== currencyId);
		} else {
			checkedCurrenciesProject.value.push(currencyId);
		}
		selectAllCurrenciesProject.value = currenciesProject.value.length === checkedCurrenciesProject.value.length;
	};
</script>

<template>
	<ui-form v-if="currentProject" ref="formRef" :rules="rulesForm" :model="currentProject" class="advanced">
		<block-section class="general" mode="grey">
			<h3 class="global-title-h3 flex gap-4">
				{{ $t("General.many") }}
				<tooltip-helper
					:title="$t('General.many')"
					:text="$t('Will be displayed to the client in the payment form')"
				/>
			</h3>
			<div class="general__inputs">
				<ui-form-item name="name" :label="$t('Store name (will be displayed on the payment form)')">
					<ui-input size="lg" v-model="currentProject.name" />
				</ui-form-item>
				<ui-form-item name="site">
					<template #label>
						<div class="flex flex-y-center gap-4">
							<span>{{ $t("Project website") }}</span>
							<tooltip-helper :title="$t('Project website')" :text="$t('Your store domain')" icon-color="#6b6d80" />
						</div>
					</template>
					<ui-input size="lg" v-model="currentProject.site" is-empty-value-null />
				</ui-form-item>
				<ui-form-item name="description" class="general__description" :label="$t('Description')">
					<ui-textarea
						size="md"
						v-model="currentProject.description"
						is-empty-value-null
						max-length="255"
						:rows="1"
						:placeholder="$t('Enter store description')"
					/>
				</ui-form-item>
			</div>
		</block-section>
		<block-section class="store" mode="grey">
			<div class="configuration">
				<h2 class="global-title-h3">{{ $t("Configuration") }}</h2>
				<div class="configuration__list">
					<div class="configuration__item">
						<ui-switch v-model="currentProject.status" :text="$t('Store status')" />
						<tooltip-helper
							:title="$t('Store status')"
							:text="$t('When you disable a store, you also stop accepting payments for all of its invoices')"
						/>
					</div>
					<template v-for="item in orderedStoreSettings" :key="item.name">
						<div v-if="item.name === DEPOSIT_AML_BLOCKED_EMAIL_SETTING" class="configuration__break" />
						<div class="configuration__item">
							<ui-switch
								v-model="item.value"
								:text="item.name in STORE_SETTING_LABELS ? $t(STORE_SETTING_LABELS[item.name]) : item.name"
							/>
							<tooltip-helper
								:title="item.name in STORE_SETTING_LABELS ? $t(STORE_SETTING_LABELS[item.name]) : item.name"
								:text="item.name in STORE_SETTING_TOOLTIPS ? $t(STORE_SETTING_TOOLTIPS[item.name]) : item.name"
							/>
						</div>
					</template>
				</div>
			</div>
			<div class="row" v-if="currenciesProject?.length">
				<h4 class="row__title">{{ $t("Accepted currencies") }}</h4>
				<div class="row__actions">
					<p class="row__actions-text">{{ $t("Select which cryptocurrencies you want to accept in your store") }}</p>
					<ui-checkbox-group class="row__currencies" v-model="checkedCurrenciesProject">
						<div class="row__currency" @click="handleChangeSelectAll">
							<ui-checkbox is-selected-all v-model="selectAllCurrenciesProject" style="pointer-events: none">
								{{ $t("Select all") }}
							</ui-checkbox>
						</div>
						<div
							class="row__currency"
							v-for="item in currenciesProject"
							:key="item.currency_id"
							@click="handleClickCard(item.currency_id)"
						>
							<ui-checkbox :value="item.currency_id" style="pointer-events: none" />
							<blockchain-card :type="item.currency_id" />
						</div>
					</ui-checkbox-group>
				</div>
			</div>
		</block-section>
		<block-section>
			<div class="flex flex-y-center flex-x-between">
				<h3 class="global-title-h3">{{ $t("Whitelist") }}</h3>
				<ui-button mode="neutral" leftIconName="add" leftIconSize="md" size="lg" @click="isOpenDialogWhitelists = true">
					{{ $t("Add") }} IP
				</ui-button>
				<dialog-whitelist v-model:is-open="isOpenDialogWhitelists" :uuid="uuid" />
			</div>
			<div class="whitelist">
				<p class="whitelist__title">
					{{ $t("Whitelist your IP address to protect access to your tokens") }}
				</p>
				<ui-table
					v-if="whitelistsProject.length"
					:headers="headers"
					:data="whitelistsProject"
					table-layout="fixed"
					class="mt-16"
				>
					<template #body-cell-action="{ row }">
						<ui-button
							type="negative"
							size="sm"
							:loading="isLoadingDeleteWhiteList[row.ip]"
							@click="deleteWhitelistsProject(uuid, row.ip)"
						>
							{{ $t("Delete") }}
						</ui-button>
					</template>
				</ui-table>
			</div>
		</block-section>

		<block-section class="form">
			<h2 class="global-title-h3 mb-8">{{ $t("Payment form settings") }}</h2>
			<div class="form__row">
				<ui-form-item name="return_url" :label="$t('Return URL')">
					<ui-input size="lg" v-model="currentProject.return_url" is-empty-value-null />
				</ui-form-item>
				<ui-form-item name="success_url" :label="$t('Success URL')">
					<ui-input size="lg" v-model="currentProject.success_url" is-empty-value-null />
				</ui-form-item>
				<ui-form-item name="minimal_payment" :label="$t('Minimum payment')">
					<ui-input size="lg" v-model="currentProject.minimal_payment" type="number" is-empty-value-null>
						<template #append>$</template>
					</ui-input>
				</ui-form-item>
				<ui-form-item
					:class="{ 'link-pay-form--hidden': !currentProject.public_payment_form_enabled }"
					:label="$t('Link to payment form without API')"
				>
					<div class="link">
						<span class="link__text">{{ linkPayForm }}</span>
						<ui-copy-text :copied-text="linkPayForm" color-icon="#6b6d80" />
					</div>
				</ui-form-item>
				<div class="form__switch mt-8">
					<ui-switch v-model="currentProject.public_payment_form_enabled" :text="$t('Form without API is active')" />
					<tooltip-helper :title="$t('Form without API is active')" :text="$t('Form without API tooltip')" />
				</div>
			</div>
		</block-section>
		<div class="advanced__footer">
			<ui-button
				mode="neutral"
				size="xl"
				left-icon-name="check-circle"
				left-icon-type="400"
				:loading="isSaving"
				@click="handlePutOneProject"
			>
				{{ $t("Save") }}
			</ui-button>
			<display-message v-model:text="feedbackMessage" />
		</div>
	</ui-form>
</template>

<style scoped lang="scss">
	.advanced {
		display: flex;
		flex-direction: column;
		gap: 24px;
		&__footer {
			display: flex;
			align-items: center;
			gap: 16px;
		}
		.general {
			display: flex;
			flex-direction: column;
			gap: 16px;
			padding: 24px 24px 0 24px;
			&__inputs {
				display: grid;
				grid-template-columns: repeat(2, 1fr);
				gap: 0 16px;
			}
			&__description {
				grid-column: 1 / -1;
			}
		}
		.store {
			width: 100%;
			display: flex;
			flex-direction: column;
			gap: 16px;
			.row {
				display: flex;
				flex-direction: column;
				gap: 16px;
				padding-bottom: 16px;
				border-bottom: 1px solid $grey;
				&:last-child {
					border-bottom: unset;
				}
				&__title {
					color: #333742;
					font-size: 16px;
					font-weight: 500;
					line-height: 20px;
				}
				&__actions {
					display: flex;
					flex-direction: column;
					gap: 20px;
					&-text {
						color: #828282;
						font-size: 16px;
						font-weight: 400;
						line-height: 20px;
					}
					&:deep(.ui-switch__label) {
						p {
							color: $black;
							font-size: 14px;
							font-weight: 500;
							line-height: 16px;
						}
					}
				}
				&__currencies {
					display: grid;
					grid-template-columns: repeat(4, 1fr);
					column-gap: 12px;
					row-gap: 16px;
				}
				&__currency {
					display: flex;
					align-items: center;
					gap: 16px;
					padding: 16px;
					border-radius: 8px;
					border: 1px solid $grey;
					background-color: $white;
					transition: border 0.3s ease-in-out;
					@media (hover: hover) {
						&:hover {
							cursor: pointer;
							border: 1px solid $blue;
						}
					}
				}
			}
		}
		.whitelist {
			&__title {
				margin-top: 8px;
				color: #828282;
				font-size: 16px;
				font-weight: 400;
				line-height: 20px;
			}
		}
		.form {
			display: flex;
			flex-direction: column;
			gap: 16px;
			&__row {
				display: grid;
				grid-template-columns: 1fr 1fr;
				column-gap: 24px;
				&:deep(.ui-switch__label) {
					p {
						color: $black;
						font-size: 14px;
						font-weight: 500;
						line-height: 16px;
					}
				}
			}
			&__switch {
				display: flex;
				align-items: center;
				gap: 8px;
			}
			.link-pay-form--hidden {
				visibility: hidden;
			}
			.link {
				display: flex;
				align-items: center;
				justify-content: space-between;
				gap: 8px;
				&__text {
					color: $secondary;
					font-size: 16px;
					font-weight: 400;
					line-height: 20px;
				}
			}
		}
		.configuration {
			display: flex;
			flex-direction: column;
			gap: 16px;
			border-bottom: 1px solid $grey;
			padding-bottom: 24px;
			&__list {
				display: flex;
				flex-wrap: wrap;
				align-items: center;
				gap: 16px 24px;
			}
			&__break {
				flex-basis: 100%;
				height: 0;
			}
			&__item {
				display: flex;
				align-items: center;
				gap: 8px;
				padding-right: 24px;
				border-right: 1px solid $grey;
				&:deep(.ui-switch__label) > p {
					font-size: 14px;
					white-space: nowrap;
				}
				&:last-child,
				&:has(+ .configuration__break) {
					padding-right: 0;
					border-right: unset;
				}
			}
		}
	}
</style>
