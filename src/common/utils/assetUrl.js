import environment from "../../config/environment.js";

/**
 * Resolve backend-uploaded or public asset URLs consistently across components.
 * - Leaves http(s), blob:, data:, and /images/* public URLs as-is.
 * - Prefixes /uploads/* relative paths with backend server origin when VITE_API_URL is an origin URL.
 */
export function resolveMediaAssetUrl(url) {
  if (!url) return null;
  const str = String(url).trim();
  if (!str) return null;

  if (
    str.startsWith("http://") ||
    str.startsWith("https://") ||
    str.startsWith("blob:") ||
    str.startsWith("data:")
  ) {
    return str;
  }

  const normalized = str.startsWith("/") ? str : `/${str}`;
  if (normalized.startsWith("/images/") || normalized === "/favicon.svg" || normalized === "/icons.svg") {
    return normalized;
  }

  const apiBase = String(environment.apiUrl || "");
  const serverOrigin = apiBase.replace(/\/api\/?$/i, "");
  return serverOrigin && serverOrigin.startsWith("http")
    ? `${serverOrigin}${normalized}`
    : normalized;
}

export default resolveMediaAssetUrl;
