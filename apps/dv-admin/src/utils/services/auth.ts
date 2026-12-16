import api from "@dv-admin/utils/libs/axios";
import type {
	IAuthResponse,
	IChangeExpiredPasswordRequest,
	IChangePasswordRequest,
	INotificationsListResponse,
	IOwnerDataResponse,
	IOwnerMnemonicResponse,
	IRegisterOwnerRequest,
	IResetPasswordRequest,
	ITopUpAddressResponse,
	ISignInRequest,
	ISignUpRequest,
	IUser2FaRequest,
	IUser2FaResponse,
	IUserChangeEmailRequest,
	IUserResponse
} from "@dv-admin/utils/types/api/apiGo";

export async function postAuthUser(body = {} as ISignInRequest): Promise<IAuthResponse> {
	const resp = await api.post("/dv-admin/auth/login", body, { suppressNotify: true });
	return resp.data.data;
}

export const postApiPasswordExpiredSendCode = async () => {
	await api.post("/dv-admin/auth/password-expired/send-code", undefined, { passwordChangeAuth: true });
};

export const postApiPasswordExpiredChange = async (body: IChangeExpiredPasswordRequest): Promise<IAuthResponse> => {
	const resp = await api.post("/dv-admin/auth/password-expired/change", body, { passwordChangeAuth: true });
	return resp.data.data;
};

export const postApiLogout = async () => {
	await api.post("/dv-admin/auth/logout", undefined, { suppressNotify: true });
};

export const postApiForgotPassword = async (email: string) => {
	await api.post("/public/user/forgot-password", { email });
};

export const postApiResetPassword = async (body: IResetPasswordRequest) => {
	await api.post("/public/user/reset-password", body);
};

export async function postRegisterUser(body = {} as ISignUpRequest): Promise<string> {
	const resp = await api.post("/dv-admin/auth/register", body);
	return resp.data.data.token;
}

export const postApiProcessingOwnerMnemonic = async (): Promise<IOwnerMnemonicResponse> => {
	const resp = await api.post("/dv-admin/processing/owner-mnemonic", undefined, { suppressNotify: true });
	return resp.data.data;
};

export const postApiProcessingRegisterOwner = async (body: IRegisterOwnerRequest) => {
	await api.post("/dv-admin/processing/register-owner", body, { suppressNotify: true });
};

export async function getApiUser(): Promise<IUserResponse> {
	const resp = await api.get(`/dv-admin/user`);
	return resp.data.data;
}

export const putApiUser = async (body: IUserResponse): Promise<IUserResponse> => {
	const resp = await api.put(`/dv-admin/user`, body);
	return resp.data.data;
};

export const postApiUserChangePassword = async (body: IChangePasswordRequest) => {
	await api.post(`/dv-admin/user/change-password`, body);
};

export const getApiInfoUser2Fa = async (): Promise<IUser2FaResponse> => {
	const resp = await api.get(`/dv-admin/2fa`);
	return resp.data.data;
};

export const postApiUser2FaConfirm = async (body: IUser2FaRequest) => {
	await api.post(`/dv-admin/2fa/confirm`, body);
};

export const postApiUser2FaDisable = async (body: IUser2FaRequest) => {
	await api.post(`/dv-admin/2fa/disable`, body);
};

export const deleteApiUser2FaReset = async () => {
	await api.delete(`/dv-admin/2fa/reset`);
};

export const postApiUser2FaResetInit = async () => {
	await api.post(`/dv-admin/2fa/reset/init`);
};

export const getApiOwnerData = async (): Promise<IOwnerDataResponse> => {
	const resp = await api.get(`/dv-admin/console/owner-data`);
	return resp.data.data;
};

export const getApiTopUpAddresses = async (): Promise<ITopUpAddressResponse[]> => {
	const resp = await api.get(`/dv-admin/console/top-up-addresses`, { suppressNotify: true });
	return resp.data.data;
};

export const postApiCloudAccountRequestCode = async (email: string) => {
	await api.post("/dv-admin/console/cloud-account/request-code", { email });
};

export const postApiCloudAccountConfirm = async (body: { email: string; code: string }) => {
	await api.post("/dv-admin/console/cloud-account/confirm", body, { suppressNotify: true });
};

export const postApiCloudAccountUnlink = async () => {
	await api.post("/dv-admin/console/cloud-account/unlink");
};

export const postApiInitEmailConfirmation = async () => {
	await api.post(`/dv-admin/user/init-email-confirmation`);
};

export const postApiUserEmailConfirmation = async (code: number | null) => {
	await api.post(`/dv-admin/user/confirm-email`, { code });
};

export const postApiUserInitEmailChange = async () => {
	await api.post(`/dv-admin/user/init-email-change`);
};

export const postApiUserChangeEmail = async (body: IUserChangeEmailRequest) => {
	await api.post(`/dv-admin/user/change-email`, body);
};

export const getApiNotificationsList = async (): Promise<INotificationsListResponse[]> => {
	const resp = await api.get(`/dv-admin/notifications/list`);
	return resp.data.data;
};

export const patchApiNotifications = async (notifications: INotificationsListResponse[]) => {
	const body = { list: notifications };
	await api.patch(`/dv-admin/notifications/list/update`, body);
};
