<script setup lang="ts">
	import { UiButton, UiCopyText, UiIcon, UiInput, UiSkeleton } from "@dv.net/ui-kit";
	import { computed, onBeforeUnmount, onMounted, ref, shallowRef, watch } from "vue";
	import { useI18n } from "vue-i18n";
	import { postApiProcessingOwnerMnemonic, postApiProcessingRegisterOwner } from "@dv-admin/utils/services/auth.ts";
	import { getApiErrorMessage } from "@dv-admin/utils/libs/axios";
	import type { IOwnerMnemonicResponse } from "@dv-admin/utils/types/api/apiGo.ts";
	import { useMnemonicCountdown } from "@dv-admin/views/confirmationMnemonics/composables/useMnemonicCountdown.ts";
	import { getRegisterOwnerError } from "@dv-admin/utils/helpers/registerOwner.ts";
	type TStep = "phrase" | "check";
	type TInvalidReason = "expired" | "reset";

	const emit = defineEmits<{ registered: [] }>();

	const { t, locale } = useI18n();

	const phrase = shallowRef<IOwnerMnemonicResponse | null>(null);
	const step = ref<TStep>("phrase");
	const checkWords = ref<string[]>([]);
	const isShowWords = ref<boolean>(false);
	const isLoading = ref<boolean>(false);
	const isSubmitting = ref<boolean>(false);
	const loadError = ref<string>("");
	const checkError = ref<string>("");
	const invalidReason = ref<TInvalidReason | null>(null);
	const { isExpired, formattedTime } = useMnemonicCountdown(() => phrase.value?.expires_at);

	const checkPositionsText = computed<string>(() =>
		new Intl.ListFormat(locale.value, { type: "conjunction" }).format(
			(phrase.value?.check_positions ?? []).map(String)
		)
	);

	const wipe = () => {
		phrase.value = null;
		checkWords.value = [];
		checkError.value = "";
		isShowWords.value = false;
		step.value = "phrase";
	};

	const invalidate = (reason: TInvalidReason) => {
		wipe();
		invalidReason.value = reason;
	};

	const generate = async () => {
		wipe();
		isLoading.value = true;
		loadError.value = "";
		try {
			const data = await postApiProcessingOwnerMnemonic();
			phrase.value = data;
			checkWords.value = data.check_positions.map(() => "");
			invalidReason.value = null;
		} catch (error) {
			if (getRegisterOwnerError(error) === "already-registered") {
				emit("registered");
				return;
			}
			loadError.value = getApiErrorMessage(error);
		} finally {
			isLoading.value = false;
		}
	};

	const goToCheck = () => {
		isShowWords.value = false;
		step.value = "check";
	};

	const goBackToPhrase = () => {
		checkWords.value = checkWords.value.map(() => "");
		checkError.value = "";
		step.value = "phrase";
	};

	const submit = async () => {
		if (!phrase.value || isSubmitting.value) return;
		if (checkWords.value.some((word) => !word.trim())) {
			checkError.value = t("Enter all the words");
			return;
		}
		const { check_positions } = phrase.value;
		checkError.value = "";
		isSubmitting.value = true;
		try {
			await postApiProcessingRegisterOwner({
				check_words: check_positions.map((position, index) => ({ position, word: checkWords.value[index].trim() }))
			});
			wipe();
			emit("registered");
		} catch (error) {
			switch (getRegisterOwnerError(error)) {
				case "already-registered":
					wipe();
					emit("registered");
					break;
				case "wrong-words":
					checkWords.value = checkWords.value.map(() => "");
					checkError.value = t("The words do not match, check your record and try again");
					break;
				case "phrase-reset":
					invalidate("reset");
					break;
				default:
					checkError.value = getApiErrorMessage(error);
			}
		} finally {
			isSubmitting.value = false;
		}
	};

	watch(isExpired, (value) => value && invalidate("expired"));

	onMounted(generate);
	onBeforeUnmount(wipe);
</script>

<template>
	<section class="generated">
		<ui-skeleton v-if="isLoading" :rows="6" :row-height="48" :rows-gap="12" :item-border-radius="12" />

		<div v-else-if="loadError" class="notice notice--error" role="alert">
			<div class="notice__head">
				<ui-icon name="error" type="filled" color="#f04438" />
				<span>{{ $t("Failed to generate the seed phrase") }}</span>
			</div>
			<span class="notice__text">{{ loadError }}</span>
			<ui-button
				class="notice__action"
				size="xl"
				type="secondary"
				left-icon-name="sync-alt"
				left-icon-size="md"
				@click="generate"
			>
				{{ $t("Try again") }}
			</ui-button>
		</div>

		<div v-else-if="!phrase" class="notice notice--warning" role="alert">
			<div class="notice__head">
				<ui-icon name="error" type="filled" color="#ff9e00" />
				<span>{{ $t(invalidReason === "expired" ? "The phrase has expired" : "The phrase has been reset") }}</span>
			</div>
			<span class="notice__text">{{ $t("Seed phrase invalidated notice") }}</span>
			<ui-button
				class="notice__action"
				size="xl"
				mode="neutral"
				left-icon-name="autorenew 1"
				left-icon-size="md"
				@click="generate"
			>
				{{ $t("Generate new phrase") }}
			</ui-button>
		</div>

		<template v-else>
			<div class="generated__bar">
				<span class="generated__timer" role="timer">
					{{ $t("Phrase is valid for") }}
					<time class="generated__time">{{ formattedTime }}</time>
				</span>
				<div v-if="step === 'phrase'" class="flex flex-y-center gap-8">
					<ui-button
						size="xl"
						type="secondary"
						:left-icon-name="isShowWords ? 'visibility-off' : 'visibility'"
						left-icon-size="md"
						@click="isShowWords = !isShowWords"
					>
						{{ $t(isShowWords ? "Hide" : "Show") }}
					</ui-button>
					<ui-copy-text class="generated__copy" size-icon="md" :copied-text="phrase.words.join(' ')">
						<template #append>{{ $t("Copy") }}</template>
					</ui-copy-text>
				</div>
			</div>

			<template v-if="step === 'phrase'">
				<p class="generated__hint">{{ $t("Seed phrase write down hint") }}</p>
				<div class="generated__words">
					<ui-input
						v-for="(word, index) in phrase.words"
						:key="index"
						:model-value="word"
						:type="isShowWords ? 'text' : 'password'"
						readonly
						class="generated__word"
					>
						<template #prepend>
							<span class="generated__word-index">{{ index + 1 }}.</span>
						</template>
					</ui-input>
				</div>
				<div class="generated__actions">
					<ui-button size="xl" type="secondary" left-icon-name="autorenew 1" left-icon-size="md" @click="generate">
						{{ $t("Generate new phrase") }}
					</ui-button>
					<ui-button size="xl" mode="neutral" left-icon-name="done" left-icon-size="md" @click="goToCheck">
						{{ $t("I have written it down") }}
					</ui-button>
				</div>
			</template>

			<form v-else class="generated__check" @submit.prevent="submit">
				<p class="generated__hint">{{ $t("Enter the words at positions {positions} from your record", { positions: checkPositionsText }) }}</p>
				<div class="generated__check-inputs">
					<ui-input
						v-for="(position, index) in phrase.check_positions"
						:key="position"
						v-model="checkWords[index]"
						:label="$t('Word #{number}', { number: position })"
						:error="Boolean(checkError)"
						autocomplete="off"
						size="xl"
						spellcheck="false"
						autocapitalize="off"
					/>
				</div>
				<p v-if="checkError" class="generated__error" role="alert">{{ checkError }}</p>
				<div class="generated__actions">
					<ui-button
						size="xl"
						type="secondary"
						native-type="button"
						left-icon-name="arrow-back"
						left-icon-size="md"
						@click="goBackToPhrase"
					>
						{{ $t("Back") }}
					</ui-button>
					<ui-button
						size="xl"
						mode="neutral"
						native-type="submit"
						left-icon-name="check-circle"
						left-icon-size="md"
						:loading="isSubmitting"
					>
						{{ $t("Confirm") }}
					</ui-button>
				</div>
			</form>
		</template>
	</section>
</template>

<style scoped lang="scss">
	.generated {
		display: flex;
		flex-direction: column;
		gap: 24px;
		&__bar {
			display: flex;
			align-items: center;
			justify-content: space-between;
			flex-wrap: wrap;
			gap: 16px;
		}
		&__timer {
			font-size: 14px;
			line-height: 20px;
			color: $secondary;
		}
		&__time {
			font-weight: 600;
			color: $black;
			font-variant-numeric: tabular-nums;
		}
		&__hint {
			font-size: 14px;
			line-height: 20px;
			color: $secondary;
		}
		&__copy {
			gap: 8px;
			height: 44px;
			padding: 0 16px;
			border-radius: 8px;
			background-color: var(--color-state-secondary);
			color: var(--color-text-primary);
			font-family: inherit;
			font-size: 14px;
			font-weight: 500;
			white-space: nowrap;
			transition: var(--transition);
			&:hover {
				background-color: var(--color-state-secondary-hover);
			}
			&:active,
			&:focus-visible {
				background-color: var(--color-state-secondary-pressed);
			}
			&:deep(.ui-icon:hover) {
				scale: none;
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
		&__check {
			display: flex;
			flex-direction: column;
			gap: 24px;
			&-inputs {
				display: grid;
				grid-template-columns: repeat(3, 1fr);
				gap: 12px;
				@media (max-width: 480px) {
					grid-template-columns: 1fr;
				}
			}
		}
		&__error {
			margin-top: -12px;
			font-size: 14px;
			line-height: 20px;
			color: #f04438;
		}
		&__actions {
			display: flex;
			align-items: center;
			justify-content: space-between;
			flex-wrap: wrap;
			gap: 12px;
		}
	}
	.notice {
		display: flex;
		flex-direction: column;
		gap: 8px;
		padding: 16px;
		border-radius: 12px;
		border: 1px solid;
		font-size: 14px;
		line-height: 20px;
		color: $black;
		animation: notice-in 0.25s ease-out;
		&--warning {
			border-color: #ff9e00;
			background-color: #fff3e0;
		}
		&--error {
			border-color: #f04438;
			background-color: #fef3f2;
		}
		&__head {
			display: flex;
			align-items: center;
			gap: 4px;
			font-weight: 500;
		}
		&__action {
			align-self: flex-start;
			margin-top: 8px;
		}
	}
	@keyframes notice-in {
		from {
			opacity: 0;
			transform: translateY(-4px);
		}
	}
</style>
