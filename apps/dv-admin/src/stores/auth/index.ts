import { defineStore } from "pinia";
import {
	deleteApiUser2FaReset,
	getApiMyDvAuthLink,
	getApiInfoUser2Fa,
	getApiOwnerData,
	getApiUser,
	postApiForgotPassword,
	postApiUser2FaConfirm,
	postApiUser2FaDisable,
	postApiUserChangeEmail,
	postApiUserEmailConfirmation,
	postApiLogout,
	postAuthUser,
	postRegisterUser,
	putApiUser
} from "@dv-admin/utils/services/auth";
import { computed, ref } from "vue";
import { useRouter } from "vue-router";
import type {
	IOwnerDataResponse,
	ISignInRequest,
	ISignUpRequest,
	IUser2FaRequest,
	IUser2FaResponse,
	IUserResponse
} from "@dv-admin/utils/types/api/apiGo";
import { USER, USER_ROLES } from "@dv-admin/utils/constants/user";
import { getStartDataProject } from "@dv-admin/utils/helpers/init";
import { getLocaleUser, getTimeZoneUser } from "@shared/utils/helpers/locale";
import { useNotifications } from "@shared/utils/composables/useNotifications";
import { splitDomain } from "@shared/utils/helpers/general.ts";
import type { IProfileUserChangeEmail } from "@dv-admin/utils/types/schemas";
import { getCookie, removeCookie, setCookie } from "@shared/utils/helpers/cookie";
import { openExternal } from "@shared/utils/helpers/url";
import { consumeAuthRedirect, redirectQueryFrom, signInLocation, withRedirectQuery } from "@dv-admin/router/authRedirect";

const { notify } = useNotifications();

export const useAuthStore = defineStore("auth", () => {
	const router = useRouter();
	const isLoggedIn = ref<boolean>(!!getCookie(USER.TOKEN_KEY));
	const isLoading = ref<boolean>(false);
	const isLoadingDelete2Fa = ref<boolean>(false);
	const isLoadingOwnerData = ref<boolean>(false);
	const isLoading2fa = ref<boolean>(false);
	const user = ref<IUserResponse | null>(null);
	const userData2Fa = ref({} as IUser2FaResponse);
	const ownerData = ref<IOwnerDataResponse | null>(null);
	const verificationCode2Fa = ref<string>("");
	const resetEmail = ref<string | null>(null);
	const isCodeEntryMode = ref<boolean>(false);
	const isShowMainLoader = ref<boolean>(false);
	const isShowCloudAccountModal = ref<boolean>(false);
	const myDvAuthLink = ref<string>("");

	const isRootUser = computed<boolean>(() => {
		if (!user.value) return false;
		return user.value.roles.includes(USER_ROLES.ROOT);
	});

	const isConfirmSeedUser = computed<boolean>(() => {
		if (!user.value) return false;
		return Boolean(user.value.processing_owner_id);
	});

	const isTwoFaResetExpiresAt = computed<boolean>(() => Boolean(user.value?.two_fa_reset_expires_at));

	// Authorization
	const login = async (body: ISignInRequest): Promise<boolean> => {
		try {
			isLoading.value = true;
			const result = await postAuthUser(body);
			if (result.password_expired) {
				beginPasswordChange(result.token, body.email);
				const redirect = redirectQueryFrom(router.currentRoute.value.query);
				await router.push(withRedirectQuery("password-expired", redirect));
				return false;
			}
			setToken(result.token, body.remember_me);
			await initStore();
			return true;
		} catch (error: any) {
			throw error;
		} finally {
			isLoading.value = false;
		}
	};
	const registration = async (form: ISignUpRequest) => {
		try {
			isLoading.value = true;
			isShowMainLoader.value = true;
			form.location = getTimeZoneUser() || "Europe/Moscow";
			form.language = getLocaleUser() || "en";
			const token = await postRegisterUser(form);
			setToken(token);
			await getUser();
			await router.push({ name: "confirmation-mnemonics" });
		} catch (error: any) {
			isShowMainLoader.value = false;
			throw error;
		} finally {
			isLoading.value = false;
		}
	};
	const initStore = async () => {
		try {
			if (router.currentRoute.value.path.includes("installer")) return;
			if (!user.value) await getUser();
			if (!isConfirmSeedUser.value) return;
			void getStartDataProject();
		} catch (error: any) {
			// 401 is already handled by the axios interceptor
			if (error?.response?.status !== 401) removeToken();
			throw error;
		}
	};
	const logout = async () => {
		try {
			if (getToken()) await postApiLogout();
		} catch (error: any) {
			console.error(error);
		} finally {
			removeToken();
		}
	};
	const getToken = (): string | null => {
		return getCookie(USER.TOKEN_KEY);
	};
	const beginPasswordChange = (token: string, email: string) => {
		sessionStorage.setItem(USER.PASSWORD_CHANGE_TOKEN, token);
		sessionStorage.setItem(USER.PASSWORD_CHANGE_EMAIL, email);
		sessionStorage.removeItem(USER.PASSWORD_CHANGE_SENT_AT);
	};
	const getPasswordChangeToken = (): string | null => sessionStorage.getItem(USER.PASSWORD_CHANGE_TOKEN);
	const getPasswordChangeEmail = (): string | null => sessionStorage.getItem(USER.PASSWORD_CHANGE_EMAIL);
	const getPasswordChangeCodeSentAt = (): number => {
		const raw = sessionStorage.getItem(USER.PASSWORD_CHANGE_SENT_AT);
		const sentAt = raw ? Number(raw) : 0;
		return Number.isFinite(sentAt) ? sentAt : 0;
	};
	const markPasswordChangeCodeSent = () => {
		sessionStorage.setItem(USER.PASSWORD_CHANGE_SENT_AT, String(Date.now()));
	};
	const clearPasswordChange = () => {
		sessionStorage.removeItem(USER.PASSWORD_CHANGE_TOKEN);
		sessionStorage.removeItem(USER.PASSWORD_CHANGE_EMAIL);
		sessionStorage.removeItem(USER.PASSWORD_CHANGE_SENT_AT);
	};
	const setToken = (token: string, isRememberMe?: boolean): void => {
		removeCookie(USER.TOKEN_KEY);
		setCookie(USER.TOKEN_KEY, token, isRememberMe ? "30d" : 0);
	};
	const removeToken = (options?: { rememberPath?: boolean }) => {
		removeCookie(USER.TOKEN_KEY);
		isLoggedIn.value = false;
		const path = options?.rememberPath
			? (consumeAuthRedirect() ??
				redirectQueryFrom(router.currentRoute.value.query) ??
				router.currentRoute.value.fullPath)
			: null;
		window.location.href = router.resolve(signInLocation(path)).href;
	};

	// Endpoints related to email and password changes
	const getResetPasswordCodeSentAt = (): number => {
		const raw = sessionStorage.getItem(USER.RESET_PASSWORD_SENT_AT);
		const sentAt = raw ? Number(raw) : 0;
		return Number.isFinite(sentAt) ? sentAt : 0;
	};
	const markResetPasswordCodeSent = () => {
		sessionStorage.setItem(USER.RESET_PASSWORD_SENT_AT, String(Date.now()));
	};
	const clearResetPasswordCodeSent = () => {
		sessionStorage.removeItem(USER.RESET_PASSWORD_SENT_AT);
	};

	const postForgotPassword = async (email: string) => {
		try {
			isLoading.value = true;
			await postApiForgotPassword(email);
			resetEmail.value = email;
			markResetPasswordCodeSent();
			await router.push({ name: "set-new-password" });
		} catch (error: any) {
			throw error;
		} finally {
			isLoading.value = false;
		}
	};

	const postUserChangeEmail = async ({ code, email }: IProfileUserChangeEmail) => {
		try {
			await postApiUserChangeEmail({ code, new_email: email, new_email_confirmation: email });
		} catch (error: any) {
			throw error;
		}
	};

	const postUserEmailConfirmation = async (code: number | null) => {
		try {
			await postApiUserEmailConfirmation(code);
			localStorage.removeItem(USER.EMAIL_CODE_LAST_SENT_AT);
		} catch (error: any) {
			throw error;
		}
	};

	// Endpoints related to user
	const getUser = async () => {
		try {
			const data = await getApiUser();
			if (data) {
				user.value = data;
				isLoggedIn.value = !!user.value;
			}
		} catch (error: any) {
			throw error;
		}
	};
	const getOwnerData = async () => {
		try {
			isLoadingOwnerData.value = true;
			const data = await getApiOwnerData();
			if (data) ownerData.value = data;
		} catch (error: any) {
			throw error;
		} finally {
			isLoadingOwnerData.value = false;
		}
	};
	const setOwnerDataPolling = async () => {
		try {
			await getOwnerData();
			setTimeout(setOwnerDataPolling, 10_000);
		} catch (error: any) {
			console.error(error);
		}
	};
	const putUser = async (message: string) => {
		try {
			if (!user.value) return;
			const data = await putApiUser(user.value);
			if (data) user.value = data;
			notify(message, "success");
		} catch (error: any) {
			throw error;
		}
	};
	const getInfoUser2Fa = async () => {
		try {
			const data = await getApiInfoUser2Fa();
			if (data) userData2Fa.value = data;
		} catch (error: any) {
			throw error;
		}
	};
	const postUser2FaChange = async () => {
		try {
			isLoading2fa.value = true;
			const body: IUser2FaRequest = {
				otp: verificationCode2Fa.value
			};
			userData2Fa.value?.is_confirmed ? await postApiUser2FaDisable(body) : await postApiUser2FaConfirm(body);
			await getInfoUser2Fa();
			verificationCode2Fa.value = "";
			isCodeEntryMode.value = false;
		} catch (error: any) {
			throw error;
		} finally {
			isLoading2fa.value = false;
		}
	};
	const deleteUser2FaReset = async (message?: string) => {
		try {
			isLoadingDelete2Fa.value = true;
			await deleteApiUser2FaReset();
			await Promise.all([getInfoUser2Fa(), getUser()]);
			if (message) notify(message, "success");
		} catch (error: any) {
			throw error;
		} finally {
			isLoadingDelete2Fa.value = false;
		}
	};

	const openCloudAccountModal = () => {
		isShowCloudAccountModal.value = true;
	};

	const getMyDvAuthLink = async () => {
		try {
			isLoading.value = true;
			if (!ownerData.value) return;
			if (!myDvAuthLink.value) {
				myDvAuthLink.value = await getApiMyDvAuthLink();
			}
			if (ownerData.value.is_authorized) {
				openExternal(splitDomain(myDvAuthLink.value)?.base, { keepReferrer: true });
			} else {
				openExternal(myDvAuthLink.value, { keepReferrer: true });
			}
		} catch (error: any) {
			console.error(error);
		} finally {
			isLoading.value = false;
		}
	};

	return {
		user,
		isLoading2fa,
		isConfirmSeedUser,
		userData2Fa,
		verificationCode2Fa,
		isLoggedIn,
		isLoading,
		isLoadingOwnerData,
		isCodeEntryMode,
		ownerData,
		resetEmail,
		isShowMainLoader,
		isShowCloudAccountModal,
		isRootUser,
		isTwoFaResetExpiresAt,
		isLoadingDelete2Fa,
		getToken,
		beginPasswordChange,
		getPasswordChangeToken,
		getPasswordChangeEmail,
		getPasswordChangeCodeSentAt,
		markPasswordChangeCodeSent,
		clearPasswordChange,
		getResetPasswordCodeSentAt,
		markResetPasswordCodeSent,
		clearResetPasswordCodeSent,
		postForgotPassword,
		postUser2FaChange,
		deleteUser2FaReset,
		getInfoUser2Fa,
		postUserChangeEmail,
		putUser,
		setToken,
		removeToken,
		initStore,
		login,
		registration,
		logout,
		getOwnerData,
		getUser,
		postUserEmailConfirmation,
		openCloudAccountModal,
		getMyDvAuthLink,
		setOwnerDataPolling
	};
});
