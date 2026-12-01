import type { LocationQuery, RouteLocationRaw, Router } from "vue-router";

const REDIRECT_QUERY = "redirect";
const MAX_REDIRECT_LENGTH = 2048;
const CONTROL_CHARS = /[\u0000-\u001F\u007F]/;

type ResolveRoute = (raw: string) => ReturnType<Router["resolve"]>;

let resolveRoute: ResolveRoute | null = null;
let pendingAuthPath: string | null = null;

export const bindAuthRedirectResolver = (resolve: Router["resolve"]) => {
	resolveRoute = (raw) => resolve(raw);
};

const hasUnsafeCharacters = (value: string): boolean => {
	return value.includes("\\") || value.includes("://") || CONTROL_CHARS.test(value);
};

const decodeRedirect = (value: string): string | null => {
	try {
		return decodeURIComponent(value);
	} catch {
		return null;
	}
};

const pathnameOf = (value: string): string => {
	const queryAt = value.indexOf("?");
	const hashAt = value.indexOf("#");
	let end = value.length;
	if (queryAt >= 0) end = Math.min(end, queryAt);
	if (hashAt >= 0) end = Math.min(end, hashAt);
	return value.slice(0, end);
};

/** Reject dot-segments, empty segments, and encodings that decode into them. */
const isSafePathname = (pathname: string): boolean => {
	if (!pathname.startsWith("/") || pathname.startsWith("//")) return false;
	const decoded = decodeRedirect(pathname);
	if (
		decoded == null ||
		!decoded.startsWith("/") ||
		decoded.startsWith("//") ||
		/\s/.test(decoded) ||
		hasUnsafeCharacters(decoded)
	) {
		return false;
	}
	const segments = decoded.split("/").slice(1);
	if (segments[segments.length - 1] === "") segments.pop();
	return segments.every((segment) => segment !== "" && segment !== "." && segment !== "..");
};

export const safeInternalPath = (raw: unknown): string | null => {
	if (typeof raw !== "string" || raw.length > MAX_REDIRECT_LENGTH || !resolveRoute) return null;
	const decoded = decodeRedirect(raw);
	if (decoded == null) return null;
	const pathname = pathnameOf(decoded);
	if (!isSafePathname(pathname)) return null;

	const resolved = resolveRoute(pathname);
	const path = resolved.path;
	if (!resolved.name || resolved.meta.skipAuthRedirect) return null;
	if (resolved.matched.some((record) => record.meta.skipAuthRedirect)) return null;
	if (!isSafePathname(path)) return null;
	const href = resolved.href;
	if (!href.startsWith("/") || href.startsWith("//") || !isSafePathname(pathnameOf(href))) return null;
	return path;
};

export const redirectQueryFrom = (query: LocationQuery): string | null => {
	const value = query[REDIRECT_QUERY];
	const raw = Array.isArray(value) ? value[0] : value;
	return safeInternalPath(raw);
};

export const withRedirectQuery = (name: string, redirect: string | null): RouteLocationRaw => {
	if (!redirect) return { name };
	return { name, query: { [REDIRECT_QUERY]: redirect } };
};

export const signInLocation = (fromPath?: string | null): RouteLocationRaw => {
	const redirect = fromPath ? safeInternalPath(fromPath) : null;
	return withRedirectQuery("sign-in", redirect);
};

export const runWithAuthRedirect = async <T>(path: string, action: () => Promise<T>): Promise<T> => {
	pendingAuthPath = path;
	try {
		return await action();
	} finally {
		pendingAuthPath = null;
	}
};

export const consumeAuthRedirect = (): string | null => {
	const path = pendingAuthPath;
	pendingAuthPath = null;
	return path;
};
