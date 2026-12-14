import {
  POS_STATUS_META,
  PAYMENT_METHOD_TYPE_LABELS,
  SALE_TYPE_LABELS,
  STOCK_DISPOSITION_LABELS,
} from "../utils/posHelper.js";

export default function PosStatusBadge({ status = "draft", className = "" }) {
  const key = String(status || "draft").toLowerCase();
  const meta = POS_STATUS_META[key] || {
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

const METHOD_THEMES = {
  cash: "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300",
  upi: "bg-violet-50 text-violet-700 border-violet-200 dark:bg-violet-950/40 dark:text-violet-300",
  card: "bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/40 dark:text-indigo-300",
  bank_transfer: "bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/40 dark:text-sky-300",
  cheque: "bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800/60 dark:text-slate-300",
  customer_credit: "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300",
  gift_card: "bg-pink-50 text-pink-700 border-pink-200 dark:bg-pink-950/40 dark:text-pink-300",
  other: "bg-base-200 text-base-content/70 border-base-300",
};

export function PaymentMethodTypeBadge({ type = "cash", className = "" }) {
  const key = String(type || "other").toLowerCase();
  const label = PAYMENT_METHOD_TYPE_LABELS[key] || type;
  const theme = METHOD_THEMES[key] || METHOD_THEMES.other;

  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-lg text-[11px] font-bold border ${theme} ${className}`}
    >
      {label}
    </span>
  );
}

export function SaleTypeBadge({ saleType = "pos", className = "" }) {
  const key = String(saleType || "pos").toLowerCase();
  const label = SALE_TYPE_LABELS[key] || saleType;
  const pill =
    key === "invoice"
      ? "bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/40 dark:text-indigo-300"
      : "bg-teal-50 text-teal-700 border-teal-200 dark:bg-teal-950/40 dark:text-teal-300";

  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded-lg text-[11px] font-bold border ${pill} ${className}`}
    >
      {label}
    </span>
  );
}

const DISPOSITION_THEMES = {
  resalable: "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300",
  damaged: "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300",
  quarantine: "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300",
  no_restock: "bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800/70 dark:text-slate-300",
};

export function DispositionBadge({ disposition = "resalable", className = "" }) {
  const key = String(disposition || "resalable").toLowerCase();
  const label = STOCK_DISPOSITION_LABELS[key] || disposition;
  const theme = DISPOSITION_THEMES[key] || DISPOSITION_THEMES.resalable;

  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-lg text-[11px] font-bold border ${theme} ${className}`}
    >
      {label}
    </span>
  );
}
