<script setup lang="ts">
	import Breadcrumbs from "@dv-admin/components/ui/breadcrumbs/Breadcrumbs.vue";
	import { ROOT_SETTING_LABELS, ROOT_SETTING_MAIL_DESCRIPTIONS } from "@dv-admin/utils/constants/settings";
	import { UiButton, UiLink, UiRadio, UiRadioGroup, UiSkeleton } from "@dv.net/ui-kit";
	import BlockSection from "@dv-admin/components/ui/BlockSection/BlockSection.vue";
	import RowSettingItem from "@dv-admin/views/settings/system/components/rowSettingItem/RowSettingItem.vue";
	import { useNotifications } from "@shared/utils/composables/useNotifications";
	import { useI18n } from "vue-i18n";
	import { storeToRefs } from "pinia";
	import { useSystemSettingsStore } from "@dv-admin/stores/systemSettings";
	import { computed, onMounted, ref } from "vue";
	import { useAuthStore } from "@dv-admin/stores/auth";
	import { postApiNotificationsTest } from "@dv-admin/utils/services/general";

	const { notify } = useNotifications();
	const { t } = useI18n();
	const systemSettingsStore = useSystemSettingsStore();
	const { rootSettings, rootGroupSettings } = storeToRefs(systemSettingsStore);
	const { getRootSettings, postRootSetting } = systemSettingsStore;
	const authStore = useAuthStore();
	const { user, ownerData } = storeToRefs(authStore);
	const { getOwnerData } = authStore;

	const isLoading = ref<boolean>(false);
	const isPageLoading = ref<boolean>(true);
	const isLoadingNotificationsTest = ref<boolean>(false);
	const indexNotificationSender = ref<number>(-1);

	const isCloudAccountLinked = computed<boolean>(() => ownerData.value?.is_authorized === true);
	const notificationSender = computed(() =>
		indexNotificationSender.value === -1 ? null : rootGroupSettings.value.general[indexNotificationSender.value]
	);
	const isDvNetSender = computed<boolean>(() => notificationSender.value?.value === "dv_net");
	const isInternalSender = computed<boolean>(() => notificationSender.value?.value === "internal");
	const showCloudAccountHint = computed<boolean>(
		() => Boolean(ownerData.value) && !isCloudAccountLinked.value && isDvNetSender.value
	);

	const handleChangeSettings = async () => {
		try {
			if (!notificationSender.value || (isDvNetSender.value && !isCloudAccountLinked.value)) return;
			isLoading.value = true;
			if (isDvNetSender.value) {
				await postRootSetting("notification_sender", false);
			} else {
				const promises = rootGroupSettings.value.mailer
					.map((el) => {
						if (!el.is_editable) return;
						const isInput: boolean = !el?.available_values || !el?.available_values?.length;
						return postRootSetting(el.name, isInput);
					})
					.filter(Boolean);
				await Promise.all([...promises, postRootSetting("notification_sender", true)]);
			}
			await getRootSettings();
			notify(t("Email settings saved"), "success");
		} catch (error: any) {
			console.error(error);
		} finally {
			isLoading.value = false;
		}
	};

	const postNotificationsTest = async (recipient: string) => {
		try {
			if (!user.value || !isInternalSender.value) return;
			const mailerAddress = rootGroupSettings.value.mailer.find((item) => item.name === "mailer_address");
			const mailerSender = rootGroupSettings.value.mailer.find((item) => item.name === "mailer_sender");
			const mailerState = rootGroupSettings.value.mailer.find((item) => item.name === "mailer_state");
			if (!mailerAddress?.value) return notify(t("Please enter a valid SMTP server address"));
			if (!mailerSender?.value)
				return notify(t("Please provide a valid email address from which emails will be sent"));
			if (!mailerState?.value || mailerState?.value !== "enabled") {
				return notify(t("Enable the module for it to work"));
			}
			isLoadingNotificationsTest.value = true;
			await postApiNotificationsTest(recipient);
			notify(t("A test email has been sent to {email}", { email: recipient }), "success");
		} catch (error: any) {
			console.error(error);
		} finally {
			isLoadingNotificationsTest.value = false;
		}
	};

	onMounted(async () => {
		try {
			if (!ownerData.value) {
				await getOwnerData().catch(console.error);
			}
			if (!rootSettings.value.length) {
				await getRootSettings();
			}
			indexNotificationSender.value = rootGroupSettings.value.general.findIndex(
				(item) => item.name === "notification_sender"
			);
		} catch (error: any) {
			console.error(error);
		} finally {
			isPageLoading.value = false;
		}
	});
</script>

<template>
	<div class="page">
		<breadcrumbs :back-route-title="$t('System settings')" back-name-route="settings-system" />
		<h1 class="global-title-h2 mt-24 mb-32">{{ $t("Email settings") }}</h1>
		<block-section v-if="isPageLoading" class="notifications">
			<ui-skeleton style="width: 160px" :rows="1" :row-height="24" :item-border-radius="8" />
			<ui-skeleton class="mt-24" :rows="1" :row-height="48" :item-border-radius="8" />
			<ui-skeleton class="mt-24" :rows="3" :row-height="56" :rows-gap="20" :item-border-radius="8" />
		</block-section>
		<block-section v-else-if="rootGroupSettings.mailer.length && notificationSender" class="notifications">
			<h2 class="global-title-h3">{{ $t("Notifications") }}</h2>
			<ui-radio-group v-model="notificationSender.value" class="notifications__inner">
				<div class="notifications__item">
					<ui-radio value="dv_net" :disabled="!isCloudAccountLinked">
						<span>{{ $t("Send via") }} dv.net</span>
					</ui-radio>
				</div>
				<div class="notifications__item">
					<ui-radio value="internal">
						<span>{{ $t("Send via") }} SMTP</span>
					</ui-radio>
				</div>
			</ui-radio-group>
			<div v-if="showCloudAccountHint" class="notifications__hint">
				<span>{{ $t("Sending via dv.net requires a linked DV.net account") }}</span>
				<ui-link :to="{ name: 'cloud-account' }">{{ $t("Link id.dv.net account") }}</ui-link>
			</div>
			<div v-show="isInternalSender" class="notifications__rows">
				<row-setting-item
					v-for="item in rootGroupSettings.mailer"
					:key="item.name"
					v-model:value="item.value"
					:available-values="item.available_values"
					:is-disabled="!item.is_editable"
					:title="item.name in ROOT_SETTING_LABELS ? $t(ROOT_SETTING_LABELS[item.name]) : item.name"
					:description="
						item.name in ROOT_SETTING_MAIL_DESCRIPTIONS ? $t(ROOT_SETTING_MAIL_DESCRIPTIONS[item.name]) : ''
					"
				/>
			</div>
		</block-section>
		<div v-if="!isPageLoading" class="flex flex-y-center flex-x-between">
			<ui-button
				mode="neutral"
				class="mt-24"
				size="xl"
				left-icon-name="check-circle"
				left-icon-type="400"
				:loading="isLoading"
				:disabled="showCloudAccountHint"
				@click="handleChangeSettings"
			>
				{{ $t("Save") }}
			</ui-button>
			<ui-button
				v-if="user && isInternalSender"
				type="secondary"
				class="mt-24"
				size="xl"
				left-icon-name="send"
				left-icon-type="400"
				:loading="isLoadingNotificationsTest"
				@click="postNotificationsTest(user.email)"
			>
				{{ $t("Send a test email") }}
			</ui-button>
		</div>
	</div>
</template>

<style scoped lang="scss">
	.page {
		display: flex;
		flex-direction: column;
		.notifications {
			display: flex;
			flex-direction: column;
			&__inner {
				display: flex;
				align-items: center;
				gap: 32px;
				margin: 16px 0 24px;
				padding: 14px 0;
			}
			&__item {
				display: flex;
				align-items: center;
				gap: 8px;
				padding: 2px 0;
				&:first-child {
					padding-right: 32px;
					border-right: 1px solid $grey-light;
				}
			}
			&__hint {
				display: flex;
				flex-direction: column;
				align-items: flex-start;
				gap: 8px;
				margin: -8px 0 24px;
				color: $secondary;
				font-size: 14px;
				line-height: 20px;
			}
			&__rows {
				display: flex;
				flex-direction: column;
				gap: 20px;
			}
		}
	}
</style>
