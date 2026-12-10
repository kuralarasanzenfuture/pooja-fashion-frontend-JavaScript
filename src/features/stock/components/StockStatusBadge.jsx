import {
  STOCK_LOCATION_TYPE_LABELS,
  STOCK_LOCATION_TYPE_THEMES,
  STOCK_MOVEMENT_LABELS,
  STOCK_ADJUSTMENT_REASON_LABELS,
  STOCK_STATUS_META,
} from "../utils/stockHelper.js";

export default function StockStatusBadge({ status = "draft", className = "" }) {
  const key = String(status || "draft").toLowerCase();
  const meta = STOCK_STATUS_META[key] || {
    label: status || "Unknown",
    dot: "bg-slate-400",
    pill: "bg-base-200 text-base-content/70 border-base-300",
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold border ${meta.pill} ${className}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full ${meta.dot}`} />
      {meta.label}
    </span>
  );
}

export function LocationTypeBadge({ type = "warehouse", className = "" }) {
  const key = String(type || "warehouse").toLowerCase();
  const label = STOCK_LOCATION_TYPE_LABELS[key] || type;
  const theme = STOCK_LOCATION_TYPE_THEMES[key] || STOCK_LOCATION_TYPE_THEMES.warehouse;

  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-lg text-[11px] font-bold border ${theme} ${className}`}
    >
      {label}
    </span>
  );
}

export function MovementTypeBadge({ movementType = "opening_stock", className = "" }) {
  const key = String(movementType || "").toLowerCase();
  const isIn = /receipt|sale_return|transfer_in|adjustment_in|opening/.test(key);
  const label = STOCK_MOVEMENT_LABELS[key] || movementType;
  const pill = isIn
    ? "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800/40"
    : "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800/40";

  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-lg text-[11px] font-bold border ${pill} ${className}`}
    >
      {label}
    </span>
  );
}

export function AdjustmentReasonBadge({ reason = "correction", className = "" }) {
  const key = String(reason || "correction").toLowerCase();
  const label = STOCK_ADJUSTMENT_REASON_LABELS[key] || reason;
  const themes = {
    damaged: "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300",
    missing: "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300",
    excess: "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300",
    correction: "bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/40 dark:text-indigo-300",
    other: "bg-base-200 text-base-content/75 border-base-300",
  };

  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-lg text-[11px] font-bold border ${
        themes[key] || themes.other
      } ${className}`}
    >
      {label}
    </span>
  );
}
