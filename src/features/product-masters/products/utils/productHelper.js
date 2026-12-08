/**
 * Product Master Helpers & Utilities
 * Provides formatting, monogram generation, currency formatting, and styling helpers.
 */

/**
 * Format product name with proper casing and trimming
 * @param {string} name
 * @returns {string}
 */
export const formatProductName = (name) => {
  if (!name) return "";
  return String(name).trim();
};

/**
 * Format currency amount in Indian Rupees (INR)
 * @param {number|string|null} amount
 * @param {boolean} showFraction
 * @returns {string}
 */
export const formatCurrency = (amount, showFraction = true) => {
  if (amount === null || amount === undefined || isNaN(Number(amount))) {
    return "—";
  }
  const num = Number(amount);
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: showFraction ? 2 : 0,
    maximumFractionDigits: showFraction ? 2 : 0,
  }).format(num);
};

/**
 * Extract 1-2 character initials for product monogram fallback
 * @param {string} name
 * @returns {string}
 */
export const getProductInitials = (name = "") => {
  if (!name) return "PR";
  const clean = String(name).trim();
  const words = clean.split(/\s+/).filter(Boolean);
  if (words.length === 1) {
    return words[0].slice(0, 2).toUpperCase();
  }
  return (words[0][0] + words[1][0]).toUpperCase();
};

/**
 * Color palettes for product monogram thumbnails
 */
const LUXURY_PALETTES = [
  { bg: "bg-purple-100 dark:bg-purple-950/60", text: "text-purple-700 dark:text-purple-300", border: "border-purple-200 dark:border-purple-800/40" },
  { bg: "bg-blue-100 dark:bg-blue-950/60", text: "text-blue-700 dark:text-blue-300", border: "border-blue-200 dark:border-blue-800/40" },
  { bg: "bg-emerald-100 dark:bg-emerald-950/60", text: "text-emerald-700 dark:text-emerald-300", border: "border-emerald-200 dark:border-emerald-800/40" },
  { bg: "bg-amber-100 dark:bg-amber-950/60", text: "text-amber-800 dark:text-amber-300", border: "border-amber-200 dark:border-amber-800/40" },
  { bg: "bg-rose-100 dark:bg-rose-950/60", text: "text-rose-700 dark:text-rose-300", border: "border-rose-200 dark:border-rose-800/40" },
  { bg: "bg-indigo-100 dark:bg-indigo-950/60", text: "text-indigo-700 dark:text-indigo-300", border: "border-indigo-200 dark:border-indigo-800/40" },
  { bg: "bg-teal-100 dark:bg-teal-950/60", text: "text-teal-700 dark:text-teal-300", border: "border-teal-200 dark:border-teal-800/40" },
];

/**
 * Get deterministic palette for a product based on name or category
 * @param {string} name
 * @returns {object}
 */
export const getProductStyle = (name = "") => {
  let hash = 0;
  const str = String(name || "PRODUCT");
  for (let i = 0; i < str.length; i++) {
    hash = str.charCodeAt(i) + ((hash << 5) - hash);
  }
  const index = Math.abs(hash) % LUXURY_PALETTES.length;
  return LUXURY_PALETTES[index];
};

/**
 * Normalize image URL (resolves static assets or CDN paths, handling strings and image objects)
 * @param {string|object} url
 * @returns {string|null}
 */
export const normalizeProductImageUrl = (url) => {
  if (!url) return null;
  let target = url;
  if (typeof target === "object") {
    target = target.preview_url || target.image_url || target.url || target.path || "";
    if (!target) return null;
  }
  const cleanUrl = String(target).trim();
  if (!cleanUrl || cleanUrl === "[object Object]" || cleanUrl === "undefined" || cleanUrl === "null") {
    return null;
  }
  if (
    cleanUrl.startsWith("http://") ||
    cleanUrl.startsWith("https://") ||
    cleanUrl.startsWith("data:") ||
    cleanUrl.startsWith("blob:")
  ) {
    return cleanUrl;
  }
  // If backend relative path
  if (cleanUrl.startsWith("/")) {
    return cleanUrl;
  }
  return `/${cleanUrl}`;
};

