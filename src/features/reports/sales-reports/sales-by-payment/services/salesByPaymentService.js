export const PAYMENT_SALES_FILTER_META = {
  id: "payment",
  categoryId: "sales",
  supportsDateRange: true,
  supportsBranch: true,
  supportsSearch: false,
  supportsPagination: false,
  extraFilters: [],
};

export const PAYMENT_SALES_COLUMNS = [
  { key: "method_code", label: "Code", format: "code" },
  { key: "method_name", label: "Payment Method", format: "strongText" },
  { key: "method_type", label: "Type", format: "badge" },
  { key: "transaction_count", label: "Transactions", align: "right", format: "qty" },
  { key: "collected_amount", label: "Collected", align: "right", format: "currencyEmerald" },
  { key: "refunded_amount", label: "Refunded", align: "right", format: "currencyRose" },
  { key: "net_amount", label: "Net Amount", align: "right", format: "currencyStrong" },
  { key: "share_percentage", label: "Share", align: "right", format: "percent" },
];

export const buildPaymentSalesSummaryCards = (s) => [
  { label: "Total Collected", value: s?.total_collected ?? 0, format: "currency", tone: "primary", subtitle: `${s?.total_transactions ?? 0} txns` },
  { label: "Net Realized", value: s?.total_net_amount ?? 0, format: "currency", tone: "emerald", subtitle: `${s?.total_methods ?? 0} tenders` },
  { label: "Refunds Processed", value: s?.total_refunded ?? 0, format: "currency", tone: "rose" },
];
