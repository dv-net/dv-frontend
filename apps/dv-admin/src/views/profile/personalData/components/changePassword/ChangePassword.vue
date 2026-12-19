<script setup lang="ts">
	import { UiIconButton, UiModal } from "@dv.net/ui-kit";
	import { storeToRefs } from "pinia";
	import { computed, ref, useTemplateRef, watch } from "vue";
	import { useI18n } from "vue-i18n";
	import GlobalInput from "@dv-admin/components/ui/globalInput/GlobalInput.vue";
	import { useAuthStore } from "@dv-admin/stores/auth";
	import { postApiUserChangePassword } from "@dv-admin/utils/services/auth";
	import type { IChangePasswordRequest } from "@dv-admin/utils/types/api/apiGo";
	import { useNotifications } from "@shared/utils/composables/useNotifications";
	import InputButtons from "./components/InputButtons.vue";

	const { t } = useI18n();
	const { notify } = useNotifications();
	const { user } = storeToRefs(useAuthStore());

	const steps = [
		{
			name: "password_old",
			label: "Current Password",
			hint: "Confirm your current password",
			autocomplete: "current-password"
		},
		{ name: "password_new", label: "New password", hint: "Create a new password", autocomplete: "new-password" },
		{
			name: "password_confirmation",
			label: "Confirm new password",
			hint: "Confirm your new password",
			autocomplete: "new-password"
		}
	] as const;
	const minLength = 8;
	const form = useTemplateRef<HTMLFormElement>("form");
	const isEditPassword = ref(false);
	const isLoading = ref(false);
	const currentStep = ref(0);
	const showPassword = ref(false);
	const touched = ref(false);
	const passwords = ref<IChangePasswordRequest>({
		password_old: "",
		password_new: "",
		password_confirmation: ""
	});

	const step = computed(() => steps[currentStep.value]);
	const isLastStep = computed(() => currentStep.value === steps.length - 1);
	const error = computed(() => {
		const value = passwords.value[step.value.name];
		if (isLastStep.value && value !== passwords.value.password_new) return t("Passwords must match");
		return value.length < minLength ? t("The password must be at least 8 characters long") : "";
	});

	const close = () => {
		isEditPassword.value = false;
		currentStep.value = 0;
		touched.value = false;
		showPassword.value = false;
		passwords.value.password_old = "";
		passwords.value.password_new = "";
		passwords.value.password_confirmation = "";
	};

	const back = () => {
		if (isLoading.value) return;
		if (currentStep.value === 0) close();
		else currentStep.value--;
	};

	const next = () => {
		if (isLoading.value || isLastStep.value) return;
		if (error.value) {
			touched.value = true;
			return;
		}
		currentStep.value++;
	};

	const handleEnter = (event: KeyboardEvent) => {
		if (event.isComposing) return;
		if (isLastStep.value) {
			touched.value = true;
			return;
		}
		event.preventDefault();
		next();
	};

	const handleChangePassword = async () => {
		if (isLoading.value || !isLastStep.value || error.value) return;
		try {
			isLoading.value = true;
			await postApiUserChangePassword({ ...passwords.value });
			close();
			notify(t("Password changed"), "success");
		} catch {
			// The API interceptor displays the error. Keep the form open for a retry.
		} finally {
			isLoading.value = false;
		}
	};

	watch(
		[form, currentStep],
		() => {
			showPassword.value = false;
			touched.value = false;
			const field = form.value?.elements.namedItem(step.value.name);
			if (field instanceof HTMLInputElement) field.focus();
		},
		{ flush: "post" }
	);
</script>

<template>
	<div class="px-24 pb-24">
		<global-input title="Password">
			<div class="password-preview">
				<span aria-hidden="true">••••••••••••••••</span>
				<button
					type="button"
					class="ui-link mode-primary size-lg"
					:aria-label="$t('Change password')"
					:disabled="isLoading"
					@click.stop="isEditPassword = true"
				>
					{{ $t("Change") }}
				</button>
			</div>
		</global-input>
	</div>

	<ui-modal
		v-model="isEditPassword"
		@close="close"
		:isShowBtnClose="false"
		padding="12"
		width="672"
		popperClass="password-change-modal"
	>
		<form
			ref="form"
			name="change-password"
			method="post"
			:aria-label="$t('Change password')"
			:aria-busy="isLoading"
			@submit.prevent="handleChangePassword"
		>
			<input type="text" name="username" autocomplete="username" :value="user?.email" readonly hidden />
			<div
				v-for="(field, index) in steps"
				v-show="currentStep === index"
				:key="field.name"
				class="ui-input xl is-inside"
				:class="{ 'not-empty': passwords[field.name] }"
			>
				<label class="ui-input__inner" :for="field.name">
					<span class="ui-input__label">{{ $t(field.label) }}</span>
					<input
						:id="field.name"
						v-model.trim="passwords[field.name]"
						class="ui-input__input"
						:name="field.name"
						:type="currentStep === index && showPassword ? 'text' : 'password'"
						:autocomplete="field.autocomplete"
						:minlength="minLength"
						:readonly="isLoading"
						:aria-invalid="currentStep === index && touched && !!error"
						:aria-describedby="
							currentStep === index ? (touched && error ? 'password-error' : 'password-hint') : undefined
						"
						required
						@blur="touched = true"
						@keydown.enter="handleEnter"
					/>
				</label>
				<div v-if="currentStep === index" class="ui-input__append">
					<ui-icon-button
						v-if="passwords[field.name]"
						:disabled="isLoading"
						no-size
						size="sm"
						:icon-name="showPassword ? 'visibility' : 'visibility-off'"
						icon-color="var(--color-icon-secondary)"
						:aria-label="$t(showPassword ? 'Hide' : 'Show')"
						:aria-controls="field.name"
						@click="showPassword = !showPassword"
					/>
					<input-buttons
						:current-step="currentStep"
						:is-last-step="isLastStep"
						:disabled="!!error"
						:loading="isLoading"
						@next="next"
						@back="back"
					/>
				</div>
			</div>
			<div v-if="touched && error" id="password-error" role="alert" class="password-change-modal__error">
				{{ error }}
			</div>
		</form>
		<div id="password-hint" class="password-change-modal__badge">{{ $t(step.hint) }}</div>
	</ui-modal>
</template>

<style scoped lang="scss">
	.password-preview {
		display: flex;
		align-items: center;
		justify-content: space-between;
		height: 52px;
		padding: 0 12px;
		border: 1px solid $grey;
		border-radius: 8px;
		font-size: 14px;
	}

	.ui-input {
		&__inner {
			min-width: 0;
			cursor: text;
		}
		&:focus-within {
			box-shadow: 0 0 0 1px var(--color-state-accent);
			.ui-input__label {
				font-size: 10px;
				line-height: 12px;
				color: var(--color-text-accent);
				transform: translateY(0);
			}
		}
	}
</style>
