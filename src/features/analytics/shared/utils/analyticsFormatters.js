import {
  buildCompanyFilterOptions,
  extractEntity,
  extractList,
  extractPosError,
  formatCompactCurrency,
  formatCurrency,
  formatDateTime,
  formatQty,
} from "../../../pos/utils/posHelper.js";

export {
  buildCompanyFilterOptions,
  extractEntity,
  extractList,
  extractPosError,
  formatCompactCurrency,
  formatCurrency,
  formatDateTime,
  formatQty,
};

export const ANALYTICS_COLORS = [
  { fill: "var(--color-primary, #4f46e5)", bg: "bg-primary", text: "text-primary" },
  { fill: "#10b981", bg: "bg-emerald-500", text: "text-emerald-600" },
  { fill: "#0ea5e9", bg: "bg-sky-500", text: "text-sky-600" },
  { fill: "#f59e0b", bg: "bg-amber-500", text: "text-amber-600" },
  { fill: "#f43f5e", bg: "bg-rose-500", text: "text-rose-600" },
  { fill: "#8b5cf6", bg: "bg-violet-500", text: "text-violet-600" },
];

export const ANALYTICS_SECTIONS = [
  { id: "hub", label: "Overview Hub", to: "/analytics" },
  { id: "sales", label: "Sales Analytics", to: "/analytics/sales" },
  { id: "products", label: "Product Analytics", to: "/analytics/products" },
  { id: "inventory", label: "Inventory Analytics", to: "/analytics/inventory" },
  { id: "customers", label: "Customer Analytics", to: "/analytics/customers" },
  { id: "suppliers", label: "Supplier Analytics", to: "/analytics/suppliers" },
  { id: "profit", label: "Profit Analytics", to: "/analytics/profit" },
];

export const ANALYTICS_WINDOW_PRESETS = [
  { days: 7, label: "7D" },
  { days: 14, label: "14D" },
  { days: 30, label: "30D" },
  { days: 90, label: "90D" },
  { days: 365, label: "1Y" },
];

export const formatPercent = (val, decimals = 1) => {
  const num = Number(val || 0);
  if (!Number.isFinite(num)) return "0.0%";
  return `${num.toFixed(decimals)}%`;
};

export const formatSignedGrowth = (val) => {
  const num = Number(val || 0);
  if (!Number.isFinite(num)) return "0.0%";
  const sign = num > 0 ? "+" : "";
  return `${sign}${num.toFixed(1)}%`;
};

export const formatShortAnalyticsDate = (value) => {
  if (!value) return "—";
  const str = String(value);
  if (/^\d{4}-\d{2}-\d{2}$/.test(str)) {
    const [y, m, d] = str.split("-").map(Number);
    const dt = new Date(Date.UTC(y, (m || 1) - 1, d || 1));
    return dt.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      timeZone: "UTC",
    });
  }
  if (/^\d{4}-\d{2}$/.test(str)) {
    const [y, m] = str.split("-").map(Number);
    const dt = new Date(Date.UTC(y, (m || 1) - 1, 1));
    return dt.toLocaleDateString("en-IN", {
      month: "short",
      year: "2-digit",
      timeZone: "UTC",
    });
  }
  return formatDateTime(str);
};

export const pickXAxisIndices = (count, maxTicks = 7) => {
  if (count <= 0) return [];
  if (count <= maxTicks) return Array.from({ length: count }, (_, i) => i);
  const set = new Set([0, count - 1]);
  const slots = maxTicks - 1;
  for (let s = 1; s < slots; s += 1) {
    set.add(Math.round((s / slots) * (count - 1)));
  }
  return [...set].sort((a, b) => a - b);
};
