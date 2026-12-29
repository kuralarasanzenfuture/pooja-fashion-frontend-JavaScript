export const SUPPLIER_STATEMENTS_FILTER_META = {
  id: "statements",
  categoryId: "suppliers",
  supportsDateRange: true,
  supportsBranch: true,
  supportsSearch: true,
  supportsPagination: true,
  extraFilters: ["supplierSelect"],
  searchPlaceholder: "Search voucher #, supplier name or notes...",
};

export const getSupplierStatementColumns = (data) =>
  data?.supplier
    ? [
        { key: "transaction_no", label: "Voucher #", format: "code" },
        { key: "transaction_date", label: "Date", format: "date" },
        { key: "transaction_type", label: "Type", format: "badge" },
        { key: "reference_no", label: "Ref #", format: "mono" },
        { key: "credit_amount", label: "Credit (Billed)", align: "right", format: "currency" },
        { key: "debit_amount", label: "Debit (Paid)", align: "right", format: "currencyEmerald" },
        { key: "running_balance", label: "Balance", align: "right", format: "currencyStrong" },
      ]
    : [
        { key: "transaction_no", label: "Voucher #", format: "code" },
        { key: "supplier_name", label: "Supplier", format: "strongText" },
        { key: "transaction_date", label: "Date", format: "date" },
        { key: "transaction_type", label: "Type", format: "badge" },
        { key: "reference_no", label: "Ref #", format: "mono" },
        { key: "credit_amount", label: "Credit (Billed)", align: "right", format: "currency" },
        { key: "debit_amount", label: "Debit (Paid)", align: "right", format: "currencyEmerald" },
      ];

export const buildSupplierStatementSummaryCards = (s) =>
  s?.opening_balance !== undefined
    ? [
        { label: "Opening Balance", value: s.opening_balance, format: "currency", tone: "neutral" },
        {
          label: "Credits Billed",
          value: s.total_credits ?? 0,
          format: "currency",
          tone: "primary",
          subtitle: `${s?.entry_count ?? 0} entries`,
        },
        { label: "Debits Paid", value: s.total_debits ?? 0, format: "currency", tone: "emerald" },
        { label: "Closing Payable", value: s.closing_balance ?? 0, format: "currency", tone: "rose" },
      ]
    : [
        { label: "Ledger Entries", value: s?.total_entries ?? 0, format: "qty", tone: "primary" },
        { label: "Total Credits (Billed)", value: s?.total_credits ?? 0, format: "currency", tone: "neutral" },
        { label: "Total Debits (Paid)", value: s?.total_debits ?? 0, format: "currency", tone: "emerald" },
        { label: "Net Payable Change", value: s?.net_payable_change ?? 0, format: "currency", tone: "rose" },
      ];
