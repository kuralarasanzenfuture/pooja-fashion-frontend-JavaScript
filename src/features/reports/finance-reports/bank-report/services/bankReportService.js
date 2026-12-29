export const BANK_REPORT_FILTER_META = {
  id: "bank",
  categoryId: "finance",
  supportsDateRange: true,
  supportsBranch: true,
  supportsSearch: false,
  supportsPagination: true,
  extraFilters: [],
};

export const BANK_REPORT_COLUMNS = [
  { key: "transaction_date", label: "Date / Time", format: "dateTime" },
  { key: "direction", label: "Direction", format: "badge" },
  { key: "payment_method", label: "Method", format: "badge" },
  { key: "bank_account_name", label: "Bank Account", format: "strongText" },
  { key: "reference_no", label: "Reference #", format: "code" },
  { key: "amount", label: "Amount", align: "right", format: "currencyStrong" },
];

export const buildBankSummaryCards = (s) => [
  {
    label: "Bank Current Balance",
    value: s?.total_current_bank_balance ?? 0,
    format: "currency",
    tone: "primary",
    subtitle: `${s?.active_bank_accounts ?? 0} active accounts`,
  },
  { label: "Total Bank Inflow", value: s?.total_bank_inflow ?? 0, format: "currency", tone: "emerald" },
  { label: "Total Bank Outflow", value: s?.total_bank_outflow ?? 0, format: "currency", tone: "rose" },
  { label: "Net Bank Flow", value: s?.net_bank_flow ?? 0, format: "currency", tone: "neutral" },
];
