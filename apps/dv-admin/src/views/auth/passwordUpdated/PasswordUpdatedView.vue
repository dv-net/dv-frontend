<script setup lang="ts">
	import { onMounted, ref } from "vue";
	import { useRoute, useRouter } from "vue-router";
	import { storeToRefs } from "pinia";
	import { UiButton } from "@dv.net/ui-kit";
	import { redirectQueryFrom, signInLocation, withRedirectQuery } from "@dv-admin/router/authRedirect";
	import { useAuthStore } from "@dv-admin/stores/auth";
	import { useUserSettingsStore } from "@dv-admin/stores/userSettings";
	import passwordUpdatedImage from "@dv-admin/assets/images/auth/password-updated.png";

	const route = useRoute();
	const router = useRouter();
	const authStore = useAuthStore();
	const { isConfirmSeedUser } = storeToRefs(authStore);
	const userSettingsStore = useUserSettingsStore();

	const isEntering = ref(false);

	const enterAccount = async () => {
		if (isEntering.value) return;
		isEntering.value = true;
		const redirect = redirectQueryFrom(route.query);
		try {
			if (!authStore.getToken()) {
				await router.replace(signInLocation(redirect));
				return;
			}
			try {
				await authStore.initStore();
				if (!userSettingsStore.quickStartGuideSetting) await userSettingsStore.getUserSettings();
			} catch (error) {
				console.error(error);
			}
			if (!authStore.getToken()) return;
			if (!isConfirmSeedUser.value) {
				await router.push(withRedirectQuery("confirmation-mnemonics", redirect));
				return;
			}
			if (redirect) {
				await router.push(redirect);
				return;
			}
			const completed = userSettingsStore.quickStartGuideSetting?.value === "completed";
			await router.push({ name: completed ? "dashboard" : "quick-start" });
		} finally {
			isEntering.value = false;
		}
	};

	onMounted(() => {
		if (!authStore.getToken()) {
			void router.replace(signInLocation(redirectQueryFrom(route.query)));
		}
	});
</script>

<template>
	<div class="updated">
		<div class="updated__art">
			<img :src="passwordUpdatedImage" alt="" />
		</div>
		<ui-button
			class="updated__enter"
			mode="neutral"
			size="xxl"
			native-type="button"
			left-icon-name="logout"
			left-icon-size="lg"
			:loading="isEntering"
			@click="enterAccount"
		>
			{{ $t("Log in to account") }}
		</ui-button>
	</div>
</template>

<style scoped lang="scss">
	.updated {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 44px;
		width: 100%;

		&__art {
			position: relative;
			width: 190px;
			height: 190px;
			overflow: hidden;

			img {
				position: absolute;
				top: -20.77%;
				left: -20.77%;
				width: 141.53%;
				height: 141.53%;
				max-width: none;
			}
		}

		&__enter {
			width: 100%;
		}
	}
</style>
