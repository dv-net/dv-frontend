<script setup lang="ts">
	import { UiButton, UiConfirm, UiSkeleton } from "@dv.net/ui-kit";
	import { onMounted } from "vue";
	import { storeToRefs } from "pinia";
	import { useAuthStore } from "@dv-admin/stores/auth";
	import { postApiCloudAccountUnlink } from "@dv-admin/utils/services/auth";
	import LinkAccountForm from "@dv-admin/views/cloudAccount/components/LinkAccountForm.vue";
	import AccountOverview from "@dv-admin/views/cloudAccount/components/AccountOverview.vue";
	import TopUpAddresses from "@dv-admin/views/cloudAccount/components/TopUpAddresses.vue";

	const authStore = useAuthStore();
	const { ownerData } = storeToRefs(authStore);
	const { getOwnerData } = authStore;

	const unlinkCloudAccount = async () => {
		await postApiCloudAccountUnlink();
		await getOwnerData();
	};

	onMounted(() => {
		if (!ownerData.value) getOwnerData().catch(console.error);
	});
</script>

<template>
	<div class="page">
		<div class="page__header">
			<h1 class="global-title-h1">{{ $t("DV.net account") }}</h1>
			<ui-confirm
				v-if="ownerData?.is_authorized"
				:title="`${$t('Disconnect DV.net account')}?`"
				:text="$t('This disconnects the DV.net account and keeps the merchant session')"
				:method="unlinkCloudAccount"
			>
				<template #default="{ loading }">
					<ui-button type="secondary" size="md" left-icon-name="logout" left-icon-size="md" :loading="loading">
						{{ $t("Disconnect") }}
					</ui-button>
				</template>
			</ui-confirm>
		</div>

		<div v-if="!ownerData" class="page__overview">
			<ui-skeleton :rows="1" :row-height="110" :item-border-radius="16" />
			<ui-skeleton :rows="1" :row-height="240" :item-border-radius="16" />
		</div>

		<div v-else-if="ownerData.is_authorized" class="page__overview">
			<account-overview :owner-data="ownerData" />
			<top-up-addresses />
		</div>

		<div v-else class="page__link">
			<link-account-form />
		</div>
	</div>
</template>

<style scoped lang="scss">
	.page {
		display: flex;
		flex-direction: column;
		gap: 32px;
		width: 100%;
		padding-bottom: 40px;

		@media (max-width: 768px) {
			gap: 24px;
			padding-bottom: 8px;
		}

		&__header {
			display: flex;
			align-items: center;
			justify-content: space-between;
			gap: 16px;
		}

		&__overview {
			display: flex;
			flex-direction: column;
			gap: 32px;
		}

		&__link {
			display: flex;
			justify-content: center;
		}
	}
</style>
