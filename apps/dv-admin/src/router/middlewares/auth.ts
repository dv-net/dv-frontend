import type { RouteLocationNormalized } from "vue-router";
import { useAuthStore } from "@dv-admin/stores/auth";
import {
	redirectQueryFrom,
	runWithAuthRedirect,
	safeInternalPath,
	signInLocation,
	withRedirectQuery
} from "@dv-admin/router/authRedirect";
import { checkSystemInfo } from "@dv-admin/router/middlewares/utils";

export const auth = async (to: RouteLocationNormalized) => {
	if (!(await checkSystemInfo())) {
		return { name: "installer" };
	}
	const authStore = useAuthStore();
	if (!authStore.isLoggedIn) {
		return signInLocation(to.fullPath);
	}
	if (!authStore.user) {
		try {
			await runWithAuthRedirect(to.fullPath, () => authStore.getUser());
		} catch (error: any) {
			if (error?.response?.status === 401) return signInLocation(to.fullPath);
			throw error;
		}
	}
	if (authStore.isConfirmSeedUser && to.name === "confirmation-mnemonics") {
		return redirectQueryFrom(to.query) ?? { name: "dashboard" };
	}
	if (!authStore.isConfirmSeedUser && to.name !== "confirmation-mnemonics") {
		return withRedirectQuery("confirmation-mnemonics", safeInternalPath(to.fullPath));
	}
};
