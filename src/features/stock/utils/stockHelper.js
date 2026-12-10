/**
 * Stock Management Constants, Themes & Data Helpers
 * Mirrors backend Stock Management enums, locations, movements & valuation rules.
 */

export const STOCK_LOCATION_TYPES = Object.freeze({
  SHOP: "shop",
  WAREHOUSE: "warehouse",
  DAMAGED: "damaged",
  QUARANTINE: "quarantine",
  TRANSIT: "transit",
});

export const STOCK_LOCATION_TYPE_LABELS = {
  shop: "Showroom / POS Shop",
  warehouse: "Warehouse / Godown",
  damaged: "Damaged Bin",
  quarantine: "Quarantine / QC",
  transit: "In Transit",
};

export const STOCK_LOCATION_TYPE_THEMES = {
  shop: "bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/40 dark:text-indigo-300 dark:border-indigo-800/40",
  warehouse: "bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/40 dark:text-sky-300 dark:border-sky-800/40",
  damaged: "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800/40",
  quarantine: "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800/40",
  transit: "bg-violet-50 text-violet-700 border-violet-200 dark:bg-violet-950/40 dark:text-violet-300 dark:border-violet-800/40",
};

export const STOCK_MOVEMENT_TYPES = Object.freeze({
  PURCHASE_RECEIPT: "purchase_receipt",
  PURCHASE_RETURN: "purchase_return",
  SALE: "sale",
  SALE_RETURN: "sale_return",
  TRANSFER_IN: "transfer_in",
  TRANSFER_OUT: "transfer_out",
  ADJUSTMENT_IN: "adjustment_in",
  ADJUSTMENT_OUT: "adjustment_out",
  OPENING_STOCK: "opening_stock",
});

export const STOCK_MOVEMENT_LABELS = {
  purchase_receipt: "Purchase Receipt (GRN)",
  purchase_return: "Purchase Return",
  sale: "Sales Dispatch",
  sale_return: "Sales Return",
  transfer_in: "Transfer In (+)",
  transfer_out: "Transfer Out (-)",
  adjustment_in: "Adjustment In (+)",
  adjustment_out: "Adjustment Out (-)",
  opening_stock: "Opening Stock (+)",
};

export const STOCK_TRANSFER_STATUSES = Object.freeze({
  DRAFT: "draft",
  SHIPPED: "shipped",
  PARTIALLY_RECEIVED: "partially_received",
  RECEIVED: "received",
  CANCELLED: "cancelled",
});

export const STOCK_ADJUSTMENT_REASONS = Object.freeze({
  DAMAGED: "damaged",
  MISSING: "missing",
  EXCESS: "excess",
  CORRECTION: "correction",
  OTHER: "other",
});

export const STOCK_ADJUSTMENT_REASON_LABELS = {
  damaged: "Damaged / Defective",
  missing: "Lost / Shrinkage / Missing",
  excess: "Excess Found",
  correction: "Cycle Count / Audit Correction",
  other: "Other Adjustment",
};

export const STOCK_ADJUSTMENT_STATUSES = Object.freeze({
  DRAFT: "draft",
  POSTED: "posted",
  CANCELLED: "cancelled",
});

export const STOCK_COUNT_STATUSES = Object.freeze({
  DRAFT: "draft",
  IN_PROGRESS: "in_progress",
  COMPLETED: "completed",
  POSTED: "posted",
  CANCELLED: "cancelled",
});

export const STOCK_RESERVATION_STATUSES = Object.freeze({
  ACTIVE: "active",
  RELEASED: "released",
  CONVERTED: "converted",
  EXPIRED: "expired",
  CANCELLED: "cancelled",
});

export const STOCK_CODE_BADGE_CLASS =
  "inline-flex items-center gap-1.5 font-mono text-[11px] font-bold tracking-wide px-2.5 py-0.5 rounded-lg bg-gradient-to-r from-indigo-500/10 via-violet-500/10 to-purple-500/10 text-indigo-700 dark:text-indigo-300 border border-indigo-200/80 dark:border-indigo-700/50 shadow-sm";

export const STOCK_STATUS_META = {
  draft: {
    label: "Draft",
    dot: "bg-slate-400",
    pill: "bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800/70 dark:text-slate-300 dark:border-slate-700",
  },
  in_progress: {
    label: "Counting In Progress",
    dot: "bg-sky-500",
    pill: "bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/40 dark:text-sky-300 dark:border-sky-800/40",
  },
  shipped: {
    label: "In Transit (Shipped)",
    dot: "bg-indigo-500",
    pill: "bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/40 dark:text-indigo-300 dark:border-indigo-800/40",
  },
  partially_received: {
    label: "Partially Received",
    dot: "bg-amber-500",
    pill: "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800/40",
  },
  completed: {
    label: "Count Completed",
    dot: "bg-violet-500",
    pill: "bg-violet-50 text-violet-700 border-violet-200 dark:bg-violet-950/40 dark:text-violet-300 dark:border-violet-800/40",
  },
  received: {
    label: "Received",
    dot: "bg-emerald-500",
    pill: "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800/40",
  },
  posted: {
    label: "Posted",
    dot: "bg-emerald-500",
    pill: "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800/40",
  },
  active: {
    label: "Active Lock",
    dot: "bg-emerald-500",
    pill: "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800/40",
  },
  converted: {
    label: "Converted to Sale",
    dot: "bg-teal-500",
    pill: "bg-teal-50 text-teal-700 border-teal-200 dark:bg-teal-950/40 dark:text-teal-300 dark:border-teal-800/40",
  },
  released: {
    label: "Released",
    dot: "bg-sky-500",
    pill: "bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/40 dark:text-sky-300 dark:border-sky-800/40",
  },
  expired: {
    label: "Expired",
    dot: "bg-amber-500",
    pill: "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800/40",
  },
  cancelled: {
    label: "Cancelled",
    dot: "bg-rose-500",
    pill: "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800/40",
  },
};

export const formatQty = (val) => {
  const num = Number(val ?? 0);
  if (Number.isNaN(num)) return "0";
  return Number.isInteger(num)
    ? num.toLocaleString("en-IN")
    : num.toLocaleString("en-IN", { minimumFractionDigits: 0, maximumFractionDigits: 3 });
};

export const formatCurrency = (amount, showFraction = true) => {
  if (amount === null || amount === undefined || isNaN(Number(amount))) return "—";
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: showFraction ? 2 : 0,
    maximumFractionDigits: showFraction ? 2 : 0,
  }).format(Number(amount));
};

export const formatCompactCurrency = (amount) => {
  const num = Number(amount || 0);
  if (Number.isNaN(num)) return "₹0";
  if (Math.abs(num) >= 10000000) return `₹${(num / 10000000).toFixed(2)} Cr`;
  if (Math.abs(num) >= 100000) return `₹${(num / 100000).toFixed(2)} L`;
  return formatCurrency(num, false);
};

export const formatDate = (val, fallback = "—") => {
  if (!val) return fallback;
  try {
    return new Date(val).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  } catch {
    return fallback;
  }
};

export const formatDateTime = (val, fallback = "—") => {
  if (!val) return fallback;
  try {
    return new Date(val).toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return fallback;
  }
};

export const todayIsoDate = () => new Date().toISOString().slice(0, 10);

export const extractList = (response, candidateKeys = []) => {
  if (!response) return [];
  if (Array.isArray(response)) return response;
  const payload = response.data !== undefined ? response.data : response;
  if (Array.isArray(payload)) return payload;
  if (payload && typeof payload === "object") {
    for (const key of [
      ...candidateKeys,
      "items",
      "rows",
      "records",
      "data",
      "stock_locations",
      "stock_balances",
      "stock_movements",
      "stock_transfers",
      "stock_adjustments",
      "stock_counts",
      "stock_reservations",
      "balances",
      "movements",
    ]) {
      if (Array.isArray(payload[key])) return payload[key];
    }
  }
  return [];
};

export const extractEntity = (response) => {
  if (!response) return null;
  if (response.data && typeof response.data === "object" && !Array.isArray(response.data)) {
    return response.data;
  }
  return response;
};

export const extractMeta = (response, page = 1, limit = 20, count = 0) => {
  const m = response?.meta || response?.pagination || {};
  return {
    total: Number(m.total ?? count ?? 0),
    page: Number(m.page ?? page ?? 1),
    limit: Number(m.limit ?? limit ?? 20),
    totalPages: Number(m.totalPages ?? m.total_pages ?? 1),
  };
};

export const extractStockError = (err, fallback = "Stock operation failed. Please try again.") => {
  if (!err) return fallback;
  const data = err?.response?.data;
  if (Array.isArray(data?.errors) && data.errors.length > 0) {
    return data.errors.map((e) => e.message || e.msg || JSON.stringify(e)).join(" • ");
  }
  return data?.message || data?.error || err?.message || fallback;
};

export const formatVariantOption = (v) => ({
  value: String(v.id),
  color: v.color_hex_code || undefined,
  label: `${v.product_name || "Product"} — ${v.variant_name || v.sku || `#${v.id}`}`,
  sub: [
    v.sku ? `SKU: ${v.sku}` : null,
    v.unit_code || v.unit_name ? `Unit: ${v.unit_code || v.unit_name}` : null,
    v.active_purchase_price != null || v.active_cost_price != null
      ? `Cost: ₹${v.active_purchase_price ?? v.active_cost_price ?? 0}`
      : null,
  ]
    .filter(Boolean)
    .join(" • "),
});
