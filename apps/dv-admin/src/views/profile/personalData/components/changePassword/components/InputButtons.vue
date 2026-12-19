<script setup lang="ts">
	import { UiButton } from "@dv.net/ui-kit";

	defineProps<{
		currentStep: number;
		isLastStep: boolean;
		disabled: boolean;
		loading: boolean;
	}>();
	const emit = defineEmits<{ next: []; back: [] }>();
</script>

<template>
	<div class="flex flex-y-center">
		<ui-button v-if="isLastStep" type="tertiary" native-type="submit" size="sm" :disabled="disabled" :loading="loading">
			{{ $t("Save") }}
		</ui-button>
		<ui-button v-else type="tertiary" native-type="button" size="sm" :disabled="disabled" @click="emit('next')">
			{{ $t("Next") }}
		</ui-button>
		<ui-button type="tertiary" native-type="button" size="sm" :disabled="loading" @click="emit('back')">
			{{ $t(currentStep === 0 ? "Cancel.noun" : "Back") }}
		</ui-button>
	</div>
</template>
