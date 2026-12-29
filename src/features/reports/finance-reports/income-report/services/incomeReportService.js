import { formatCurrency } from "../../../shared/utils/reportFormatters.js";

export const INCOME_REPORT_FILTER_META = {
  id: "income",
  categoryId: "finance",
  supportsDateRange: true,
  supportsBranch: true,
  supportsSearch: false,
  supportsPagination: true,
  extraFilters: [],
};

export const INCOME_REPORT_COLUMNS = [
  { key: "date", label: "Date", format: "date" },
  { key: "sales_billed", label: "Sales Billed", align: "right", format: "currency" },
  { key: "immediate_collections", label: "POS Collections", align: "right", format: "currencyEmerald" },
  { key: "credit_collections", label: "Credit Recd", align: "right", format: "currency" },
  { key: "returns_amount", label: "Returns", align: "right", format: "currencyRose" },
  { key: "total_cash_bank_inflow", label: "Net Inflow", align: "right", format: "currencyStrong" },
];

export const buildIncomeSummaryCards = (s) => [
  {
    label: "Net Billed Income",
    value: s?.net_billed_income ?? 0,
    format: "currency",
    tone: "primary",
    subtitle: `Gross ₹${Number(s?.gross_sales_billed || 0).toLocaleString("en-IN")}`,
  },
  {
    label: "Total Collections",
    value: s?.total_collections ?? 0,
    format: "currency",
    tone: "emerald",
    subtitle: "POS + Credit receipts",
  },
  { label: "Net Cash Collected", value: s?.net_cash_collected ?? 0, format: "currency", tone: "emerald" },
  { label: "Returns Deducted", value: s?.sales_returns_amount ?? 0, format: "currency", tone: "rose" },
];

export const buildIncomeInsight = (s) =>
  `Total collections stand at ${formatCurrency(
    s?.total_collections ?? 0,
    false
  )}, yielding ${formatCurrency(s?.net_cash_collected ?? 0, false)} net cash inflow after returns.`;
