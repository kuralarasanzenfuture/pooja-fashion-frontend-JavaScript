export const CUSTOMER_STATEMENTS_FILTER_META = {
  id: "statements",
  categoryId: "customers",
  supportsDateRange: true,
  supportsBranch: true,
  supportsSearch: true,
  supportsPagination: true,
  extraFilters: ["customerSelect"],
  searchPlaceholder: "Search voucher #, customer name or notes...",
};

export const getCustomerStatementColumns = (data) =>
  data?.customer
    ? [
        { key: "transaction_no", label: "Voucher #", format: "code" },
        { key: "transaction_date", label: "Date", format: "dateTime" },
        { key: "transaction_type", label: "Type", format: "badge" },
        { key: "reference_no", label: "Ref #", format: "mono" },
        { key: "debit_amount", label: "Debit (Dr)", align: "right", format: "currency" },
        { key: "credit_amount", label: "Credit (Cr)", align: "right", format: "currencyEmerald" },
        { key: "running_balance", label: "Balance", align: "right", format: "currencyStrong" },
      ]
    : [
        { key: "transaction_no", label: "Voucher #", format: "code" },
        { key: "display_name", label: "Customer", format: "strongText" },
        { key: "transaction_date", label: "Date", format: "dateTime" },
        { key: "transaction_type", label: "Type", format: "badge" },
        { key: "reference_no", label: "Ref #", format: "mono" },
        { key: "debit_amount", label: "Debit (Dr)", align: "right", format: "currency" },
        { key: "credit_amount", label: "Credit (Cr)", align: "right", format: "currencyEmerald" },
      ];

export const buildCustomerStatementSummaryCards = (s) =>
  s?.opening_balance !== undefined
    ? [
        { label: "Opening Balance", value: s.opening_balance, format: "currency", tone: "neutral" },
        {
          label: "Debits Billed",
          value: s.total_debits ?? 0,
          format: "currency",
          tone: "primary",
          subtitle: `${s?.entry_count ?? 0} entries`,
        },
        { label: "Credits Settled", value: s.total_credits ?? 0, format: "currency", tone: "emerald" },
        { label: "Closing Balance", value: s.closing_balance ?? 0, format: "currency", tone: "rose" },
      ]
    : [
        { label: "Ledger Entries", value: s?.total_entries ?? 0, format: "qty", tone: "primary" },
        { label: "Total Debits", value: s?.total_debits ?? 0, format: "currency", tone: "neutral" },
        { label: "Total Credits", value: s?.total_credits ?? 0, format: "currency", tone: "emerald" },
        { label: "Net Balance Change", value: s?.net_balance_change ?? 0, format: "currency", tone: "rose" },
      ];
