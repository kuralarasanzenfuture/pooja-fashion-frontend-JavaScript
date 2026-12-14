/**
 * Product Price History Helpers & Audit Delta Analytics
 * Matches backend productPrice.types.js & productPrice.mapper.js
 */

export const PRICE_TYPES = Object.freeze({
  RETAIL: "RETAIL",
  WHOLESALE: "WHOLESALE",
  SPECIAL: "SPECIAL",
  ONLINE: "ONLINE",
});

export const PRICE_TYPE_BADGES = {
  RETAIL: {
    label: "Retail",
    className:
      "bg-primary/10 text-primary border-primary/25",
    dotColor: "bg-primary",
  },
  WHOLESALE: {
    label: "Wholesale / B2B",
    className:
      "bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 border-indigo-500/25",
    dotColor: "bg-indigo-500",
  },
  SPECIAL: {
    label: "Special Offer",
    className:
      "bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/25",
    dotColor: "bg-amber-500",
  },
  ONLINE: {
    label: "Online Store",
    className:
      "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/25",
    dotColor: "bg-emerald-500",
  },
};

export const formatCurrency = (val, currency = "INR", decimals = 2) => {
  if (val === null || val === undefined || val === "" || Number.isNaN(Number(val))) {
    return "—";
  }
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency,
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(Number(val));
};

export const formatDateTime = (val) => {
  if (!val) return "—";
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

export const formatRelativeTime = (val) => {
  if (!val) return "";
  const time = new Date(val).getTime();
  if (Number.isNaN(time)) return "";
  const diffSec = Math.floor((Date.now() - time) / 1000);
  if (diffSec < 60) return "Just now";
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 30) return `${diffDay}d ago`;
  return "";
};

/**
 * Compute price change delta and direction across selling price / MRP / cost
 */
export const computePriceDelta = (oldVal, newVal) => {
  const o = oldVal !== null && oldVal !== undefined ? Number(oldVal) : null;
  const n = newVal !== null && newVal !== undefined ? Number(newVal) : null;

  if (o === null && n !== null) {
    return { kind: "initial", diff: 0, pct: null };
  }
  if (o === null || n === null) {
    return { kind: "none", diff: 0, pct: null };
  }

  const diff = Number((n - o).toFixed(2));
  if (diff === 0) {
    return { kind: "unchanged", diff: 0, pct: 0 };
  }

  const pct = o > 0 ? Number(((diff / o) * 100).toFixed(1)) : null;
  return {
    kind: diff > 0 ? "increase" : "decrease",
    diff,
    pct,
  };
};

export const DELTA_STYLES = Object.freeze({
  increase: {
    text: "text-emerald-700 dark:text-emerald-400",
    pill: "bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 border-emerald-500/35",
    tile: "bg-emerald-500/[0.07] border-emerald-500/35",
    rowAccent:
      "shadow-[inset_4px_0_0_#059669] bg-emerald-500/[0.025] hover:bg-emerald-500/[0.06]",
  },
  decrease: {
    text: "text-rose-700 dark:text-rose-400",
    pill: "bg-rose-500/15 text-rose-800 dark:text-rose-300 border-rose-500/35",
    tile: "bg-rose-500/[0.07] border-rose-500/35",
    rowAccent:
      "shadow-[inset_4px_0_0_#e11d48] bg-rose-500/[0.025] hover:bg-rose-500/[0.06]",
  },
  initial: {
    text: "text-base-content",
    pill: "bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 border-indigo-500/25",
    tile: "bg-indigo-500/[0.04] border-indigo-500/20",
    rowAccent: "shadow-[inset_3px_0_0_rgba(99,102,241,0.45)] hover:bg-base-200/40",
  },
  status: {
    text: "text-base-content/75",
    pill: "bg-base-200 text-base-content/75 border-base-300",
    tile: "bg-base-200/40 border-base-200",
    rowAccent: "shadow-[inset_3px_0_0_rgba(148,163,184,0.45)] hover:bg-base-200/40",
  },
  unchanged: {
    text: "text-base-content/75",
    pill: "bg-base-200/70 text-base-content/60 border-base-300",
    tile: "bg-base-200/40 border-base-200",
    rowAccent: "hover:bg-base-200/40",
  },
  none: {
    text: "text-base-content/55",
    pill: "bg-base-200/70 text-base-content/60 border-base-300",
    tile: "bg-base-200/40 border-base-200",
    rowAccent: "hover:bg-base-200/40",
  },
});

export const getDeltaStyle = (kind) => DELTA_STYLES[kind] || DELTA_STYLES.none;

/**
 * When a tier price was replaced via POST (creating a new price row whose audit entry has old_* = null),
 * chronologically infer prior active prices per (company, variant, price_type) so increases and decreases
 * compare against the immediately preceding tier rate rather than rendering as a blank Initial Setup.
 */
export const enrichHistoryWithPriorSnapshots = (rows = []) => {
  if (!Array.isArray(rows) || rows.length === 0) return [];

  const indexed = rows.map((entry, idx) => ({ entry, idx }));
  indexed.sort((a, b) => {
    const tA = a.entry?.changed_at ? new Date(a.entry.changed_at).getTime() : 0;
    const tB = b.entry?.changed_at ? new Date(b.entry.changed_at).getTime() : 0;
    if (tA !== tB) return tA - tB;
    return (Number(a.entry?.id) || 0) - (Number(b.entry?.id) || 0);
  });

  const lastByGroup = new Map();
  const result = new Array(rows.length);

  for (const { entry, idx } of indexed) {
    const groupKey = `${entry.company_id || ""}:${entry.variant_id || ""}:${entry.price_type || "RETAIL"}`;
    const prev = lastByGroup.get(groupKey) || null;

    const hasExplicitOld =
      entry.old_selling_price != null ||
      entry.old_mrp != null ||
      entry.old_cost_price != null ||
      entry.old_purchase_price != null;

    let enriched = entry;
    if (!hasExplicitOld && prev) {
      enriched = {
        ...entry,
        old_selling_price: prev.selling_price ?? null,
        old_mrp: prev.mrp ?? null,
        old_cost_price: prev.cost_price ?? null,
        old_purchase_price: prev.purchase_price ?? null,
        _inferredFromPrior: true,
      };
    }

    lastByGroup.set(groupKey, {
      selling_price:
        entry.new_selling_price !== undefined && entry.new_selling_price !== null
          ? entry.new_selling_price
          : prev?.selling_price ?? null,
      mrp:
        entry.new_mrp !== undefined && entry.new_mrp !== null
          ? entry.new_mrp
          : prev?.mrp ?? null,
      cost_price:
        entry.new_cost_price !== undefined && entry.new_cost_price !== null
          ? entry.new_cost_price
          : prev?.cost_price ?? null,
      purchase_price:
        entry.new_purchase_price !== undefined && entry.new_purchase_price !== null
          ? entry.new_purchase_price
          : prev?.purchase_price ?? null,
    });

    result[idx] = enriched;
  }

  return result;
};

/**
 * Derive overall audit event classification for a ProductPriceHistoryDTO entry
 */
export const classifyHistoryEvent = (entry = {}) => {
  const sellingDelta = computePriceDelta(entry.old_selling_price, entry.new_selling_price);
  if (sellingDelta.kind === "initial") {
    return {
      key: "initial",
      label: "Initial Setup",
      badgeClass: DELTA_STYLES.initial.pill,
      rowAccent: DELTA_STYLES.initial.rowAccent,
    };
  }
  if (sellingDelta.kind === "increase") {
    return {
      key: "increase",
      label: "Price Increase",
      badgeClass: DELTA_STYLES.increase.pill,
      rowAccent: DELTA_STYLES.increase.rowAccent,
    };
  }
  if (sellingDelta.kind === "decrease") {
    return {
      key: "decrease",
      label: "Price Decrease",
      badgeClass: DELTA_STYLES.decrease.pill,
      rowAccent: DELTA_STYLES.decrease.rowAccent,
    };
  }

  // Fallback check MRP or cost change if selling didn't change
  const mrpDelta = computePriceDelta(entry.old_mrp, entry.new_mrp);
  const costDelta = computePriceDelta(entry.old_cost_price, entry.new_cost_price);
  const purDelta = computePriceDelta(entry.old_purchase_price, entry.new_purchase_price);
  if (
    mrpDelta.kind === "increase" ||
    costDelta.kind === "increase" ||
    purDelta.kind === "increase"
  ) {
    return {
      key: "increase",
      label: "MRP / Cost Up",
      badgeClass: DELTA_STYLES.increase.pill,
      rowAccent: DELTA_STYLES.increase.rowAccent,
    };
  }
  if (
    mrpDelta.kind === "decrease" ||
    costDelta.kind === "decrease" ||
    purDelta.kind === "decrease"
  ) {
    return {
      key: "decrease",
      label: "MRP / Cost Down",
      badgeClass: DELTA_STYLES.decrease.pill,
      rowAccent: DELTA_STYLES.decrease.rowAccent,
    };
  }

  return {
    key: "status",
    label: "Policy / Status Log",
    badgeClass: DELTA_STYLES.status.pill,
    rowAccent: DELTA_STYLES.status.rowAccent,
  };
};

/**
 * Returns true only when an audit history row reflects an actual monetary price change
 * (selling price, MRP, cost price, or purchase price changed from a prior rate).
 * Excludes initial price setups with no prior rates and status/no-op logs.
 */
export const isActualPriceChangeEntry = (entry = {}) => {
  const pairs = [
    [entry.old_selling_price, entry.new_selling_price],
    [entry.old_mrp, entry.new_mrp],
    [entry.old_cost_price, entry.new_cost_price],
    [entry.old_purchase_price, entry.new_purchase_price],
  ];
  const hadAnyOldRate = pairs.some(([oldVal]) => oldVal !== null && oldVal !== undefined);
  if (!hadAnyOldRate) return false;

  return pairs.some(([oldVal, newVal]) => {
    const o = oldVal !== null && oldVal !== undefined ? Number(oldVal) : null;
    const n = newVal !== null && newVal !== undefined ? Number(newVal) : null;
    return o !== n;
  });
};

export const computeMarginPct = (sellingPrice, costPrice) => {
  const sp = sellingPrice !== null && sellingPrice !== undefined ? Number(sellingPrice) : null;
  const cp = costPrice !== null && costPrice !== undefined ? Number(costPrice) : null;
  if (!sp || sp <= 0 || cp === null || Number.isNaN(cp)) return null;
  return Number((((sp - cp) / sp) * 100).toFixed(1));
};

export const toStartOfDayIso = (dateStr) => {
  if (!dateStr) return undefined;
  const [y, m, d] = dateStr.split("-").map(Number);
  if (!y || !m || !d) return undefined;
  return new Date(y, m - 1, d, 0, 0, 0, 0).toISOString();
};

export const toEndOfDayIso = (dateStr) => {
  if (!dateStr) return undefined;
  const [y, m, d] = dateStr.split("-").map(Number);
  if (!y || !m || !d) return undefined;
  return new Date(y, m - 1, d, 23, 59, 59, 999).toISOString();
};

export const getLocalDateInputString = (dateObj = new Date()) => {
  const pad = (n) => String(n).padStart(2, "0");
  return `${dateObj.getFullYear()}-${pad(dateObj.getMonth() + 1)}-${pad(dateObj.getDate())}`;
};

export const getPriceHistoryErrorMessage = (error, fallback = "Operation failed") => {
  const data = error?.response?.data;
  if (Array.isArray(data?.errors) && data.errors.length > 0) {
    const first = data.errors[0];
    if (typeof first === "string") return first;
    if (first?.message) return first.message;
  }
  return data?.message || error?.message || fallback;
};

export const exportPriceHistoryCsv = (rows = []) => {
  const headers = [
    "Audit ID",
    "Changed At",
    "Company",
    "Product",
    "Product Code",
    "Variant",
    "Variant SKU",
    "Price ID",
    "Price Tier",
    "Old Selling Price",
    "New Selling Price",
    "Old MRP",
    "New MRP",
    "Old Cost Price",
    "New Cost Price",
    "Old Purchase Price",
    "New Purchase Price",
    "Reason",
    "Changed By",
  ];

  const escapeCsv = (val) => {
    const str = val === null || val === undefined ? "" : String(val);
    if (str.includes(",") || str.includes('"') || str.includes("\n")) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const lines = [
    headers.join(","),
    ...rows.map((r) =>
      [
        r.id,
        r.changed_at || "",
        r.company_name || r.company_id || "",
        r.product_name || "",
        r.product_code || "",
        r.variant_name || "",
        r.variant_sku || r.variant_code || "",
        r.product_price_id || "",
        r.price_type || "",
        r.old_selling_price ?? "",
        r.new_selling_price ?? "",
        r.old_mrp ?? "",
        r.new_mrp ?? "",
        r.old_cost_price ?? "",
        r.new_cost_price ?? "",
        r.old_purchase_price ?? "",
        r.new_purchase_price ?? "",
        r.reason || "",
        r.changed_by_name || r.changed_by || "System",
      ]
        .map(escapeCsv)
        .join(",")
    ),
  ];

  const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.setAttribute("download", `price-history-${getLocalDateInputString()}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};
