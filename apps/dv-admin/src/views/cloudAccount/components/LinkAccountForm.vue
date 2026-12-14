<script setup lang="ts">
	import { UiButton, UiForm, UiFormItem, UiInput } from "@dv.net/ui-kit";
	import IconMailCode from "@dv-admin/components/icons/IconMailCode.vue";
	import IconLogo from "@dv-admin/components/icons/IconLogo.vue";
	import { computed, onUnmounted, ref, watch } from "vue";
	import { useI18n } from "vue-i18n";
	import { useRouter } from "vue-router";
	import type { UiFormRules } from "@dv.net/ui-kit/dist/components/UiForm/types";
	import { EMAIL_REGEX } from "@shared/utils/constants/regex";
	import { useAuthStore } from "@dv-admin/stores/auth";
	import { getApiErrorMessage } from "@dv-admin/utils/libs/axios";
	import { postApiCloudAccountConfirm, postApiCloudAccountRequestCode } from "@dv-admin/utils/services/auth";

	const CODE_COOLDOWN_SEC = 60;

	const { t } = useI18n();
	const router = useRouter();
	const { getOwnerData } = useAuthStore();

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

	const currentStep = computed<number>(() => (step.value === "email" ? 1 : 2));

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

	const leavePage = () => {
		if (typeof window.history.state?.back === "string") router.back();
		else router.push({ name: "dashboard" });
	};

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

	onUnmounted(() => {
		window.clearInterval(ticker);
	});
</script>

<template>
	<section class="card">
		<div class="card__head">
			<icon-logo class="card__logo" />
			<span class="card__step">
				{{ $t("Step") }} {{ $t("{current} of {total}", { current: currentStep, total: 2 }) }}
			</span>
		</div>

		<div class="card__progress">
			<span v-for="item in 2" :key="item" class="card__progress-item" :class="{ active: item <= currentStep }" />
		</div>

		<div class="card__intro">
			<h2 class="global-title-h3">{{ $t("Link id.dv.net account") }}</h2>
			<p class="card__text">
				{{ $t("Enter the email of your id.dv.net account to receive a confirmation code") }}
			</p>
		</div>

		<transition name="step" mode="out-in">
			<ui-form
				v-if="step === 'email'"
				key="email"
				ref="emailFormRef"
				class="card__form"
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
				<div class="card__actions">
					<ui-button
						mode="neutral"
						native-type="submit"
						size="xl"
						left-icon-name="mail"
						left-icon-size="lg"
						:loading="isSending"
					>
						{{ $t("Send code") }}
					</ui-button>
					<ui-button
						type="secondary"
						size="xl"
						native-type="button"
						left-icon-name="close"
						left-icon-size="lg"
						@click="leavePage"
					>
						{{ $t("Cancel.verb") }}
					</ui-button>
				</div>
			</ui-form>

			<ui-form
				v-else
				key="code"
				ref="codeFormRef"
				class="card__form"
				:model="{ code }"
				:rules="codeRules"
				@submit.prevent="handleConfirm"
			>
				<div class="card__notice">
					<icon-mail-code class="card__notice-icon" />
					<span>{{ $t("Code sent to email") }}:</span>
					<strong>{{ email }}</strong>
				</div>
				<ui-form-item :error="codeError" :label="$t('Code')" name="code">
					<ui-input
						v-model="code"
						name="one-time-code"
						autocomplete="one-time-code"
						inputmode="numeric"
						:placeholder="$t('Enter the code')"
						size="lg"
						filled
					/>
				</ui-form-item>
				<div class="card__actions">
					<ui-button
						mode="neutral"
						native-type="submit"
						size="xl"
						left-icon-name="done"
						left-icon-size="lg"
						:loading="isConfirming"
					>
						{{ $t("Confirm") }}
					</ui-button>
					<ui-button
						type="tertiary"
						size="xl"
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
		</transition>
	</section>
</template>

<style scoped lang="scss">
	.card {
		display: flex;
		flex-direction: column;
		gap: 24px;
		width: 100%;
		max-width: 520px;
		padding: 32px;
		border: 1px solid $grey;
		border-radius: 20px;
		background-color: $white;
		box-shadow: 0 4px 24px rgba(48, 51, 69, 0.06);

		@media (max-width: 768px) {
			padding: 24px 16px;
		}

		&__head {
			display: flex;
			align-items: center;
			justify-content: space-between;
			gap: 16px;
		}

		&__logo {
			width: 82px;
			height: 24px;
		}

		&__step {
			padding: 4px 10px;
			border-radius: 100px;
			background-color: $blue-opacity;
			color: $secondary;
			font-size: 12px;
			font-weight: 500;
			line-height: 16px;
		}

		&__progress {
			display: grid;
			grid-template-columns: 1fr 1fr;
			gap: 8px;
		}

		&__progress-item {
			height: 4px;
			border-radius: 4px;
			background-color: $grey;
			transition: background-color 0.3s ease;

			&.active {
				background-color: $blue;
			}
		}

		&__intro {
			display: flex;
			flex-direction: column;
			gap: 8px;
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

	.step-enter-active,
	.step-leave-active {
		transition:
			opacity 0.2s ease,
			transform 0.2s ease;
	}

	.step-enter-from {
		opacity: 0;
		transform: translateX(12px);
	}

	.step-leave-to {
		opacity: 0;
		transform: translateX(-12px);
	}

	@media (prefers-reduced-motion: reduce) {
		.step-enter-active,
		.step-leave-active,
		.card__progress-item {
			transition: none;
		}
	}
</style>
