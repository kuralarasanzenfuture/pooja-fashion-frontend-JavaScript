import {
  PRICE_TYPE_OPTIONS,
  PRICE_TYPE_STYLES,
  formatCurrency,
  calculateMarginPercentage,
  calculateDiscountPercentage,
} from "../../product-variants/utils/variantHelper.js";

export {
  PRICE_TYPE_OPTIONS,
  PRICE_TYPE_STYLES,
  formatCurrency,
  calculateMarginPercentage,
  calculateDiscountPercentage,
};

export const CURRENCY_OPTIONS = [
  { value: "INR", label: "INR (₹ Indian Rupee)" },
  { value: "USD", label: "USD ($ US Dollar)" },
  { value: "AED", label: "AED (د.إ UAE Dirham)" },
  { value: "GBP", label: "GBP (£ British Pound)" },
  { value: "EUR", label: "EUR (€ Euro)" },
];

export const formatDateTimeDisplay = (val) => {
  if (!val) return "Always";
  try {
    return new Date(val).toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return String(val);
  }
};

export const toLocalDateTimeInput = (isoVal) => {
  if (!isoVal) return "";
  const d = new Date(isoVal);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
};

export const fromLocalDateTimeInput = (localStr) => {
  if (!localStr || !String(localStr).trim()) return null;
  const d = new Date(localStr);
  if (Number.isNaN(d.getTime())) return null;
  return d.toISOString();
};

export const getPriceErrorMessage = (error, fallback = "Operation failed") => {
  const data = error?.response?.data;
  if (Array.isArray(data?.errors) && data.errors.length > 0) {
    const first = data.errors[0];
    if (typeof first === "string") return first;
    if (first?.message) return first.message;
  }
  return data?.message || error?.message || fallback;
};
