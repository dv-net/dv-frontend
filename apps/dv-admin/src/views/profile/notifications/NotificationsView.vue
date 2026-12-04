<script setup lang="ts">
	import BlockSection from "@dv-admin/components/ui/BlockSection/BlockSection.vue";
	import { UiCheckbox, UiSkeleton } from "@dv.net/ui-kit/dist";
	import { onMounted, ref } from "vue";
	import { titlesNotifications, topicsNotifications } from "@dv-admin/utils/constants/profile";
	import { UiButton } from "@dv.net/ui-kit";
	import { useI18n } from "vue-i18n";
	import { useNotifications } from "@shared/utils/composables/useNotifications";
	import type { INotificationsListResponse } from "@dv-admin/utils/types/api/apiGo";
	import { getApiNotificationsList, patchApiNotifications } from "@dv-admin/utils/services/auth";

	const { t } = useI18n();
	const { notify } = useNotifications();

	const isLoading = ref<boolean>(false);
	const notificationsList = ref<INotificationsListResponse[][]>([]);
	const isLoadingPatchNotifications = ref<boolean>(false);
	const selectedAllMail = ref<boolean>(false);

	const getTitleNotifications = (name: string): string => {
		if (!name) return "Unknown error";
		return name in titlesNotifications ? titlesNotifications[name] : name;
	};

	const handleSelectedAll = () => {
		notificationsList.value.flat().forEach((item) => {
			item.email_enabled = selectedAllMail.value;
		});
	};

	const getNotificationsList = async () => {
		try {
			isLoading.value = true;
			const data = await getApiNotificationsList();
			if (data) {
				const system = data.filter((item) => item.category === "system");
				const event = data.filter((item) => item.category === "event");
				const report = data.filter((item) => item.category === "report");
				notificationsList.value = [system, event, report];
				selectedAllMail.value = notificationsList.value.flat().every((item) => item.email_enabled);
			}
		} catch (error: any) {
			console.error(error);
		} finally {
			isLoading.value = false;
		}
	};

	const patchNotifications = async () => {
		try {
			isLoadingPatchNotifications.value = true;
			await patchApiNotifications(notificationsList.value.flat());
			notify(t("Notifications updated"), "success");
		} catch (error: any) {
			console.error(error);
		} finally {
			isLoadingPatchNotifications.value = false;
		}
	};

	onMounted(async () => {
		await getNotificationsList();
	});
</script>

<template>
	<div class="notifications">
		<block-section class="notifications__section">
			<h3 class="global-title-h3">{{ $t("Notification settings") }}</h3>
			<ui-skeleton v-if="isLoading" :row-height="44" :rows-gap="12" :item-border-radius="8" />
			<div v-else class="notifications__inner">
				<div class="notifications__block">
					<div class="row">
						<span></span>
						<span class="row__column">{{ $t("Email") }}</span>
					</div>
					<div class="row">
						<span class="row__header">{{ $t("All notifications") }}</span>
						<span class="row__column">
							<ui-checkbox v-model="selectedAllMail" @change="handleSelectedAll" />
						</span>
					</div>
					<div class="row">
						<span class="row__header">{{ $t(topicsNotifications[0]) }}</span>
					</div>
					<div class="row" v-for="item in notificationsList[0]" :key="item.id">
						<span class="row__label">{{ $t(getTitleNotifications(item.name)) }}</span>
						<span class="row__column">
							<ui-checkbox v-model="item.email_enabled" />
						</span>
					</div>
				</div>
				<div class="notifications__block">
					<div class="row">
						<span class="row__header">{{ $t(topicsNotifications[1]) }}</span>
					</div>
					<div class="row" v-for="item in notificationsList[1]" :key="item.id">
						<span class="row__label">{{ $t(getTitleNotifications(item.name)) }}</span>
						<span class="row__column">
							<ui-checkbox v-model="item.email_enabled" />
						</span>
					</div>
				</div>
				<div class="notifications__block">
					<div class="row">
						<span class="row__header">{{ $t(topicsNotifications[2]) }}</span>
					</div>
					<div class="row" v-for="item in notificationsList[2]" :key="item.id">
						<span class="row__label">{{ $t(getTitleNotifications(item.name)) }}</span>
						<span class="row__column">
							<ui-checkbox v-model="item.email_enabled" />
						</span>
					</div>
				</div>
				<ui-button
					mode="neutral"
					size="xl"
					left-icon-name="done"
					:loading="isLoadingPatchNotifications"
					@click="patchNotifications"
				>
					{{ $t("Save") }}
				</ui-button>
			</div>
		</block-section>
	</div>
</template>

<style scoped lang="scss">
	.notifications {
		display: flex;
		flex-direction: column;
		&__section {
			display: flex;
			flex-direction: column;
			gap: 24px;
		}
		&__inner {
			display: flex;
			flex-direction: column;
			gap: 24px;
		}
		&__block {
			display: flex;
			flex-direction: column;
			.row {
				display: grid;
				grid-template-columns: 1fr 100px;
				padding: 12px 0;
				color: $black;
				line-height: 20px;
				font-size: 16px;
				&__header {
					font-weight: 500;
				}
				&__label {
					font-weight: 400;
				}
				&__column {
					@extend .center;
					font-weight: 700;
				}
			}
		}
	}
</style>
