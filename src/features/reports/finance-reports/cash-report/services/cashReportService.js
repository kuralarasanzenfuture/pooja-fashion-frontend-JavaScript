export const CASH_REPORT_FILTER_META = {
  id: "cash",
  categoryId: "finance",
  supportsDateRange: true,
  supportsBranch: true,
  supportsSearch: false,
  supportsPagination: true,
  extraFilters: [],
};

export const CASH_REPORT_COLUMNS = [
  { key: "transaction_date", label: "Date / Time", format: "dateTime" },
  { key: "direction", label: "Direction", format: "badge" },
  { key: "source_type", label: "Source", format: "text" },
  { key: "reference_no", label: "Reference #", format: "code" },
  { key: "amount", label: "Amount", align: "right", format: "currencyStrong" },
  { key: "notes", label: "Notes", format: "text" },
];

export const buildCashSummaryCards = (s) => [
  { label: "Net Cash Flow", value: s?.net_cash_flow ?? 0, format: "currency", tone: "primary" },
  {
    label: "Total Cash Inflow",
    value: s?.total_cash_inflow ?? 0,
    format: "currency",
    tone: "emerald",
    subtitle: `POS ₹${Number(s?.cash_sales_inflow || 0).toLocaleString("en-IN")}`,
  },
  {
    label: "Total Cash Outflow",
    value: s?.total_cash_outflow ?? 0,
    format: "currency",
    tone: "rose",
    subtitle: `Refunds ₹${Number(s?.cash_refunds_outflow || 0).toLocaleString("en-IN")}`,
  },
];
