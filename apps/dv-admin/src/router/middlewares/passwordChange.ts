import { useAuthStore } from "@dv-admin/stores/auth";

export const passwordChange = () => {
	if (!useAuthStore().getPasswordChangeToken()) return { name: "sign-in" };
};
