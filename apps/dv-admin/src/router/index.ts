import { createRouter, createWebHistory } from "vue-router";

import { bindAuthRedirectResolver } from "@dv-admin/router/authRedirect";
import { routes } from "@dv-admin/router/routes";

const router = createRouter({
	history: createWebHistory(import.meta.env.BASE_URL),
	routes,
	scrollBehavior(to) {
		if (to.hash) {
			return {
				el: to.hash,
				behavior: "smooth"
			};
		}
	}
});

bindAuthRedirectResolver(router.resolve.bind(router));

router.beforeEach((to, from) => {
	sessionStorage.setItem("fromRoute", from.fullPath);
	sessionStorage.setItem("toRoute", to.fullPath);
});
export default router;
