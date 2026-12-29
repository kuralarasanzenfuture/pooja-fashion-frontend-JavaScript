import { formatCurrency } from "../../../shared/utils/reportFormatters.js";

export const PROFIT_LOSS_FILTER_META = {
  id: "pl",
  categoryId: "finance",
  supportsDateRange: true,
  supportsBranch: true,
  supportsSearch: false,
  supportsPagination: false,
  extraFilters: [],
};

export const PROFIT_LOSS_COLUMNS = [
  { key: "month_key", label: "Month", format: "code" },
  { key: "invoice_count", label: "Bills", align: "right", format: "qty" },
  { key: "net_sales_revenue", label: "Net Revenue", align: "right", format: "currency" },
  { key: "cogs_amount", label: "COGS", align: "right", format: "currency" },
  { key: "gross_profit", label: "Gross Profit", align: "right", format: "currencyEmerald" },
  { key: "gross_margin_percentage", label: "Margin %", align: "right", format: "percent" },
];

export const buildProfitLossSummaryCards = (s) => [
  {
    label: "Net Sales Revenue",
    value: s?.net_sales_revenue ?? 0,
    format: "currency",
    tone: "primary",
    subtitle: `Tax ₹${Number(s?.sales_tax_collected || 0).toLocaleString("en-IN")}`,
  },
  { label: "Net COGS", value: s?.net_cogs ?? 0, format: "currency", tone: "neutral" },
  {
    label: "Gross Profit",
    value: s?.gross_profit ?? 0,
    format: "currency",
    tone: "emerald",
    subtitle: `${s?.gross_margin_percentage ?? 0}% gross margin`,
  },
  {
    label: "Net Profit",
    value: s?.net_profit ?? 0,
    format: "currency",
    tone: Number(s?.net_profit || 0) >= 0 ? "emerald" : "rose",
    subtitle: `${s?.net_margin_percentage ?? 0}% net margin`,
  },
];

export const buildProfitLossInsight = (s) =>
  `Net taxable revenue is ${formatCurrency(s?.net_sales_revenue ?? 0, false)}, delivering ${formatCurrency(
    s?.gross_profit ?? 0,
    false
  )} gross profit (${s?.gross_margin_percentage ?? 0}%) and ${formatCurrency(
    s?.net_profit ?? 0,
    false
  )} net profit.`;
