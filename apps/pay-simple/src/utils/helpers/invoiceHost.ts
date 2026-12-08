const DEV_HOSTS = new Set(["localhost", "127.0.0.1"]);

const normalizeHost = (host: string): string => host.trim().toLowerCase().replace(/\.$/, "");

/**
 * The invoice opens only on a host from `shop.allowed_hosts`.
 * light-backend sends hosts as lowercase ASCII (punycode), the same form as `location.hostname`.
 */
export const isInvoiceHostAllowed = (hostname: string, allowedHosts: string[] | null | undefined): boolean => {
	const current = normalizeHost(hostname);
	if (import.meta.env.DEV && DEV_HOSTS.has(current)) return true;
	if (!current || !Array.isArray(allowedHosts)) return false;
	return allowedHosts.some((host) => typeof host === "string" && normalizeHost(host) === current);
};
