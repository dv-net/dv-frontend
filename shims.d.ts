import "vite/client";
import "axios";

declare module "axios" {
	export interface AxiosRequestConfig {
		suppressNotify?: boolean;
		/** Send the restricted password-change token instead of the session token. */
		passwordChangeAuth?: boolean;
	}
}

