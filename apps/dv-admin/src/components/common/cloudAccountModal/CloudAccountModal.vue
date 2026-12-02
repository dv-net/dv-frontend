<script setup lang="ts">
	import { UiButton, UiForm, UiFormItem, UiInput, UiModal } from "@dv.net/ui-kit";
	import IconMailCode from "@dv-admin/components/icons/IconMailCode.vue";
	import { computed, onUnmounted, ref, watch } from "vue";
	import { useI18n } from "vue-i18n";
	import type { UiFormRules } from "@dv.net/ui-kit/dist/components/UiForm/types";
	import { EMAIL_REGEX } from "@shared/utils/constants/regex";
	import { useNotifications } from "@shared/utils/composables/useNotifications";
	import { useAuthStore } from "@dv-admin/stores/auth";
	import { getApiErrorMessage } from "@dv-admin/utils/libs/axios";
	import { postApiCloudAccountConfirm, postApiCloudAccountRequestCode } from "@dv-admin/utils/services/auth";

	const CODE_COOLDOWN_SEC = 60;

	const { t } = useI18n();
	const { notify } = useNotifications();
	const { getOwnerData } = useAuthStore();

	const isShow = defineModel<boolean>("isShow", { required: true, default: false });

	const emailFormRef = ref<HTMLFormElement | null>(null);
	const codeFormRef = ref<HTMLFormElement | null>(null);
	const step = ref<"email" | "code">("email");
	const email = ref("");
	const code = ref("");
	const codeError = ref("");
	const isSending = ref(false);
	const isConfirming = ref(false);
	const secondsLeft = ref(0);
	const codeSentAt = ref(0);

	let ticker = 0;

	const timerLabel = computed(() => {
		const minutes = Math.floor(secondsLeft.value / 60);
		const seconds = secondsLeft.value % 60;
		return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
	});

	const emailRules = computed<UiFormRules>(() => ({
		email: [{ validator: () => EMAIL_REGEX.test(email.value), message: t("Enter a valid email") }]
	}));

	const codeRules = computed<UiFormRules>(() => ({
		code: [{ validator: () => String(code.value).length === 6, message: t("Enter the code from email") }]
	}));

	const syncTimer = () => {
		if (!codeSentAt.value) {
			secondsLeft.value = 0;
			return;
		}
		const left = Math.ceil(CODE_COOLDOWN_SEC - (Date.now() - codeSentAt.value) / 1000);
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

	const markCodeSent = () => {
		codeSentAt.value = Date.now();
		startTicker();
	};

	const resetState = () => {
		window.clearInterval(ticker);
		step.value = "email";
		email.value = "";
		code.value = "";
		codeError.value = "";
		isSending.value = false;
		isConfirming.value = false;
		secondsLeft.value = 0;
		codeSentAt.value = 0;
	};

	const closeModal = () => {
		isShow.value = false;
		resetState();
	};

	const requestCode = async () => {
		if (isSending.value || secondsLeft.value > 0) return;
		codeError.value = "";
		try {
			isSending.value = true;
			await postApiCloudAccountRequestCode(email.value);
			markCodeSent();
			step.value = "code";
		} catch (error: any) {
			if (error?.response?.status === 429) {
				markCodeSent();
				step.value = "code";
			}
			console.error(error);
		} finally {
			isSending.value = false;
		}
	};

	const handleEmailSubmit = async () => {
		if (!emailFormRef.value || !(await emailFormRef.value.validate())) return;
		await requestCode();
	};

	const handleConfirm = async () => {
		if (!codeFormRef.value || !(await codeFormRef.value.validate()) || isConfirming.value) return;
		codeError.value = "";
		try {
			isConfirming.value = true;
			await postApiCloudAccountConfirm({ email: email.value, code: code.value });
			await getOwnerData();
			notify(t("Cloud account linked"), "success");
			closeModal();
		} catch (error: any) {
			codeError.value = getApiErrorMessage(error);
			console.error(error);
		} finally {
			isConfirming.value = false;
		}
	};

	watch(code, () => {
		codeError.value = "";
	});

	watch(isShow, (open) => {
		if (!open) resetState();
	});

	onUnmounted(() => {
		window.clearInterval(ticker);
	});
</script>

<template>
	<ui-modal v-model="isShow" width="480" padding="32" @close="closeModal">
		<div class="cloud-account-modal">
			<h3 class="cloud-account-modal__title global-title-h3">{{ $t("Link id.dv.net account") }}</h3>
			<p class="cloud-account-modal__text">
				{{ $t("Enter the email of your id.dv.net account to receive a confirmation code") }}
			</p>

			<ui-form
				v-if="step === 'email'"
				ref="emailFormRef"
				class="cloud-account-modal__form"
				:model="{ email }"
				:rules="emailRules"
				@submit.prevent="handleEmailSubmit"
			>
				<ui-form-item :label="$t('Email')" name="email">
					<ui-input
						v-model="email"
						type="email"
						autocomplete="email"
						:placeholder="$t('Enter email')"
						size="lg"
						filled
					/>
				</ui-form-item>
				<div class="cloud-account-modal__actions">
					<ui-button
						mode="neutral"
						native-type="submit"
						size="xxl"
						left-icon-name="mail"
						left-icon-size="lg"
						:loading="isSending"
					>
						{{ $t("Send code") }}
					</ui-button>
					<ui-button
						type="secondary"
						size="xxl"
						native-type="button"
						left-icon-name="close"
						left-icon-size="lg"
						@click="closeModal"
					>
						{{ $t("Cancel.verb") }}
					</ui-button>
				</div>
			</ui-form>

			<ui-form
				v-else
				ref="codeFormRef"
				class="cloud-account-modal__form"
				:model="{ code }"
				:rules="codeRules"
				@submit.prevent="handleConfirm"
			>
				<div class="cloud-account-modal__notice">
					<icon-mail-code class="cloud-account-modal__notice-icon" />
					<span>{{ $t("Code sent to email") }}:</span>
					<strong>{{ email }}</strong>
				</div>
				<ui-form-item :error="codeError" :label="$t('Code')" name="code">
					<ui-input
						v-model="code"
						name="one-time-code"
						autocomplete="one-time-code"
						:placeholder="$t('Enter the code')"
						size="lg"
						filled
					/>
				</ui-form-item>
				<div class="cloud-account-modal__actions">
					<ui-button
						mode="neutral"
						native-type="submit"
						size="xxl"
						left-icon-name="done"
						left-icon-size="lg"
						:loading="isConfirming"
					>
						{{ $t("Confirm") }}
					</ui-button>
					<ui-button
						type="tertiary"
						size="xxl"
						native-type="button"
						left-icon-name="mail"
						left-icon-size="lg"
						:loading="isSending"
						:disabled="secondsLeft > 0"
						@click="requestCode"
					>
						{{ $t("Resend code") }}
						<span v-if="secondsLeft > 0">{{ timerLabel }}</span>
					</ui-button>
				</div>
			</ui-form>
		</div>
	</ui-modal>
</template>

<style scoped lang="scss">
	.cloud-account-modal {
		display: flex;
		flex-direction: column;
		gap: 16px;

		&__title {
			margin: 0;
		}

		&__text {
			color: $secondary;
			font-size: 14px;
			font-weight: 400;
			line-height: 20px;
		}

		&__form {
			display: flex;
			flex-direction: column;
			width: 100%;
		}

		&__notice-icon {
			flex: 0 0 auto;
			color: #1d9de8;
		}

		&__notice {
			display: flex;
			flex-wrap: wrap;
			align-items: center;
			gap: 8px;
			margin-bottom: 12px;
			padding: 6px 20px 6px 12px;
			border-radius: 8px;
			background: $blue-opacity;
			color: $secondary;
			font-size: 14px;
			font-weight: 500;
			line-height: 20px;

			strong {
				min-width: 0;
				color: $blue;
				font-weight: 700;
				overflow-wrap: anywhere;
			}
		}

		&__actions {
			display: flex;
			flex-direction: column;
			gap: 12px;
			width: 100%;
			margin-top: 8px;

			.ui-button {
				width: 100%;
			}
		}
	}
</style>
