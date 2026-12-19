<script setup lang="ts">
	import { onMounted, ref, useId, useTemplateRef, watch } from "vue";

	const {
		segmented,
		size = "lg",
		placeholder,
		disabled,
		error
	} = defineProps<{
		segmented?: boolean;
		size?: "md" | "lg";
		placeholder?: string;
		disabled?: boolean;
		error?: string;
	}>();
	const code = defineModel<string>({ required: true });
	const emit = defineEmits<{ complete: [] }>();
	const input = useTemplateRef<HTMLInputElement>("input");
	const id = `totp-${useId()}`;
	const length = 6;
	const start = ref(0);
	const end = ref(0);

	const syncSelection = () => {
		if (!segmented || !input.value) return;
		start.value = Math.min(input.value.selectionStart ?? 0, length - 1);
		end.value = input.value.selectionEnd ?? 0;
	};

	const updateCode = () => {
		const field = input.value;
		if (!field || disabled) return;
		const digits = field.value.replace(/\D/g, "").slice(0, length);
		if (field.value !== digits) field.value = digits;
		syncSelection();
		if (code.value === digits) return;
		code.value = digits;
		if (digits.length === length) emit("complete");
	};

	const handlePaste = (event: ClipboardEvent) => {
		const field = input.value;
		if (!field || !event.clipboardData || disabled) return;
		event.preventDefault();
		const digits = event.clipboardData.getData("text").replace(/\D/g, "");
		if (!digits || digits.length > length) return;
		if (digits.length === length) {
			field.value = digits;
		} else {
			const from = field.selectionStart ?? 0;
			const to = field.selectionEnd ?? 0;
			const available = length - field.value.length + to - from;
			field.setRangeText(digits.slice(0, available), from, to, "end");
		}
		updateCode();
	};

	onMounted(() => {
		if (segmented) input.value?.focus();
	});

	watch(
		() => disabled,
		(loading) => {
			if (segmented && !loading && code.value) {
				input.value?.focus();
				input.value?.select();
			}
		},
		{ flush: "post" }
	);
</script>

<template>
	<div class="totp">
		<div :class="segmented ? ['digits', size, { invalid: error }] : ['ui-input', size, { 'is-disabled': disabled }]">
			<input
				:id="id"
				ref="input"
				:class="segmented ? 'digits__input' : 'ui-input__input'"
				:value="code"
				:disabled="disabled"
				:placeholder="placeholder"
				:aria-label="$t('6-digit 2FA code')"
				:aria-invalid="!!error"
				:aria-describedby="error ? id + '-error' : undefined"
				name="totp"
				type="text"
				dir="ltr"
				autocomplete="one-time-code"
				inputmode="numeric"
				pattern="[0-9]{6}"
				:maxlength="length"
				required
				@input="updateCode"
				@paste="handlePaste"
				@focus="syncSelection"
				@selectionchange="syncSelection"
			/>
			<template v-if="segmented">
				<span
					v-for="position in length"
					:key="position"
					class="digits__cell"
					:class="{ active: position > start && position <= Math.max(start + 1, end) }"
					aria-hidden="true"
					v-text="code[position - 1]"
				/>
			</template>
		</div>
		<p v-if="error" :id="id + '-error'" role="alert" class="error">{{ error }}</p>
	</div>
</template>

<style scoped lang="scss">
	.totp {
		min-width: 0;
		width: 100%;
	}

	.ui-input {
		&:focus-within {
			box-shadow: 0 0 0 1px var(--color-state-accent);
		}
		&__input {
			height: 100%;
		}
	}

	.digits {
		position: relative;
		container-type: inline-size;
		display: grid;
		grid-template-columns: repeat(6, minmax(0, 1fr));
		gap: 8px;
		width: 100%;
		max-width: 340px;
		direction: ltr;

		&__input {
			position: absolute;
			inset: 0;
			width: 100%;
			height: 100%;
			padding: 0;
			border: none;
			cursor: text;
			font: 16px monospace;
			letter-spacing: calc(100cqw / 6 - 1ch);
			background: transparent;
			color: transparent;
			caret-color: transparent;
			outline: none;
			-webkit-text-fill-color: transparent;

			&::selection {
				background: transparent;
			}

			&:autofill {
				opacity: 0;
			}
		}

		&__cell {
			display: grid;
			place-items: center;
			height: 44px;
			border-radius: 8px;
			box-shadow: 0 0 0 1px $grey;
			background: white;
			color: $black;
			font-size: 18px;
			font-variant-numeric: tabular-nums;
			pointer-events: none;
		}

		&.lg &__cell {
			height: 48px;
			font-size: 20px;
			font-weight: 500;
		}

		&:focus-within &__cell.active {
			box-shadow: 0 0 0 2px $blue;
		}

		&.invalid &__cell {
			box-shadow: 0 0 0 1px #dd4c1e;
		}

		&__input:disabled ~ &__cell {
			opacity: 0.6;
		}
	}

	.error {
		margin: 8px 0 0;
		color: #dd4c1e;
		font-size: 14px;
		line-height: 20px;
		overflow-wrap: anywhere;
	}
</style>
