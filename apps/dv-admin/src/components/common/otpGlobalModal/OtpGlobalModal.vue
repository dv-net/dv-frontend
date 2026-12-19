<script setup lang="ts">
	import TotpInput from "@dv-admin/components/ui/totpInput/TotpInput.vue";
	import { UiModal, UiButton, UiLink, UiIcon } from "@dv.net/ui-kit";
	import { storeToRefs } from "pinia";
	import { computed, nextTick, ref } from "vue";
	import { useGeneralStore } from "@dv-admin/stores/general";
	import { useAuthStore } from "@dv-admin/stores/auth";
	import { useRouter } from "vue-router";
	import { getApiErrorMessage, runWithoutErrorNotify } from "@dv-admin/utils/libs/axios";

	const router = useRouter();
	const { otpGlobalCode, otpGlobalCallback, otpGlobalCancelCallback } = storeToRefs(useGeneralStore());
	const { userData2Fa } = storeToRefs(useAuthStore());

	const isShow = defineModel<boolean>("isShow", { required: true, default: false });
	const isLoading = ref<boolean>(false);
	const errorMessage = ref<string>("");
	const isShaking = ref<boolean>(false);
	const otp = ref("");
	const isDisabledBtn = computed(() => otp.value.length !== 6);

	const triggerShake = () => {
		isShaking.value = false;
		void nextTick(() => {
			isShaking.value = true;
		});
	};

	const stopShake = () => {
		isShaking.value = false;
	};

	const resetModal = () => {
		isShow.value = false;
		otpGlobalCode.value = null;
		otpGlobalCallback.value = null;
		otpGlobalCancelCallback.value = null;
		otp.value = "";
		errorMessage.value = "";
		isShaking.value = false;
	};

	const handleSendForm = async () => {
		if (isLoading.value || isDisabledBtn.value) return;
		const cancelCallback = otpGlobalCancelCallback.value;
		otpGlobalCancelCallback.value = null;
		errorMessage.value = "";
		try {
			isLoading.value = true;
			await runWithoutErrorNotify(async () => {
				if (!otpGlobalCallback.value) return;
				otpGlobalCode.value = otp.value;
				await otpGlobalCallback.value();
			});
			resetModal();
		} catch (error: unknown) {
			otpGlobalCancelCallback.value = cancelCallback;
			errorMessage.value = getApiErrorMessage(error);
			triggerShake();
			console.error(error);
		} finally {
			isLoading.value = false;
		}
	};

	const handleCloseModal = () => {
		const cancelCallback = otpGlobalCancelCallback.value;
		resetModal();
		cancelCallback?.();
	};

	const goToProfile = async () => {
		handleCloseModal();
		await router.push({ name: "profile-personal-data" });
	};
</script>

<template>
	<ui-modal v-model="isShow" @close="handleCloseModal" width="500" padding="40">
		<form v-if="userData2Fa?.is_confirmed" class="form" @submit.prevent="handleSendForm">
			<div class="title">
				<span class="title__icon">
					<ui-icon name="lock" type="filled" size="md" />
				</span>
				<h3 class="global-title-h3">
					{{ $t("Two-factor authentication") }}
				</h3>
			</div>
			<div class="code">
				<totp-input
					v-model="otp"
					segmented
					size="md"
					:class="{ shaking: isShaking }"
					:disabled="isLoading"
					:error="errorMessage"
					@update:model-value="errorMessage = ''"
					@complete="handleSendForm"
					@animationend="stopShake"
				/>
			</div>
			<ui-button
				mode="neutral"
				size="xl"
				left-icon-name="check-circle"
				left-icon-color="#fff"
				:loading="isLoading"
				:disabled="isDisabledBtn"
				nativeType="submit"
			>
				{{ $t("Confirm") }}
			</ui-button>
		</form>
		<div v-else>
			<h3 class="global-title-h3">
				{{ $t("You don't have 2FA enabled") }}
			</h3>
			<p class="mt-16 mb-8">{{ $t("Go to your profile to enable 2FA") }}</p>
			<ui-link @click="goToProfile">
				{{ $t("Go to profile") }}
			</ui-link>
		</div>
	</ui-modal>
</template>

<style scoped lang="scss">
	.form {
		width: 100%;
		max-width: 100%;
		min-width: 0;
	}

	.title {
		display: flex;
		align-items: center;
		gap: 12px;

		&__icon {
			display: flex;
			flex-shrink: 0;
			align-items: center;
			justify-content: center;
			width: 36px;
			height: 36px;
			border-radius: 10px;
			background: $blue-light;
			color: $blue;
		}
	}

	.code {
		margin: 24px 0 32px;
	}

	.shaking {
		animation: otp-shake 0.45s cubic-bezier(0.36, 0.07, 0.19, 0.97);
	}

	@keyframes otp-shake {
		10%,
		90% {
			transform: translateX(-1px);
		}
		20%,
		80% {
			transform: translateX(2px);
		}
		30%,
		50%,
		70% {
			transform: translateX(-4px);
		}
		40%,
		60% {
			transform: translateX(4px);
		}
	}
</style>
