import { formatCurrency, formatQty } from "../../../shared/utils/reportFormatters.js";

export const PURCHASE_SUMMARY_FILTER_META = {
  id: "summary",
  categoryId: "purchases",
  supportsDateRange: true,
  supportsBranch: true,
  supportsSearch: false,
  supportsPagination: true,
  extraFilters: [],
};

export const PURCHASE_SUMMARY_COLUMNS = [
  { key: "date", label: "Invoice Date", format: "date" },
  { key: "invoice_count", label: "Invoices", align: "right", format: "qty" },
  { key: "taxable_amount", label: "Taxable", align: "right", format: "currency" },
  { key: "tax_amount", label: "Input Tax", align: "right", format: "currency" },
  { key: "gross_purchases", label: "Gross Purchase", align: "right", format: "currencyStrong" },
];

export const buildPurchaseSummaryCards = (s) => [
  {
    label: "Net Purchases",
    value: s?.net_purchases ?? 0,
    format: "currency",
    tone: "primary",
    subtitle: `${s?.total_invoices ?? 0} invoices • ${s?.grn_count ?? 0} GRNs`,
  },
  {
    label: "Total Paid",
    value: s?.total_paid ?? 0,
    format: "currency",
    tone: "emerald",
    subtitle: `${s?.total_po_count ?? 0} purchase orders`,
  },
  { label: "Payable Due", value: s?.outstanding_payable ?? 0, format: "currency", tone: "rose" },
  {
    label: "Returns Credit",
    value: s?.returns_amount ?? 0,
    format: "currency",
    tone: "neutral",
    subtitle: `Tax ₹${Number(s?.tax_amount || 0).toLocaleString("en-IN")}`,
  },
];

export const buildPurchaseSummaryInsight = (s) =>
  s?.total_invoices
    ? `Total net purchases stand at ${formatCurrency(s.net_purchases, false)} across ${formatQty(
        s.total_invoices
      )} supplier bills, with ${formatCurrency(s.outstanding_payable, false)} still payable.`
    : "";
