export const CUSTOMER_DUE_FILTER_META = {
  id: "due",
  categoryId: "customers",
  supportsDateRange: false,
  supportsBranch: true,
  supportsSearch: true,
  supportsPagination: true,
  extraFilters: ["includeZero"],
  searchPlaceholder: "Search customer name, code or phone...",
};

export const CUSTOMER_DUE_COLUMNS = [
  { key: "customer_code", label: "Code", format: "code" },
  { key: "display_name", label: "Customer", format: "strongText" },
  { key: "phone", label: "Phone", format: "mono" },
  { key: "credit_limit", label: "Credit Limit", align: "right", format: "currency" },
  { key: "total_debits", label: "Billed (Dr)", align: "right", format: "currency" },
  { key: "total_credits", label: "Paid (Cr)", align: "right", format: "currencyEmerald" },
  { key: "balance_due", label: "Balance Due", align: "right", format: "currencyRose" },
  { key: "over_credit_limit", label: "Over Limit", format: "booleanFlag" },
];

export const buildCustomerDueSummaryCards = (s) => [
  {
    label: "Total Receivable",
    value: s?.total_receivable ?? 0,
    format: "currency",
    tone: "rose",
    subtitle: `${s?.total_customers ?? 0} accounts`,
  },
  { label: "Total Debits Billed", value: s?.total_debits ?? 0, format: "currency", tone: "neutral" },
  { label: "Total Credits Paid", value: s?.total_credits ?? 0, format: "currency", tone: "emerald" },
];
