<script setup lang="ts">
	import Breadcrumbs from "@dv-admin/components/ui/breadcrumbs/Breadcrumbs.vue";
	import { computed, ref, watch } from "vue";
	import RowConnectTelegram from "@dv-admin/views/profile/telegram/components/RowConnectTelegram.vue";
	import { UiCopyText, UiIcon, UiLink, UiSkeleton } from "@dv.net/ui-kit/dist";
	import QrcodeVue from "qrcode.vue";
	import type { IUserTgLinkResponse } from "@dv-admin/utils/types/api/apiGo";
	import { postApiUserTgLink } from "@dv-admin/utils/services/auth";
	import { storeToRefs } from "pinia";
	import { useAuthStore } from "@dv-admin/stores/auth";
	import { useRouter } from "vue-router";
	import { itemsTelegram, advantagesCardsTelegram } from "@dv-admin/utils/constants/profile";
	import { UiButton } from "@dv.net/ui-kit";
	import { getSafeUrl, openExternal } from "@shared/utils/helpers/url";

	const router = useRouter();
	const { ownerData } = storeToRefs(useAuthStore());
	const { openCloudAccountModal } = useAuthStore();

	const isLoading = ref<boolean>(false);
	const infoTg = ref<IUserTgLinkResponse | null>(null);

	const isAuthorizedLc = computed<boolean>(() => Boolean(ownerData.value?.is_authorized));
	const safeTgLink = computed<string | null>(() => getSafeUrl(infoTg.value?.link));

	const getInfoDomain = (
		url: string
	): {
		startValue: string | null;
		domain: string;
		pathname: string;
		domainAll: string;
	} | null => {
		try {
			if (!url) return null;
			const urlObj = new URL(url);
			const startValue = urlObj.searchParams.get("start");
			const pathname = urlObj.pathname;
			const pathnameWithoutSlash = pathname.replace(/\//g, "");
			const domain = urlObj.hostname + pathname + urlObj.search;
			const domainAll = urlObj.origin + pathname;
			return { startValue, domain, pathname: pathnameWithoutSlash, domainAll };
		} catch (error: any) {
			console.error(error);
			return null;
		}
	};

	const goToTelegram = (link: string) => {
		openExternal(link);
	};

	const connectTelegram = async () => {
		try {
			if (ownerData.value?.telegram) return;
			isLoading.value = true;
			const data = await postApiUserTgLink();
			if (data) infoTg.value = data;
		} catch (error: any) {
			console.error(error);
		} finally {
			isLoading.value = false;
		}
	};

	watch(
		() => ownerData.value?.telegram,
		async (newValue) => {
			if (newValue) {
				await router.push({ name: "profile-personal-data" });
			}
		}
	);

	watch(
		() => ownerData.value?.is_authorized,
		async () => {
			if (!infoTg.value && ownerData.value?.is_authorized) await connectTelegram();
		},
		{ immediate: true }
	);
</script>

<template>
	<div class="page">
		<breadcrumbs :back-route-title="$t('Profile')" back-name-route="profile" />

		<h1 class="global-title-h2 mt-24 mb-32">{{ $t("Connecting a Telegram Bot") }}</h1>

		<div v-if="isAuthorizedLc" class="page__authorized flex flex-column">
			<div class="flex flex-column gap-32">
				<h2 class="page__ways-title">{{ $t("3 ways to connect to the Telegram bot") }}</h2>
				<div v-show="isLoading" class="page__rows">
					<ui-skeleton :rows="3" :rowHeight="100" :rows-gap="32" :item-border-radius="24" first-color="#fff" />
				</div>
				<div v-if="!isLoading && infoTg" class="page__rows">
					<row-connect-telegram :item="itemsTelegram[0]">
						<div class="link">
							<ui-link v-if="safeTgLink" :href="safeTgLink" target="_blank" class="flex-grow-1">
								{{ getInfoDomain(infoTg.link)?.domain }}
							</ui-link>
							<span v-else class="flex-grow-1">{{ getInfoDomain(infoTg.link)?.domain }}</span>
							<ui-copy-text :copied-text="infoTg.link" size-icon="sm" color-icon="#A4A5B1" />
							<ui-icon
								name="new-windows"
								class="pointer"
								type="400"
								color="#A4A5B1"
								size="sm"
								@click="goToTelegram(infoTg.link)"
							/>
						</div>
					</row-connect-telegram>
					<row-connect-telegram :item="itemsTelegram[1]">
						<div class="qr-code">
							<qrcode-vue :value="infoTg.link" :size="85" render-as="svg" level="Q" />
						</div>
					</row-connect-telegram>
					<row-connect-telegram :item="itemsTelegram[2]" :code="getInfoDomain(infoTg.link)?.startValue">
						<div class="id">
							<ui-link v-if="safeTgLink" :href="getInfoDomain(safeTgLink)?.domainAll" target="_blank">
								@{{ getInfoDomain(infoTg.link)?.pathname }}
							</ui-link>
							<span v-else>@{{ getInfoDomain(infoTg.link)?.pathname }}</span>
						</div>
					</row-connect-telegram>
				</div>
			</div>
		</div>

		<div v-else class="gate">
			<div class="gate__content">
				<h2 class="gate__title">{{ $t("Merchant is not registered on id.dv.net") }}</h2>
				<p class="gate__text">
					{{ $t("Telegram bot requires a linked id.dv.net account") }}
				</p>
			</div>
			<ui-button
				class="gate__action"
				mode="neutral"
				size="lg"
				left-icon-name="key"
				left-icon-size="md"
				@click="openCloudAccountModal"
			>
				{{ $t("Link id.dv.net account") }}
			</ui-button>
		</div>

		<div class="advantages mt-32">
			<h2 class="global-title-h1">
				{{ $t("What is our Telegram bot for") }}?
			</h2>
			<div class="advantages__cards">
				<div class="card" v-for="item in advantagesCardsTelegram" :key="item.id">
					<ui-icon type="filled" :name="item.iconName" color="#187B9A" size="xxl" />
					<h3 class="card__title">{{ $t(item.title) }}</h3>
					<p class="card__text">{{ $t(item.text) }}</p>
				</div>
			</div>
		</div>
	</div>
</template>

<style scoped lang="scss">
	.page {
		display: flex;
		flex-direction: column;

		&__ways-title {
			font-size: 40px;
			font-weight: 700;
		}

		&__authorized {
			gap: 96px;
		}

		&__rows {
			display: flex;
			flex-direction: column;
			gap: 32px;
			padding: 32px 24px;
			border-radius: 24px;
			background-color: $blue-light;

			.link {
				display: flex;
				align-items: center;
				gap: 12px;
				justify-content: space-between;
				border-radius: 8px;
				border: 1px solid $grey;
				background-color: $white;
				padding: 12px;
				min-width: 282px;
			}

			.qr-code {
				@extend .center;
				padding: 15px;
				border-radius: 12px;
				border: 2px solid $grey;
				background-color: $white;
			}

			.id {
				@extend .center;
				min-width: 282px;
				padding: 12px;
				border-radius: 8px;
				border: 1px solid $grey-light;
				background-color: $white;
				color: $black;
				font-size: 16px;
				font-weight: 600;
				line-height: 16px;
			}
		}

		.gate {
			display: flex;
			align-items: center;
			justify-content: space-between;
			gap: 24px;
			padding: 20px 24px;
			border-radius: 16px;
			border: 1px solid rgba(29, 157, 232, 0.16);
			background: linear-gradient(180deg, #fff 0%, #f7f9fb 100%);
			box-shadow: 0 4px 16px rgba(29, 157, 232, 0.05);

			&__content {
				display: flex;
				flex-direction: column;
				gap: 4px;
				min-width: 0;
			}

			&__title {
				color: $black;
				font-size: 16px;
				font-weight: 600;
				line-height: 22px;
			}

			&__text {
				color: $secondary;
				font-size: 14px;
				font-weight: 400;
				line-height: 20px;
			}

			&__action {
				flex: 0 0 auto;
			}
		}

		.advantages {
			display: flex;
			flex-direction: column;
			gap: 32px;

			&__cards {
				display: grid;
				grid-template-columns: repeat(4, 1fr);
				gap: 16px;

				.card {
					display: flex;
					flex-direction: column;
					border-radius: 16px;
					border: 1px solid $grey;
					background-color: $blue-opacity;
					padding: 20px;

					&__title {
						color: #000;
						font-size: 20px;
						font-weight: 600;
						line-height: 24px;
						margin: 8px 0 4px;
					}

					&__text {
						color: $secondary;
						font-size: 14px;
						font-weight: 400;
						line-height: 20px;
					}
				}
			}
		}
	}
</style>
