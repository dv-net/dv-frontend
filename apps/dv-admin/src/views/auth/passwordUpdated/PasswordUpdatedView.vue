<script setup lang="ts">
	import { onMounted, onUnmounted, ref } from "vue";
	import { useRouter } from "vue-router";
	import { useAuthStore } from "@dv-admin/stores/auth";
	import { useUserSettingsStore } from "@dv-admin/stores/userSettings";
	import passwordUpdatedImage from "@dv-admin/assets/images/auth/password-updated.png";

	const REDIRECT_SECONDS = 5;

	const router = useRouter();
	const authStore = useAuthStore();
	const userSettingsStore = useUserSettingsStore();

	const secondsLeft = ref(REDIRECT_SECONDS);
	let ticker = 0;
	let entered = false;

	const enterAccount = async () => {
		if (entered) return;
		entered = true;
		window.clearInterval(ticker);
		if (!authStore.getToken()) {
			await router.replace({ name: "sign-in" });
			return;
		}
		try {
			await authStore.initStore();
			if (!userSettingsStore.quickStartGuideSetting) await userSettingsStore.getUserSettings();
		} catch (error) {
			console.error(error);
		}
		if (!authStore.getToken()) return;
		const completed = userSettingsStore.quickStartGuideSetting?.value === "completed";
		await router.push({ name: completed ? "dashboard" : "quick-start" });
	};

	onMounted(() => {
		if (!authStore.getToken()) {
			void router.replace({ name: "sign-in" });
			return;
		}
		ticker = window.setInterval(() => {
			if (secondsLeft.value <= 1) {
				void enterAccount();
				return;
			}
			secondsLeft.value -= 1;
		}, 1000);
	});

	onUnmounted(() => {
		window.clearInterval(ticker);
	});
</script>

<template>
	<div class="updated">
		<div class="updated__art">
			<img :src="passwordUpdatedImage" alt="" />
		</div>
		<p class="updated__redirect">
			{{ $t("You will be redirected to your account in") }}
			<span class="updated__count" aria-live="polite">
				<Transition name="count" mode="out-in">
					<span :key="secondsLeft">{{ secondsLeft }}</span>
				</Transition>
			</span>
		</p>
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

		&__redirect {
			display: flex;
			align-items: center;
			justify-content: center;
			flex-wrap: wrap;
			gap: 8px;
			margin: 0;
			color: $secondary;
			font-size: 16px;
			font-weight: 400;
			line-height: 24px;
			text-align: center;
		}

		&__count {
			display: inline-grid;
			min-width: 28px;
			color: $black;
			font-size: 28px;
			font-weight: 700;
			line-height: 32px;
			font-variant-numeric: tabular-nums;

			span {
				grid-area: 1 / 1;
			}
		}
	}

	.count-enter-active,
	.count-leave-active {
		transition:
			opacity 0.2s ease,
			transform 0.2s ease;
	}

	.count-enter-from {
		opacity: 0;
		transform: translateY(8px);
	}

	.count-leave-to {
		opacity: 0;
		transform: translateY(-8px);
	}
</style>
