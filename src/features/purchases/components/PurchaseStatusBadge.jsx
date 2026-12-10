import {
  PURCHASE_STATUS_META,
  PAYMENT_METHOD_LABELS,
  PAYMENT_METHOD_THEMES,
  RETURN_SETTLEMENT_LABELS,
  RETURN_SETTLEMENT_THEMES,
} from "../utils/purchaseHelper.js";

export default function PurchaseStatusBadge({ status = "draft", className = "" }) {
  const key = String(status || "draft").toLowerCase();
  const meta = PURCHASE_STATUS_META[key] || {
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

export function PaymentMethodBadge({ method = "cash", className = "" }) {
  const key = String(method || "other").toLowerCase();
  const label = PAYMENT_METHOD_LABELS[key] || method || "Other";
  const theme = PAYMENT_METHOD_THEMES[key] || PAYMENT_METHOD_THEMES.other;

  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-lg text-[11px] font-bold border ${theme} ${className}`}
    >
      {label}
    </span>
  );
}

export function ReturnSettlementBadge({ settlementType = "supplier_credit", className = "" }) {
  const key = String(settlementType || "supplier_credit").toLowerCase();
  const shortLabels = {
    supplier_credit: "Supplier Credit",
    refund: "Refund",
    replacement: "Replacement",
  };
  const label = shortLabels[key] || RETURN_SETTLEMENT_LABELS[key] || settlementType;
  const theme = RETURN_SETTLEMENT_THEMES[key] || RETURN_SETTLEMENT_THEMES.supplier_credit;

  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-lg text-[11px] font-bold border ${theme} ${className}`}
    >
      {label}
    </span>
  );
}
