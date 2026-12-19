<script setup lang="ts">
	import { UiButton, UiForm, UiFormItem, UiInput } from "@dv.net/ui-kit";
	import IconMailCode from "@dv-admin/components/icons/IconMailCode.vue";
	import { useAuthStore } from "@dv-admin/stores/auth";
	import { storeToRefs } from "pinia";
	import { computed, onMounted, onUnmounted, ref } from "vue";
	import type { IResetPasswordRequest } from "@dv-admin/utils/types/api/apiGo";
	import { useRouter } from "vue-router";
	import { useNotifications } from "@shared/utils/composables/useNotifications";
	import { useI18n } from "vue-i18n";
	import { postApiForgotPassword, postApiResetPassword } from "@dv-admin/utils/services/auth";
	import type { UiFormRules } from "@dv.net/ui-kit/dist/components/UiForm/types";

	const CODE_COOLDOWN_SEC = 60;

	const router = useRouter();
	const { notify } = useNotifications();
	const { t } = useI18n();
	const authStore = useAuthStore();
	const { isLoading, resetEmail } = storeToRefs(authStore);
	const { getResetPasswordCodeSentAt, markResetPasswordCodeSent, clearResetPasswordCodeSent } = authStore;

	const formRef = ref<HTMLFormElement | null>(null);
	const form = ref({
		code: "",
		password: "",
		password_confirmation: ""
	});
	const formError = ref<string>("");
	const isSending = ref(false);
	const secondsLeft = ref(0);

	let ticker = 0;

	const timerLabel = computed(() => {
		const minutes = Math.floor(secondsLeft.value / 60);
		const seconds = secondsLeft.value % 60;
		return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
	});

	const rulesForm = computed<UiFormRules>(() => {
		return {
			code: [{ validator: () => String(form.value.code).length === 6, message: t("Enter the code from email") }],
			password: [
				{
					validator: () => form.value.password.length >= 8,
					message: t("Minimum 8 characters")
				},
				{
					validator: () => form.value.password.length <= 32,
					message: t("Maximum 32 characters")
				}
			],
			password_confirmation: [
				{
					validator: () =>
						!!form.value.password_confirmation && form.value.password === form.value.password_confirmation,
					message: t("Passwords must match")
				}
			]
		};
	});

	const syncTimer = () => {
		const sentAt = getResetPasswordCodeSentAt();
		if (!sentAt) {
			secondsLeft.value = 0;
			return;
		}
		const left = Math.ceil(CODE_COOLDOWN_SEC - (Date.now() - sentAt) / 1000);
		secondsLeft.value = Math.max(left, 0);
	};

	const startTicker = () => {
		window.clearInterval(ticker);
		syncTimer();
		if (secondsLeft.value <= 0) return;
		ticker = window.setInterval(() => {
			syncTimer();
			if (secondsLeft.value <= 0) window.clearInterval(ticker);
		}, 250);
	};

	const clearResetState = () => {
		resetEmail.value = null;
		clearResetPasswordCodeSent();
	};

	const resendCode = async () => {
		if (!resetEmail.value || isSending.value || secondsLeft.value > 0) return;
		try {
			isSending.value = true;
			await postApiForgotPassword(resetEmail.value);
			markResetPasswordCodeSent();
			startTicker();
		} catch (error: any) {
			if (error?.response?.status === 429) {
				if (!getResetPasswordCodeSentAt()) markResetPasswordCodeSent();
				startTicker();
			}
		} finally {
			isSending.value = false;
		}
	};

	const handleSubmit = async () => {
		if (!formRef.value || !(await formRef.value.validate())) return;
		await postResetPassword({
			code: Number(form.value.code),
			password: form.value.password,
			password_confirmation: form.value.password_confirmation
		});
	};

	const postResetPassword = async (body: IResetPasswordRequest) => {
		try {
			isLoading.value = true;
			if (!resetEmail.value) {
				return await router.push({ name: "reset-password" });
			}
			await postApiResetPassword({ ...body, email: resetEmail.value });
			clearResetState();
			await router.push({ name: "sign-in" });
			notify(t("Password changed successfully. Log in to your account"), "success");
		} catch (error: any) {
			console.error(error);
		} finally {
			isLoading.value = false;
		}
	};

	onMounted(async () => {
		if (!resetEmail.value) {
			return await router.push({ name: "reset-password" });
		}
		if (!getResetPasswordCodeSentAt()) markResetPasswordCodeSent();
		startTicker();
	});

	onUnmounted(() => {
		window.clearInterval(ticker);
		clearResetState();
	});
</script>

<template>
	<ui-form
		ref="formRef"
		class="auth-form reset"
		method="post"
		:rules="rulesForm"
		:model="form"
		@submit.prevent="handleSubmit"
	>
		<input type="text" name="username" autocomplete="username" :value="resetEmail" readonly hidden />
		<div class="reset__notice">
			<icon-mail-code class="reset__notice-icon" />
			<p>{{ $t("Code sent to email") }}:</p>
			<strong>{{ resetEmail }}</strong>
		</div>

		<ui-form-item :error="formError" :label="$t('Code')" name="code">
			<ui-input
				v-model="form.code"
				name="one-time-code"
				autocomplete="one-time-code"
				:placeholder="$t('Enter the code from email')"
				size="lg"
				filled
			/>
		</ui-form-item>

		<ui-form-item :error="formError" :label="$t('Password')" name="password">
			<ui-input
				v-model="form.password"
				name="new-password"
				type="password"
				autocomplete="new-password"
				:placeholder="$t('Enter password')"
				size="lg"
				showPassword
				filled
			/>
		</ui-form-item>

		<ui-form-item :error="formError" :label="$t('Repeat password')" name="password_confirmation">
			<ui-input
				v-model="form.password_confirmation"
				name="new-password-confirmation"
				type="password"
				autocomplete="new-password"
				:placeholder="$t('Repeat password')"
				size="lg"
				showPassword
				filled
			/>
		</ui-form-item>

		<div class="reset__actions">
			<ui-button
				mode="neutral"
				native-type="submit"
				size="xxl"
				left-icon-name="done"
				left-icon-size="lg"
				:loading="isLoading"
			>
				{{ $t("Change password") }}
			</ui-button>
			<ui-button
				type="tertiary"
				size="xxl"
				native-type="button"
				left-icon-name="mail"
				left-icon-size="lg"
				:loading="isSending"
				:disabled="secondsLeft > 0"
				@click="resendCode"
			>
				{{ $t("Resend code") }}
				<span v-if="secondsLeft > 0">{{ timerLabel }}</span>
			</ui-button>
		</div>
	</ui-form>
</template>

<style scoped lang="scss">
	.reset {
		gap: 0;

		&__notice-icon {
			flex: 0 0 auto;
			color: #1d9de8;
		}

		&__notice {
			display: flex;
			align-items: center;
			gap: 8px;
			min-width: 0;
			margin-bottom: 12px;
			padding: 6px 20px 6px 12px;
			border-radius: 8px;
			background: $blue-opacity;
			color: $secondary;
			font-size: 16px;
			font-weight: 500;
			line-height: 20px;

			p {
				flex: 0 0 auto;
			}

			strong {
				min-width: 0;
				color: $blue;
				font-weight: 700;
				line-height: 32px;
				overflow-wrap: anywhere;
			}
		}

		&__actions {
			display: flex;
			flex-direction: column;
			gap: 12px;
			width: 100%;
		}
	}
</style>
