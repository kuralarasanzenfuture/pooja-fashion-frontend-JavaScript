/**
 * Purchase Management Constants, Calculation Engines & Display Helpers
 * Matches backend Purchase Management validation, GST/cost rounding, and status machines.
 */

export const PURCHASE_ORDER_STATUSES = Object.freeze({
  DRAFT: "draft",
  SENT: "sent",
  APPROVED: "approved",
  PARTIALLY_RECEIVED: "partially_received",
  COMPLETED: "completed",
  CANCELLED: "cancelled",
});

export const GOODS_RECEIPT_STATUSES = Object.freeze({
  DRAFT: "draft",
  POSTED: "posted",
  CANCELLED: "cancelled",
});

export const PURCHASE_INVOICE_STATUSES = Object.freeze({
  DRAFT: "draft",
  POSTED: "posted",
  PARTIALLY_PAID: "partially_paid",
  PAID: "paid",
  CANCELLED: "cancelled",
});

export const PURCHASE_PAYMENT_METHODS = Object.freeze({
  CASH: "cash",
  UPI: "upi",
  CARD: "card",
  BANK_TRANSFER: "bank_transfer",
  CHEQUE: "cheque",
  OTHER: "other",
});

export const PURCHASE_PAYMENT_STATUSES = Object.freeze({
  DRAFT: "draft",
  POSTED: "posted",
  CANCELLED: "cancelled",
});

export const PURCHASE_RETURN_SETTLEMENT_TYPES = Object.freeze({
  SUPPLIER_CREDIT: "supplier_credit",
  REFUND: "refund",
  REPLACEMENT: "replacement",
});

export const PURCHASE_RETURN_STATUSES = Object.freeze({
  DRAFT: "draft",
  POSTED: "posted",
  CANCELLED: "cancelled",
});

export const PAYMENT_METHOD_LABELS = {
  cash: "Cash",
  upi: "UPI / QR",
  card: "Debit / Credit Card",
  bank_transfer: "Bank Transfer (NEFT/RTGS/IMPS)",
  cheque: "Cheque",
  other: "Other",
};

export const RETURN_SETTLEMENT_LABELS = {
  supplier_credit: "Supplier Credit (Adjust Payable)",
  refund: "Supplier Refund",
  replacement: "Stock Replacement",
};

export const PURCHASE_CODE_BADGE_CLASS =
  "inline-flex items-center gap-1.5 font-mono text-[11px] font-bold tracking-wide px-2.5 py-0.5 rounded-lg bg-gradient-to-r from-indigo-500/10 via-violet-500/10 to-purple-500/10 text-indigo-700 dark:text-indigo-300 border border-indigo-200/80 dark:border-indigo-700/50 shadow-sm";

export const PURCHASE_STATUS_META = {
  draft: {
    label: "Draft",
    dot: "bg-slate-400",
    pill: "bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800/70 dark:text-slate-300 dark:border-slate-700",
  },
  sent: {
    label: "Sent to Vendor",
    dot: "bg-sky-500",
    pill: "bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/40 dark:text-sky-300 dark:border-sky-800/40",
  },
  approved: {
    label: "Approved",
    dot: "bg-indigo-500",
    pill: "bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/40 dark:text-indigo-300 dark:border-indigo-800/40",
  },
  partially_received: {
    label: "Partial GRN",
    dot: "bg-amber-500",
    pill: "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800/40",
  },
  completed: {
    label: "Completed",
    dot: "bg-emerald-500",
    pill: "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800/40",
  },
  posted: {
    label: "Posted",
    dot: "bg-emerald-500",
    pill: "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800/40",
  },
  partially_paid: {
    label: "Partially Paid",
    dot: "bg-amber-500",
    pill: "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800/40",
  },
  paid: {
    label: "Paid",
    dot: "bg-teal-500",
    pill: "bg-teal-50 text-teal-700 border-teal-200 dark:bg-teal-950/40 dark:text-teal-300 dark:border-teal-800/40",
  },
  cancelled: {
    label: "Cancelled",
    dot: "bg-rose-500",
    pill: "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800/40",
  },
};

export const PAYMENT_METHOD_THEMES = {
  cash: "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800/40",
  upi: "bg-violet-50 text-violet-700 border-violet-200 dark:bg-violet-950/40 dark:text-violet-300 dark:border-violet-800/40",
  card: "bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/40 dark:text-sky-300 dark:border-sky-800/40",
  bank_transfer: "bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/40 dark:text-indigo-300 dark:border-indigo-800/40",
  cheque: "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800/40",
  other: "bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800/70 dark:text-slate-300 dark:border-slate-700",
};

export const RETURN_SETTLEMENT_THEMES = {
  supplier_credit:
    "bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/40 dark:text-indigo-300 dark:border-indigo-800/40",
  refund:
    "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800/40",
  replacement:
    "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800/40",
};

export const roundMoney = (val) => {
  const num = Number(val || 0);
  if (!Number.isFinite(num)) return 0;
  return Math.round((num + Number.EPSILON) * 100) / 100;
};

export const roundQty = (val) => {
  const num = Number(val || 0);
  if (!Number.isFinite(num)) return 0;
  return Math.round((num + Number.EPSILON) * 1000) / 1000;
};

export const formatCurrency = (amount, showFraction = true) => {
  if (amount === null || amount === undefined || isNaN(Number(amount))) {
    return "—";
  }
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

export const formatSupplierOption = (s, { includeOutstanding = false } = {}) => {
  const phone = s?.phone || s?.alternate_phone || "";
  const subParts = [
    s?.supplier_code || null,
    phone ? `Ph: ${phone}` : null,
    includeOutstanding ? `Due: ${formatCurrency(s?.outstanding_balance || 0)}` : null,
  ].filter(Boolean);
  const subText = subParts.join(" • ");

  return {
    value: String(s.id),
    label: s?.display_name || s?.supplier_name || `Supplier #${s.id}`,
    sub: subText,
    badge: [s?.supplier_code, phone].filter(Boolean).join(" • "),
  };
};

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
      "purchase_orders",
      "goods_receipts",
      "purchase_invoices",
      "purchase_payments",
      "purchase_payment_allocations",
      "allocations",
      "purchase_returns",
      "stock_locations",
      "branches",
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

export const extractPurchaseError = (err, fallback = "Operation failed. Please try again.") => {
  if (!err) return fallback;
  const data = err?.response?.data;
  if (Array.isArray(data?.errors) && data.errors.length > 0) {
    return data.errors.map((e) => e.message || e.msg || JSON.stringify(e)).join(" • ");
  }
  return data?.message || data?.error || err?.message || fallback;
};

/**
 * Compute live line & header totals for Purchase Orders
 */
export const computePurchaseOrderLine = (line) => {
  const qty = roundQty(line.ordered_quantity || 0);
  const unitCost = Number(line.unit_cost || 0);
  const gross = roundMoney(qty * unitCost);
  const discount = roundMoney(Math.min(gross, Number(line.discount_amount || 0)));
  const taxable = roundMoney(Math.max(0, gross - discount));
  const taxRate = Number(line.tax_rate || 0);
  const taxAmount = roundMoney((taxable * taxRate) / 100);
  const lineTotal = roundMoney(taxable + taxAmount);
  return { gross, discount, taxable, taxAmount, lineTotal };
};

export const computePurchaseOrderTotals = (lines = [], headerDiscountOverride = "") => {
  let subtotal = 0;
  let itemDiscountSum = 0;
  let taxAmount = 0;

  for (const line of lines) {
    const calc = computePurchaseOrderLine(line);
    subtotal += calc.gross;
    itemDiscountSum += calc.discount;
    taxAmount += calc.taxAmount;
  }

  subtotal = roundMoney(subtotal);
  itemDiscountSum = roundMoney(itemDiscountSum);
  taxAmount = roundMoney(taxAmount);

  const hasOverride =
    headerDiscountOverride !== "" &&
    headerDiscountOverride !== null &&
    headerDiscountOverride !== undefined;
  const discountAmount = hasOverride ? roundMoney(headerDiscountOverride) : itemDiscountSum;
  const grandTotal = roundMoney(Math.max(0, subtotal - discountAmount + taxAmount));

  return {
    subtotal,
    discount_amount: discountAmount,
    tax_amount: taxAmount,
    grand_total: grandTotal,
  };
};

/**
 * Compute live line & header totals for Purchase Invoices (CGST + SGST + IGST)
 */
export const computePurchaseInvoiceLine = (line) => {
  const qty = roundQty(line.quantity || 0);
  const unitCost = Number(line.unit_cost || 0);
  const gross = roundMoney(qty * unitCost);
  const discount = roundMoney(Math.min(gross, Number(line.discount_amount || 0)));
  const taxable = roundMoney(Math.max(0, gross - discount));
  const cgst = roundMoney(line.cgst_amount || 0);
  const sgst = roundMoney(line.sgst_amount || 0);
  const igst = roundMoney(line.igst_amount || 0);
  const lineTotal = roundMoney(taxable + cgst + sgst + igst);
  return { gross, discount, taxable, cgst, sgst, igst, lineTotal };
};

export const computePurchaseInvoiceTotals = (
  lines = [],
  { cess_amount = 0, freight_amount = 0, other_charges = 0, round_off = 0, discount_amount = "" } = {}
) => {
  let subtotal = 0;
  let itemDiscountSum = 0;
  let taxableSum = 0;
  let cgstSum = 0;
  let sgstSum = 0;
  let igstSum = 0;

  for (const line of lines) {
    const calc = computePurchaseInvoiceLine(line);
    subtotal += calc.gross;
    itemDiscountSum += calc.discount;
    taxableSum += calc.taxable;
    cgstSum += calc.cgst;
    sgstSum += calc.sgst;
    igstSum += calc.igst;
  }

  const hasDiscountOverride =
    discount_amount !== "" && discount_amount !== null && discount_amount !== undefined;
  const effectiveDiscount = hasDiscountOverride ? roundMoney(discount_amount) : roundMoney(itemDiscountSum);
  const cess = roundMoney(cess_amount || 0);
  const freight = roundMoney(freight_amount || 0);
  const other = roundMoney(other_charges || 0);
  const roundOffNum = roundMoney(round_off || 0);

  const linesNet = roundMoney(subtotal - effectiveDiscount + cgstSum + sgstSum + igstSum);
  const grandTotal = roundMoney(Math.max(0, linesNet + cess + freight + other + roundOffNum));

  return {
    subtotal: roundMoney(subtotal),
    discount_amount: effectiveDiscount,
    taxable_amount: roundMoney(taxableSum),
    cgst_amount: roundMoney(cgstSum),
    sgst_amount: roundMoney(sgstSum),
    igst_amount: roundMoney(igstSum),
    cess_amount: cess,
    freight_amount: freight,
    other_charges: other,
    round_off: roundOffNum,
    grand_total: grandTotal,
  };
};
