<script setup lang="ts">
	import { computed, onMounted, ref } from "vue";
	import { UiLink } from "@dv.net/ui-kit";
	import type { TFormErrorType } from "@pay-shared/utils/types/payerForm";
	import { FORM_ERROR_CLOSED_TYPES, FORM_ERROR_CONTENT } from "@pay-shared/utils/constants/payerForm";

	const { type, returnUrl = null } = defineProps<{
		type: TFormErrorType;
		returnUrl?: string | null;
	}>();

	const isClosedInvoice = computed<boolean>(() => FORM_ERROR_CLOSED_TYPES.includes(type));
	const content = computed(() => FORM_ERROR_CONTENT[type]);

	const errorImgSrc = ref<string>("");

	onMounted(() => {
		void import("@pay-shared/assets/images/error.webp").then((module) => {
			errorImgSrc.value = module.default;
		});
	});
</script>

<template>
	<div class="screen">
		<div class="error">
			<div class="error__img">
				<img v-if="errorImgSrc" :src="errorImgSrc" alt="" />
			</div>
			<div class="content">
				<h3 class="content__title">{{ $t(content.title) }}</h3>
				<p class="content__text">{{ $t(content.message) }}</p>
				<template v-if="isClosedInvoice">
					<ui-link v-if="returnUrl" :href="returnUrl">
						{{ $t("Return to store") }}
					</ui-link>
				</template>
				<ui-link v-else href="https://dv.net/#support" target="_blank">
					{{ $t("Helpdesk") }}
				</ui-link>
			</div>
		</div>
	</div>
</template>

<style scoped lang="scss">
	.screen {
		display: flex;
		flex-direction: column;
		.error {
			display: flex;
			flex-direction: column;
			gap: 24px;
			padding: 24px;
			border-radius: 16px;
			background-color: $form-background;
			&__img {
				@extend .center;
				border-radius: 12px;
				background: $main-background;
			}
			.content {
				display: flex;
				flex-direction: column;
				gap: 16px;
				&__title {
					font-size: 18px;
				}
				&__text {
					color: $main-text-grey-color;
					font-size: 14px;
					font-weight: 400;
				}
			}
		}
	}
</style>
