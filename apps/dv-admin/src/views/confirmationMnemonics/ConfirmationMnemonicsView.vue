<script setup lang="ts">
	import { UiIcon, UiTabs, UiTabsItem } from "@dv.net/ui-kit";
	import { onMounted, ref } from "vue";
	import { storeToRefs } from "pinia";
	import { useRoute, useRouter } from "vue-router";
	import { useAuthStore } from "@dv-admin/stores/auth";
	import { redirectQueryFrom } from "@dv-admin/router/authRedirect";
	import GeneratedMnemonic from "@dv-admin/views/confirmationMnemonics/components/GeneratedMnemonic.vue";
	import ImportMnemonic from "@dv-admin/views/confirmationMnemonics/components/ImportMnemonic.vue";

	type TTab = "generate" | "import";

	const route = useRoute();
	const router = useRouter();
	const authStore = useAuthStore();
	const { isShowMainLoader } = storeToRefs(authStore);
	const { initStore, getUser } = authStore;

	const isCloud = window.location.host === "cloud.dv.net";
	const activeTab = ref<TTab>("generate");

	const finishRegistration = async () => {
		isShowMainLoader.value = true;
		try {
			await getUser();
			await initStore();
			const redirect = redirectQueryFrom(route.query);
			await router.push(redirect ?? { name: "quick-start" });
		} catch {
			isShowMainLoader.value = false;
		}
	};

	onMounted(() => {
		isShowMainLoader.value = false;
	});
</script>

<template>
	<div class="page">
		<div class="mnemonic">
			<h1 class="global-title-h1 mb-40">{{ $t("Seed phrase") }}</h1>
			<div v-if="isCloud" class="warning">
				<div class="flex flex-y-center gap-4">
					<ui-icon name="error" type="filled" color="#ff9e00" />
					<span>{{ $t("Important: You are using a trial cloud version") }}</span>
				</div>
				<span class="warning__text">
					{{
						$t(
							"Remember that DV.net is an open-source solution. The cloud version should be used only for getting acquainted with the system and for test integrations. We do not make any profit from the cloud version and are not responsible for your funds. For full independence and security, we recommend deploying it on your own server"
						)
					}}
				</span>
				<span>
					{{ $t("You can find detailed instructions and source code on our") }}
					<a href="https://github.com/dv-net" class="warning__link" target="_blank">GitHub</a>
				</span>
			</div>
			<ui-tabs v-model="activeTab" mode="light" class="mnemonic__tabs">
				<ui-tabs-item value="generate">{{ $t("New phrase") }}</ui-tabs-item>
				<ui-tabs-item value="import">{{ $t("I have a phrase") }}</ui-tabs-item>
			</ui-tabs>
			<generated-mnemonic v-show="activeTab === 'generate'" @registered="finishRegistration" />
			<import-mnemonic v-if="activeTab === 'import'" @registered="finishRegistration" />
		</div>
	</div>
</template>

<style scoped lang="scss">
	.page {
		@extend .center;
		flex-grow: 1;
		.warning {
			display: flex;
			flex-direction: column;
			gap: 8px;
			border: 1px solid #ff9e00;
			background-color: #fff3e0;
			padding: 16px;
			margin-bottom: 32px;
			border-radius: 12px;
			color: $black;
			font-weight: 500;
			font-size: 14px;
			line-height: 20px;
			&__text {
				font-size: 12px;
				font-weight: 400;
				line-height: 16px;
			}
			&__link {
				color: $blue;
				@media (hover: hover) {
					&:hover {
						text-decoration: underline;
						cursor: pointer;
					}
				}
			}
		}
		.mnemonic {
			display: flex;
			flex-direction: column;
			max-width: 700px;
			width: 100%;
			&__tabs {
				margin-bottom: 24px;
			}
		}
	}
</style>
