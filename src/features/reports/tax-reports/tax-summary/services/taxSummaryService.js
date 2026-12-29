import { formatCurrency } from "../../../shared/utils/reportFormatters.js";

export const TAX_SUMMARY_FILTER_META = {
  id: "summary",
  categoryId: "tax",
  supportsDateRange: true,
  supportsBranch: true,
  supportsSearch: false,
  supportsPagination: false,
  extraFilters: [],
};

export const TAX_SUMMARY_COLUMNS = [
  { key: "gst_rate", label: "GST Slab %", align: "right", format: "percent" },
  { key: "line_count", label: "Line Items", align: "right", format: "qty" },
  { key: "taxable_amount", label: "Taxable Value", align: "right", format: "currency" },
  { key: "cgst_amount", label: "CGST", align: "right", format: "currency" },
  { key: "sgst_amount", label: "SGST", align: "right", format: "currency" },
  { key: "igst_amount", label: "IGST", align: "right", format: "currency" },
  { key: "total_tax", label: "Total Tax", align: "right", format: "currencyStrong" },
];

export const buildTaxSummaryCards = (s) => [
  {
    label: "Net Output GST",
    value: s?.net_output_tax ?? 0,
    format: "currency",
    tone: "primary",
    subtitle: `${s?.sales_invoice_count ?? 0} sales bills`,
  },
  {
    label: "Net Input Credit (ITC)",
    value: s?.net_input_credit ?? 0,
    format: "currency",
    tone: "emerald",
    subtitle: `${s?.purchase_invoice_count ?? 0} purchase bills`,
  },
  {
    label: "Net GST Position",
    value: s?.net_gst_payable ?? 0,
    format: "currency",
    tone: Number(s?.net_gst_payable || 0) >= 0 ? "rose" : "emerald",
    subtitle: s?.tax_position === "INPUT_CREDIT_CARRYFORWARD" ? "ITC Carryforward" : "Tax Payable",
  },
];

export const buildTaxSummaryInsight = (s) =>
  s?.tax_position === "INPUT_CREDIT_CARRYFORWARD"
    ? `Input Credit (${formatCurrency(s.net_input_credit, false)}) exceeds Output GST (${formatCurrency(
        s.net_output_tax,
        false
      )}), leaving an ITC carryforward credit.`
    : `Net Output GST (${formatCurrency(s?.net_output_tax ?? 0, false)}) minus ITC (${formatCurrency(
        s?.net_input_credit ?? 0,
        false
      )}) results in ${formatCurrency(s?.net_gst_payable ?? 0, false)} payable.`;
