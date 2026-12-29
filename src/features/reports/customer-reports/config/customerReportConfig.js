import { formatCurrency, formatQty } from "../../shared/utils/reportFormatters.js";

const kpi = (label, value, format = "currency", tone = "neutral", subtitle = "") => ({
  label,
  value,
  format,
  tone,
  subtitle,
});

export const CUSTOMER_REPORTS = [
  {
    id: "sales",
    categoryId: "customers",
    shortTitle: "Customer Sales",
    title: "Customer Sales Ranking",
    subtitle: "Top buyers by net revenue, bill frequency, average basket size & dues",
    endpoint: "customers/sales",
    supportsDateRange: true,
    supportsBranch: true,
    supportsSearch: true,
    supportsPagination: true,
    searchPlaceholder: "Search customer name, code or phone...",
    chart: {
      kind: "categorical",
      listKey: "items",
      labelKey: "display_name",
      valueKey: "net_sales",
      metricLabel: "Net sales",
      title: "Top Customers Net Sales",
    },
    buildInsight: (s) =>
      s?.total_customers
        ? `${formatQty(s.total_customers)} registered customers generated ${formatCurrency(
            s.total_net_sales,
            false
          )} across ${formatQty(s.total_invoices)} bills.`
        : "",
    buildSummaryCards: (s) => [
      kpi("Net Customer Sales", s?.total_net_sales ?? 0, "currency", "primary", `${s?.total_customers ?? 0} buyers`),
      kpi("Gross Sales", s?.total_gross_sales ?? 0, "currency", "neutral", `${s?.total_invoices ?? 0} bills`),
      kpi("Returns", s?.total_returns_amount ?? 0, "currency", "neutral"),
      kpi("Balance Due", s?.total_due_amount ?? 0, "currency", "rose"),
    ],
    columns: [
      { key: "customer_code", label: "Code", format: "code" },
      { key: "display_name", label: "Customer", format: "strongText" },
      { key: "phone", label: "Phone", format: "mono" },
      { key: "invoice_count", label: "Bills", align: "right", format: "qty" },
      { key: "average_bill_value", label: "Avg Bill", align: "right", format: "currency" },
      { key: "net_sales", label: "Net Sales", align: "right", format: "currencyStrong" },
      { key: "paid_amount", label: "Paid", align: "right", format: "currencyEmerald" },
      { key: "due_amount", label: "Due", align: "right", format: "currencyRose" },
    ],
  },
  {
    id: "due",
    categoryId: "customers",
    shortTitle: "Customer Due",
    title: "Customer Receivables / Due",
    subtitle: "Outstanding credit balances, credit limits & over-limit customer accounts",
    endpoint: "customers/due",
    supportsDateRange: false,
    supportsBranch: true,
    supportsSearch: true,
    supportsPagination: true,
    extraFilters: ["includeZero"],
    searchPlaceholder: "Search customer name, code or phone...",
    buildSummaryCards: (s) => [
      kpi("Total Receivable", s?.total_receivable ?? 0, "currency", "rose", `${s?.total_customers ?? 0} accounts`),
      kpi("Total Debits Billed", s?.total_debits ?? 0, "currency", "neutral"),
      kpi("Total Credits Paid", s?.total_credits ?? 0, "currency", "emerald"),
    ],
    columns: [
      { key: "customer_code", label: "Code", format: "code" },
      { key: "display_name", label: "Customer", format: "strongText" },
      { key: "phone", label: "Phone", format: "mono" },
      { key: "credit_limit", label: "Credit Limit", align: "right", format: "currency" },
      { key: "total_debits", label: "Billed (Dr)", align: "right", format: "currency" },
      { key: "total_credits", label: "Paid (Cr)", align: "right", format: "currencyEmerald" },
      { key: "balance_due", label: "Balance Due", align: "right", format: "currencyRose" },
      { key: "over_credit_limit", label: "Over Limit", format: "booleanFlag" },
    ],
  },
  {
    id: "statements",
    categoryId: "customers",
    shortTitle: "Statements",
    title: "Customer Ledger Statements",
    subtitle: "Pick a customer for opening-to-closing running statement or browse directory ledger",
    endpoint: "customers/statements",
    supportsDateRange: true,
    supportsBranch: true,
    supportsSearch: true,
    supportsPagination: true,
    extraFilters: ["customerSelect"],
    searchPlaceholder: "Search voucher #, customer name or notes...",
    buildSummaryCards: (s) =>
      s?.opening_balance !== undefined
        ? [
            kpi("Opening Balance", s.opening_balance, "currency", "neutral"),
            kpi("Debits Billed", s.total_debits ?? 0, "currency", "primary", `${s?.entry_count ?? 0} entries`),
            kpi("Credits Settled", s.total_credits ?? 0, "currency", "emerald"),
            kpi("Closing Balance", s.closing_balance ?? 0, "currency", "rose"),
          ]
        : [
            kpi("Ledger Entries", s?.total_entries ?? 0, "qty", "primary"),
            kpi("Total Debits", s?.total_debits ?? 0, "currency", "neutral"),
            kpi("Total Credits", s?.total_credits ?? 0, "currency", "emerald"),
            kpi("Net Balance Change", s?.net_balance_change ?? 0, "currency", "rose"),
          ],
    getColumns: (data) =>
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
          ],
  },
];
