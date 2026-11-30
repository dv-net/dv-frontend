<script setup lang="ts">
	import { UiButton, UiForm, UiFormItem, UiInput } from "@dv.net/ui-kit";
	import IconMailCode from "@dv-admin/components/icons/IconMailCode.vue";
	import { computed, onMounted, onUnmounted, ref } from "vue";
	import { storeToRefs } from "pinia";
	import { useRouter } from "vue-router";
	import { useI18n } from "vue-i18n";
	import type { UiFormRules } from "@dv.net/ui-kit/dist/components/UiForm/types";
	import { useAuthStore } from "@dv-admin/stores/auth";
	import { postApiPasswordExpiredChange, postApiPasswordExpiredSendCode } from "@dv-admin/utils/services/auth";

	const CODE_COOLDOWN_SEC = 60;

	const router = useRouter();
	const { t } = useI18n();
	const authStore = useAuthStore();
	const { isLoading } = storeToRefs(authStore);
	const {
		getPasswordChangeEmail,
		getPasswordChangeCodeSentAt,
		markPasswordChangeCodeSent,
		clearPasswordChange,
		setToken
	} = authStore;

	const formRef = ref<HTMLFormElement | null>(null);
	const email = ref("");
	const isSending = ref(false);
	const secondsLeft = ref(0);
	const form = ref({
		code: "",
		password: "",
		password_confirmation: ""
	});

	let ticker = 0;

	const timerLabel = computed(() => {
		const minutes = Math.floor(secondsLeft.value / 60);
		const seconds = secondsLeft.value % 60;
		return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
	});

	const rulesForm = computed<UiFormRules>(() => ({
		code: [{ validator: () => /^\d{6,}$/.test(form.value.code), message: t("Enter the code from email") }],
		password: [
			{ validator: () => form.value.password.length >= 8, message: t("Minimum 8 characters") },
			{ validator: () => form.value.password.length <= 32, message: t("Maximum 32 characters") }
		],
		password_confirmation: [
			{
				validator: () =>
					!!form.value.password_confirmation && form.value.password === form.value.password_confirmation,
				message: t("Passwords must match")
			}
		]
	}));

	const syncTimer = () => {
		const sentAt = getPasswordChangeCodeSentAt();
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

	const leaveToSignIn = async () => {
		clearPasswordChange();
		await router.push({ name: "sign-in" });
	};

	const sendCode = async () => {
		if (isSending.value || secondsLeft.value > 0) return;
		try {
			isSending.value = true;
			await postApiPasswordExpiredSendCode();
			markPasswordChangeCodeSent();
			startTicker();
		} catch (error: any) {
			if (error?.response?.status === 401) {
				await leaveToSignIn();
				return;
			}
			if (error?.response?.status === 429) {
				if (!getPasswordChangeCodeSentAt()) markPasswordChangeCodeSent();
				startTicker();
			}
		} finally {
			isSending.value = false;
		}
	};

	const handleSubmit = async () => {
		if (!formRef.value || !(await formRef.value.validate()) || isLoading.value) return;
		try {
			isLoading.value = true;
			const result = await postApiPasswordExpiredChange({
				code: Number(form.value.code),
				password: form.value.password,
				password_confirmation: form.value.password_confirmation
			});
			clearPasswordChange();
			setToken(result.token);
			await router.push({ name: "password-updated" });
		} catch (error: any) {
			if (error?.response?.status === 401) await leaveToSignIn();
		} finally {
			isLoading.value = false;
		}
	};

	onMounted(async () => {
		const savedEmail = getPasswordChangeEmail();
		if (!savedEmail) {
			await router.replace({ name: "sign-in" });
			return;
		}
		email.value = savedEmail;
		if (getPasswordChangeCodeSentAt()) {
			startTicker();
			return;
		}
		await sendCode();
	});

	onUnmounted(() => {
		window.clearInterval(ticker);
	});
</script>

<template>
	<ui-form ref="formRef" class="auth-form expired" :model="form" :rules="rulesForm" @submit.prevent="handleSubmit">
		<input class="visually-hidden" type="email" name="username" autocomplete="username" :value="email" readonly tabindex="-1" />

		<div class="expired__fields">
			<div class="expired__notice">
				<icon-mail-code class="expired__notice-icon" />
				<p>{{ $t("Code sent to email") }}:</p>
				<strong>{{ email }}</strong>
			</div>

			<div class="expired__inputs">
				<ui-form-item :label="$t('Code from the email')" name="code">
					<ui-input
						v-model="form.code"
						name="one-time-code"
						autocomplete="one-time-code"
						:placeholder="$t('Enter the code')"
						size="lg"
						filled
					/>
				</ui-form-item>

				<ui-form-item :label="$t('Password')" name="password">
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

				<ui-form-item :label="$t('Repeat password')" name="password_confirmation">
					<ui-input
						v-model="form.password_confirmation"
						name="new-password-confirmation"
						type="password"
						autocomplete="new-password"
						:placeholder="$t('Enter password')"
						size="lg"
						showPassword
						filled
					/>
				</ui-form-item>
			</div>
		</div>

		<div class="expired__actions">
			<div class="expired__row">
				<ui-button mode="neutral" native-type="submit" size="xxl" left-icon-name="done" left-icon-size="lg" :loading="isLoading">
					{{ $t("Change password") }}
				</ui-button>
				<ui-button
					type="outline"
					mode="neutral"
					size="xxl"
					native-type="button"
					left-icon-name="logout"
					left-icon-size="lg"
					:disabled="isLoading"
					@click="leaveToSignIn"
				>
					{{ $t("Log in to account") }}
				</ui-button>
			</div>
			<ui-button
				type="tertiary"
				size="xxl"
				native-type="button"
				left-icon-name="mail"
				left-icon-size="lg"
				:loading="isSending"
				:disabled="secondsLeft > 0"
				@click="sendCode"
			>
				{{ $t("Send the link again") }}
				<span v-if="secondsLeft > 0">{{ timerLabel }}</span>
			</ui-button>
		</div>
	</ui-form>
</template>

<style scoped lang="scss">
	.expired {
		position: relative;
		gap: 10px;

		&__fields,
		&__inputs,
		&__actions {
			display: flex;
			flex-direction: column;
			width: 100%;
		}

		&__fields {
			gap: 12px;
		}

		&__notice-icon {
			flex: 0 0 auto;
			color: #1d9de8;
		}

		&__notice {
			display: flex;
			align-items: center;
			gap: 8px;
			min-width: 0;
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
			gap: 12px;
		}

		&__row {
			display: flex;
			gap: 12px;
			width: 100%;
		}
	}

	.expired.auth-form .expired__row :deep(.ui-button) {
		flex: 1;
		width: auto;
		min-width: 0;
	}

	.visually-hidden {
		position: absolute;
		width: 1px;
		height: 1px;
		padding: 0;
		margin: -1px;
		overflow: hidden;
		clip: rect(0, 0, 0, 0);
		white-space: nowrap;
		border: 0;
	}

	@media (max-width: 520px) {
		.expired__row {
			flex-direction: column;
		}
	}
</style>
