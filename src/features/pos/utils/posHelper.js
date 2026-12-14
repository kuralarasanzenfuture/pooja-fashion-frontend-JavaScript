/**
 * POS & Sales Management Constants, Status Badges, Tax Math & Helpers
 * Mirrors backend modules/POS rules cleanly.
 */

export const POS_SESSION_STATUSES = Object.freeze({
  OPEN: "open",
  CLOSED: "closed",
  CANCELLED: "cancelled",
});

export const PAYMENT_METHOD_TYPES = Object.freeze({
  CASH: "cash",
  UPI: "upi",
  CARD: "card",
  BANK_TRANSFER: "bank_transfer",
  CHEQUE: "cheque",
  CUSTOMER_CREDIT: "customer_credit",
  GIFT_CARD: "gift_card",
  OTHER: "other",
});

export const PAYMENT_METHOD_TYPE_LABELS = {
  cash: "Cash Drawer",
  upi: "UPI / QR",
  card: "Debit / Credit Card",
  bank_transfer: "Bank Transfer / NEFT",
  cheque: "Cheque",
  customer_credit: "Customer Credit / Khata",
  gift_card: "Gift Voucher",
  other: "Other Tender",
};

export const SALE_TYPES = Object.freeze({
  POS: "pos",
  INVOICE: "invoice",
});

export const SALE_TYPE_LABELS = {
  pos: "POS Receipt",
  invoice: "Tax Invoice",
};

export const SALE_STATUSES = Object.freeze({
  DRAFT: "draft",
  HELD: "held",
  POSTED: "posted",
  PARTIALLY_RETURNED: "partially_returned",
  RETURNED: "returned",
  CANCELLED: "cancelled",
});

export const SALES_RETURN_REASONS = Object.freeze({
  DEFECTIVE: "defective",
  WRONG_SIZE: "wrong_size",
  WRONG_PRODUCT: "wrong_product",
  CUSTOMER_CHANGED_MIND: "customer_changed_mind",
  QUALITY_ISSUE: "quality_issue",
  OTHER: "other",
});

export const SALES_RETURN_REASON_LABELS = {
  defective: "Defective Piece",
  wrong_size: "Wrong Size / Fit",
  wrong_product: "Wrong Item Delivered",
  customer_changed_mind: "Customer Changed Mind",
  quality_issue: "Quality Issue",
  other: "Other Reason",
};

export const SALES_RETURN_SETTLEMENT_TYPES = Object.freeze({
  REFUND: "refund",
  CUSTOMER_CREDIT: "customer_credit",
  EXCHANGE: "exchange",
});

export const SALES_RETURN_SETTLEMENT_LABELS = {
  refund: "Cash / Bank Refund",
  customer_credit: "Credit to Customer Ledger",
  exchange: "Exchange Settlement",
};

export const SALES_RETURN_STATUSES = Object.freeze({
  DRAFT: "draft",
  POSTED: "posted",
  CANCELLED: "cancelled",
});

export const STOCK_DISPOSITIONS = Object.freeze({
  RESALABLE: "resalable",
  DAMAGED: "damaged",
  QUARANTINE: "quarantine",
  NO_RESTOCK: "no_restock",
});

export const STOCK_DISPOSITION_LABELS = {
  resalable: "Resalable (Restock Shelf)",
  damaged: "Damaged (Damaged Bin)",
  quarantine: "Quarantine / QC",
  no_restock: "No Restock",
};

export const SALES_RETURN_REASON_OPTIONS = Object.freeze(
  Object.entries(SALES_RETURN_REASON_LABELS).map(([value, label]) => ({ value, label }))
);

export const STOCK_DISPOSITION_OPTIONS = Object.freeze(
  Object.entries(STOCK_DISPOSITION_LABELS).map(([value, label]) => ({ value, label }))
);

export const POS_PRICE_TIER_OPTIONS = Object.freeze([
  { value: "RETAIL", label: "Retail MRP / Counter Price" },
  { value: "WHOLESALE", label: "Wholesale Rate" },
  { value: "SPECIAL", label: "VIP / Special Rate" },
  { value: "ONLINE", label: "Online Store Price" },
]);

export const SALES_EXCHANGE_STATUSES = Object.freeze({
  DRAFT: "draft",
  POSTED: "posted",
  CANCELLED: "cancelled",
});

export const EXCHANGE_DIFFERENCE_SETTLEMENTS = Object.freeze({
  AUTO: "auto",
  REFUND: "refund",
  CUSTOMER_CREDIT: "customer_credit",
});

export const DEFAULT_PAYMENT_METHODS_SEED = Object.freeze([
  {
    seq: 1,
    method_code: "CASH",
    method_name: "Cash",
    method_type: PAYMENT_METHOD_TYPES.CASH,
    requires_reference: false,
    display_order: 1,
    description: "Direct till drawer currency collection",
  },
  {
    seq: 2,
    method_code: "UPI",
    method_name: "UPI Payment",
    method_type: PAYMENT_METHOD_TYPES.UPI,
    requires_reference: true,
    display_order: 2,
    description: "PhonePe, GPay, Paytm & QR scan payments",
  },
  {
    seq: 3,
    method_code: "CARD",
    method_name: "Debit/Credit Card",
    method_type: PAYMENT_METHOD_TYPES.CARD,
    requires_reference: true,
    display_order: 3,
    description: "Swipe / tap debit & credit card terminals",
  },
  {
    seq: 4,
    method_code: "BANK",
    method_name: "Bank Transfer",
    method_type: PAYMENT_METHOD_TYPES.BANK_TRANSFER,
    requires_reference: true,
    display_order: 4,
    description: "NEFT, RTGS & IMPS direct bank settlements",
  },
  {
    seq: 5,
    method_code: "CREDIT",
    method_name: "Customer Credit",
    method_type: PAYMENT_METHOD_TYPES.CUSTOMER_CREDIT,
    requires_reference: false,
    display_order: 5,
    description: "Khata / Pay-later customer account balance",
  },
]);

export const POS_CODE_BADGE_CLASS =
  "inline-flex items-center gap-1.5 font-mono text-[11px] font-bold tracking-wide px-2.5 py-0.5 rounded-lg bg-gradient-to-r from-indigo-500/10 via-violet-500/10 to-purple-500/10 text-indigo-700 dark:text-indigo-300 border border-indigo-200/80 dark:border-indigo-700/50 shadow-sm";

export const POS_STATUS_META = {
  open: {
    label: "Shift Open",
    dot: "bg-emerald-500",
    pill: "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800/40",
  },
  closed: {
    label: "Shift Closed",
    dot: "bg-slate-400",
    pill: "bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800/70 dark:text-slate-300 dark:border-slate-700",
  },
  draft: {
    label: "Draft",
    dot: "bg-slate-400",
    pill: "bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800/70 dark:text-slate-300 dark:border-slate-700",
  },
  held: {
    label: "On Hold",
    dot: "bg-amber-500",
    pill: "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800/40",
  },
  posted: {
    label: "Posted",
    dot: "bg-emerald-500",
    pill: "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800/40",
  },
  partially_returned: {
    label: "Partially Returned",
    dot: "bg-indigo-500",
    pill: "bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/40 dark:text-indigo-300 dark:border-indigo-800/40",
  },
  returned: {
    label: "Returned",
    dot: "bg-violet-500",
    pill: "bg-violet-50 text-violet-700 border-violet-200 dark:bg-violet-950/40 dark:text-violet-300 dark:border-violet-800/40",
  },
  cancelled: {
    label: "Cancelled",
    dot: "bg-rose-500",
    pill: "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800/40",
  },
};

const roundWithDecimals = (val, decimals) => {
  const num = Number(val || 0);
  if (!Number.isFinite(num) || num === 0) return 0;
  const factor = 10 ** decimals;
  return Math.sign(num) * (Math.round(Math.abs(num) * factor + 1e-9) / factor);
};

export const roundMoney = (val) => roundWithDecimals(val, 2);
export const roundQty = (val) => roundWithDecimals(val, 3);

/**
 * Deterministic client preview matching backend computeSaleLineAndTotals().
 */
export const computePosTotals = (
  lines = [],
  { bill_discount_amount = 0, cess_amount = 0, round_off = 0, auto_round_off = false } = {}
) => {
  let totalQuantity = 0;
  let subtotal = 0;
  let itemDiscountTotal = 0;
  let taxableTotal = 0;
  let cgstTotal = 0;
  let sgstTotal = 0;
  let igstTotal = 0;
  let linesSum = 0;

  const normalizedLines = lines.map((line) => {
    const qty = roundQty(line.quantity || 0);
    const unitPrice = roundMoney(line.unit_price || 0);
    const gross = roundMoney(qty * unitPrice);
    const discount = Math.min(gross, roundMoney(line.discount_amount || 0));
    const taxable = roundMoney(gross - discount);

    const cgstRate = Number(line.cgst_rate || 0);
    const sgstRate = Number(line.sgst_rate || 0);
    const igstRate = Number(line.igst_rate || 0);

    const cgstAmt = roundMoney((taxable * cgstRate) / 100);
    const sgstAmt = roundMoney((taxable * sgstRate) / 100);
    const igstAmt = roundMoney((taxable * igstRate) / 100);
    const lineTotal = roundMoney(taxable + cgstAmt + sgstAmt + igstAmt);

    totalQuantity = roundQty(totalQuantity + qty);
    subtotal = roundMoney(subtotal + gross);
    itemDiscountTotal = roundMoney(itemDiscountTotal + discount);
    taxableTotal = roundMoney(taxableTotal + taxable);
    cgstTotal = roundMoney(cgstTotal + cgstAmt);
    sgstTotal = roundMoney(sgstTotal + sgstAmt);
    igstTotal = roundMoney(igstTotal + igstAmt);
    linesSum = roundMoney(linesSum + lineTotal);

    return {
      ...line,
      gross_amount: gross,
      taxable_amount: taxable,
      cgst_amount: cgstAmt,
      sgst_amount: sgstAmt,
      igst_amount: igstAmt,
      line_total: lineTotal,
    };
  });

  const billDiscount = Math.min(linesSum, roundMoney(bill_discount_amount || 0));
  const cess = roundMoney(cess_amount || 0);
  const rawGrand = roundMoney(Math.max(0, linesSum - billDiscount + cess));
  const computedRoundOff = auto_round_off
    ? roundMoney(Math.round(rawGrand) - rawGrand)
    : roundMoney(round_off || 0);
  const grandTotal = roundMoney(Math.max(0, rawGrand + computedRoundOff));

  return {
    lines: normalizedLines,
    totals: {
      item_count: normalizedLines.length,
      total_quantity: totalQuantity,
      subtotal,
      item_discount_amount: itemDiscountTotal,
      bill_discount_amount: billDiscount,
      taxable_amount: taxableTotal,
      cgst_amount: cgstTotal,
      sgst_amount: sgstTotal,
      igst_amount: igstTotal,
      total_tax: roundMoney(cgstTotal + sgstTotal + igstTotal + cess),
      cess_amount: cess,
      round_off: computedRoundOff,
      grand_total: grandTotal,
    },
  };
};

/**
 * Deterministic client preview matching backend prepareReturnLinesInTransaction().
 */
export const computeReturnTotals = (saleItems = [], lineEdits = {}) => {
  let itemCount = 0;
  let totalQuantity = 0;
  let subtotal = 0;
  let discountTotal = 0;
  let taxableTotal = 0;
  let cgstTotal = 0;
  let sgstTotal = 0;
  let igstTotal = 0;
  let taxTotal = 0;
  let grandTotal = 0;

  const lines = saleItems.map((origItem) => {
    const edit = lineEdits[origItem.id] || lineEdits[String(origItem.id)] || {};
    const origQty = roundQty(origItem.quantity || 0);
    const alreadyReturned = roundQty(origItem.returned_quantity || 0);
    const remainingQty = Math.max(0, roundQty(origQty - alreadyReturned));
    const retQty = Math.min(remainingQty, Math.max(0, roundQty(edit.qty ?? 0)));

    const isFullLine = origQty > 0 && Math.abs(retQty - origQty) < 0.0001;
    const ratio = origQty > 0 && retQty > 0 ? retQty / origQty : 0;

    const unitPrice = roundMoney(origItem.unit_price || 0);
    const grossAmount = roundMoney(unitPrice * retQty);
    const discountAmount =
      retQty <= 0
        ? 0
        : isFullLine
        ? roundMoney(origItem.discount_amount || 0)
        : roundMoney(Number(origItem.discount_amount || 0) * ratio);
    const taxableAmount = roundMoney(Math.max(0, grossAmount - discountAmount));

    const origCgst = roundMoney(origItem.cgst_amount || 0);
    const origSgst = roundMoney(origItem.sgst_amount || 0);
    const origIgst = roundMoney(origItem.igst_amount || 0);
    const origTaxSum = roundMoney(origCgst + origSgst + origIgst);

    const cgstAmount = retQty <= 0 ? 0 : isFullLine ? origCgst : roundMoney(origCgst * ratio);
    const sgstAmount = retQty <= 0 ? 0 : isFullLine ? origSgst : roundMoney(origSgst * ratio);
    const igstAmount = retQty <= 0 ? 0 : isFullLine ? origIgst : roundMoney(origIgst * ratio);
    const taxAmount = retQty <= 0 ? 0 : isFullLine ? origTaxSum : roundMoney(origTaxSum * ratio);
    const lineTotal = roundMoney(taxableAmount + taxAmount);

    if (retQty > 0) {
      itemCount += 1;
      totalQuantity = roundQty(totalQuantity + retQty);
      subtotal = roundMoney(subtotal + grossAmount);
      discountTotal = roundMoney(discountTotal + discountAmount);
      taxableTotal = roundMoney(taxableTotal + taxableAmount);
      cgstTotal = roundMoney(cgstTotal + cgstAmount);
      sgstTotal = roundMoney(sgstTotal + sgstAmount);
      igstTotal = roundMoney(igstTotal + igstAmount);
      taxTotal = roundMoney(taxTotal + taxAmount);
      grandTotal = roundMoney(grandTotal + lineTotal);
    }

    const totalGstRate =
      Number(origItem.cgst_rate || 0) +
      Number(origItem.sgst_rate || 0) +
      Number(origItem.igst_rate || 0);

    return {
      ...origItem,
      orig_qty: origQty,
      already_returned: alreadyReturned,
      remaining_qty: remainingQty,
      return_qty: retQty,
      stock_disposition: edit.disposition || STOCK_DISPOSITIONS.RESALABLE,
      remarks: edit.remarks || "",
      gst_rate: Number(totalGstRate.toFixed(2)),
      gross_amount: grossAmount,
      return_discount_amount: discountAmount,
      return_taxable_amount: taxableAmount,
      return_cgst_amount: cgstAmount,
      return_sgst_amount: sgstAmount,
      return_igst_amount: igstAmount,
      return_tax_amount: taxAmount,
      return_line_total: lineTotal,
    };
  });

  return {
    lines,
    activeLines: lines.filter((l) => l.return_qty > 0),
    totals: {
      item_count: itemCount,
      total_quantity: totalQuantity,
      subtotal,
      discount_amount: discountTotal,
      taxable_amount: taxableTotal,
      cgst_amount: cgstTotal,
      sgst_amount: sgstTotal,
      igst_amount: igstTotal,
      tax_amount: taxTotal,
      grand_total: grandTotal,
    },
  };
};

/**
 * Matches a scanned barcode, SKU, or catalog-resolved variant ID against bill items.
 * Prefers lines that still have remaining returnable quantity.
 */
export const findSaleItemForScan = (
  saleItems = [],
  rawQuery = "",
  resolvedVariantIds = [],
  lineEdits = {}
) => {
  const q = String(rawQuery || "").trim().toLowerCase();
  if (!q && (!Array.isArray(resolvedVariantIds) || resolvedVariantIds.length === 0)) {
    return { item: null, exhausted: false, remaining: 0 };
  }

  const pickCandidate = (matches) => {
    if (!matches || matches.length === 0) return null;
    const withRoom = matches.find((it) => {
      const rem = Math.max(0, roundQty(Number(it.quantity || 0) - Number(it.returned_quantity || 0)));
      const cur = Math.max(
        0,
        roundQty(lineEdits[it.id]?.qty ?? lineEdits[String(it.id)]?.qty ?? 0)
      );
      return rem - cur > 0.0001;
    });
    const chosen = withRoom || matches[0];
    const remaining = Math.max(
      0,
      roundQty(Number(chosen.quantity || 0) - Number(chosen.returned_quantity || 0))
    );
    const cur = Math.max(
      0,
      roundQty(lineEdits[chosen.id]?.qty ?? lineEdits[String(chosen.id)]?.qty ?? 0)
    );
    return { item: chosen, exhausted: remaining - cur <= 0.0001, remaining };
  };

  if (q) {
    const exactBarcode = saleItems.filter(
      (it) => it.barcode_snapshot && String(it.barcode_snapshot).trim().toLowerCase() === q
    );
    if (exactBarcode.length > 0) return pickCandidate(exactBarcode);

    const exactSku = saleItems.filter(
      (it) => it.sku_snapshot && String(it.sku_snapshot).trim().toLowerCase() === q
    );
    if (exactSku.length > 0) return pickCandidate(exactSku);
  }

  if (Array.isArray(resolvedVariantIds) && resolvedVariantIds.length > 0) {
    const idSet = new Set(resolvedVariantIds.map((v) => String(v)));
    const byVariant = saleItems.filter((it) => idSet.has(String(it.variant_id)));
    if (byVariant.length > 0) return pickCandidate(byVariant);
  }

  if (q) {
    const partial = saleItems.filter((it) => {
      const text = `${it.barcode_snapshot || ""} ${it.sku_snapshot || ""} ${
        it.product_name_snapshot || ""
      } ${it.variant_name_snapshot || ""}`.toLowerCase();
      return text.includes(q);
    });
    if (partial.length === 1) return pickCandidate(partial);
  }

  return { item: null, exhausted: false, remaining: 0 };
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
      "registers",
      "pos_registers",
      "sessions",
      "pos_sessions",
      "payment_methods",
      "methods",
      "sales",
      "sales_returns",
      "sales_exchanges",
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

export const extractPosError = (err, fallback = "POS operation failed. Please try again.") => {
  if (!err) return fallback;
  const data = err?.response?.data;
  if (Array.isArray(data?.errors) && data.errors.length > 0) {
    return data.errors.map((e) => e.message || e.msg || JSON.stringify(e)).join(" • ");
  }
  return data?.message || data?.error || err?.message || fallback;
};

export const formatCustomerOption = (c) => ({
  value: String(c.id),
  label: `${c.display_name || c.customer_name || c.name || "Customer"}${
    c.phone ? ` • ${c.phone}` : ""
  }`,
  sub: [
    c.customer_code || null,
    c.customer_type ? c.customer_type.toUpperCase() : null,
    c.outstanding_balance > 0 ? `Due: ₹${Number(c.outstanding_balance).toFixed(2)}` : null,
  ]
    .filter(Boolean)
    .join(" • "),
});

export const formatCatalogOption = (item) => ({
  value: String(item.variant_id),
  label: `${item.product_name || "Product"}${
    item.variant_name ? ` — ${item.variant_name}` : ""
  }`,
  sub: [
    item.sku || item.variant_code || null,
    item.barcode ? `Bar: ${item.barcode}` : null,
    item.selling_price !== null && item.selling_price !== undefined
      ? `₹${item.selling_price}`
      : null,
    `Avail: ${formatQty(item.available_quantity ?? 0)}`,
  ]
    .filter(Boolean)
    .join(" • "),
});

/**
 * Normalizes /api/companies DTOs (camelCase or snake_case) into filter dropdown options.
 */
export const buildCompanyFilterOptions = (companiesResp, allLabel = "All Companies") => [
  { value: "", label: allLabel },
  ...extractList(companiesResp, ["companies"]).map((c) => ({
    value: String(c.id),
    label:
      c.companyName ||
      c.company_name ||
      c.displayName ||
      c.legalName ||
      c.name ||
      `Company #${c.id}`,
    badge: c.companyCode || c.company_code || undefined,
  })),
];
