<script setup lang="ts">
	import { UiButton, UiInput, UiSelect } from "@dv.net/ui-kit";
	import { computed, onBeforeUnmount, ref } from "vue";
	import { useI18n } from "vue-i18n";
	import type { IUiSelectOptions } from "@dv-admin/utils/types/general.ts";
	import { postApiProcessingRegisterOwner } from "@dv-admin/utils/services/auth.ts";
	import { getApiErrorMessage } from "@dv-admin/utils/libs/axios";
	import { getRegisterOwnerError } from "@dv-admin/utils/helpers/registerOwner.ts";

	const emit = defineEmits<{ registered: [] }>();

	const { t } = useI18n();

	const countWord = ref<string>("24");
	const words = ref<string[]>(Array(Number(countWord.value)).fill(""));
	const isShowWords = ref<boolean>(false);
	const isSubmitting = ref<boolean>(false);
	const error = ref<string>("");

	const options = computed<IUiSelectOptions[]>(() => [
		{ label: t("12-word phrase"), value: "12" },
		{ label: t("24-word phrase"), value: "24" }
	]);

	const resize = () => {
		words.value = Array.from({ length: Number(countWord.value) }, (_, index) => words.value[index] ?? "");
	};

	const clear = () => {
		words.value = words.value.map(() => "");
		error.value = "";
	};

	const handlePaste = (event: ClipboardEvent) => {
		const pasted = event.clipboardData?.getData("text")?.trim().split(/\s+/);
		if (!pasted || pasted.length < 2) return;
		event.preventDefault();
		if (pasted.length === 12 || pasted.length === 24) countWord.value = String(pasted.length);
		words.value = Array.from({ length: Number(countWord.value) }, (_, index) => pasted[index] ?? "");
	};

	const submit = async () => {
		if (isSubmitting.value) return;
		if (words.value.some((word) => !word.trim())) {
			error.value = t("Enter all the words");
			return;
		}
		error.value = "";
		isSubmitting.value = true;
		try {
			await postApiProcessingRegisterOwner({ mnemonic: words.value.map((word) => word.trim()).join(" ") });
			clear();
			emit("registered");
		} catch (err) {
			switch (getRegisterOwnerError(err)) {
				case "already-registered":
					clear();
					emit("registered");
					break;
				case "invalid-mnemonic":
					error.value = t("Incorrect mnemonic phrase");
					break;
				default:
					error.value = getApiErrorMessage(err);
			}
		} finally {
			isSubmitting.value = false;
		}
	};

	onBeforeUnmount(clear);
</script>

<template>
	<form class="import" @paste="handlePaste" @submit.prevent="submit">
		<p class="import__hint">{{ $t("Import seed phrase hint") }}</p>
		<div class="import__bar">
			<ui-select v-model="countWord" :options="options" @change="resize" />
			<div class="flex flex-y-center gap-8">
				<ui-button
					size="xl"
					type="secondary"
					native-type="button"
					:left-icon-name="isShowWords ? 'visibility-off' : 'visibility'"
					left-icon-size="md"
					@click="isShowWords = !isShowWords"
				>
					{{ $t(isShowWords ? "Hide" : "Show") }}
				</ui-button>
				<ui-button
					size="xl"
					type="secondary"
					native-type="button"
					left-icon-name="delete"
					left-icon-size="md"
					@click="clear"
				>
					{{ $t("Clear") }}
				</ui-button>
			</div>
		</div>
		<div class="import__words">
			<ui-input
				v-for="(_, index) in words"
				:key="index"
				v-model="words[index]"
				:type="isShowWords ? 'text' : 'password'"
				:error="Boolean(error) && !words[index].trim()"
				autocomplete="off"
				spellcheck="false"
				autocapitalize="off"
			>
				<template #prepend>
					<span class="import__word-index">{{ index + 1 }}.</span>
				</template>
			</ui-input>
		</div>
		<p v-if="error" class="import__error" role="alert">{{ error }}</p>
		<ui-button
			class="import__submit"
			size="xl"
			mode="neutral"
			native-type="submit"
			left-icon-name="check-circle"
			left-icon-size="md"
			:loading="isSubmitting"
		>
			{{ $t("Confirm") }}
		</ui-button>
	</form>
</template>

<style scoped lang="scss">
	.import {
		display: flex;
		flex-direction: column;
		gap: 24px;
		&__hint {
			font-size: 14px;
			line-height: 20px;
			color: $secondary;
		}
		&__bar {
			display: flex;
			align-items: center;
			justify-content: space-between;
			flex-wrap: wrap;
			gap: 16px;
			&:deep(.ui-select__wrapper) {
				width: 300px;
				max-width: 100%;
			}
		}
		&__words {
			display: grid;
			grid-template-columns: repeat(4, 1fr);
			gap: 12px;
			@media (max-width: 768px) {
				grid-template-columns: repeat(3, 1fr);
			}
			@media (max-width: 480px) {
				grid-template-columns: repeat(2, 1fr);
			}
		}
		&__word-index {
			font-size: 12px;
			color: $secondary;
		}
		&__error {
			margin-top: -12px;
			font-size: 14px;
			line-height: 20px;
			color: #f04438;
		}
		&__submit {
			align-self: flex-end;
		}
	}
</style>
