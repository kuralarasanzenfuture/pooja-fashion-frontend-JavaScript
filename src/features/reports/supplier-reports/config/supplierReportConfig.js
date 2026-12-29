import { formatCurrency, formatQty } from "../../shared/utils/reportFormatters.js";

const kpi = (label, value, format = "currency", tone = "neutral", subtitle = "") => ({
  label,
  value,
  format,
  tone,
  subtitle,
});

export const SUPPLIER_REPORTS = [
  {
    id: "purchases",
    categoryId: "suppliers",
    shortTitle: "Supplier Purchases",
    title: "Supplier Purchases Volume",
    subtitle: "Procurement performance, GST input bills, purchase returns & net vendor spend",
    endpoint: "suppliers/purchases",
    supportsDateRange: true,
    supportsBranch: true,
    supportsSearch: true,
    supportsPagination: true,
    searchPlaceholder: "Search supplier code, name or GSTIN...",
    chart: {
      kind: "categorical",
      listKey: "items",
      labelKey: "supplier_name",
      valueKey: "net_purchases",
      metricLabel: "Net spend",
      title: "Top Suppliers Purchases",
    },
    buildInsight: (s) =>
      s?.total_suppliers
        ? `Across ${formatQty(s.total_suppliers)} active vendors (${formatQty(
            s.total_invoices
          )} bills), net purchases total ${formatCurrency(s.total_net_purchases, false)}.`
        : "",
    buildSummaryCards: (s) => [
      kpi("Net Purchases", s?.total_net_purchases ?? 0, "currency", "primary", `${s?.total_suppliers ?? 0} suppliers`),
      kpi("Gross Purchases", s?.total_gross_purchases ?? 0, "currency", "neutral", `${s?.total_invoices ?? 0} invoices`),
      kpi("Returns Deducted", s?.total_returns_amount ?? 0, "currency", "rose"),
    ],
    columns: [
      { key: "supplier_code", label: "Code", format: "code" },
      { key: "supplier_name", label: "Supplier", format: "strongText" },
      { key: "gstin", label: "GSTIN", format: "mono" },
      { key: "po_count", label: "POs", align: "right", format: "qty" },
      { key: "invoice_count", label: "Invoices", align: "right", format: "qty" },
      { key: "gross_purchases", label: "Gross", align: "right", format: "currency" },
      { key: "returns_amount", label: "Returns", align: "right", format: "currencyRose" },
      { key: "net_purchases", label: "Net Spend", align: "right", format: "currencyStrong" },
    ],
  },
  {
    id: "due",
    categoryId: "suppliers",
    shortTitle: "Supplier Due",
    title: "Supplier Payables / Due",
    subtitle: "Outstanding payable balances, settled amounts & vendor credit limit status",
    endpoint: "suppliers/due",
    supportsDateRange: false,
    supportsBranch: true,
    supportsSearch: true,
    supportsPagination: true,
    extraFilters: ["includeZero"],
    searchPlaceholder: "Search supplier name, code or GSTIN...",
    buildSummaryCards: (s) => [
      kpi("Total Payable", s?.total_payable ?? 0, "currency", "rose", `${s?.total_suppliers ?? 0} suppliers`),
      kpi("Total Billed", s?.total_billed ?? 0, "currency", "neutral"),
      kpi("Total Settled", s?.total_settled ?? 0, "currency", "emerald"),
    ],
    columns: [
      { key: "supplier_code", label: "Code", format: "code" },
      { key: "supplier_name", label: "Supplier", format: "strongText" },
      { key: "gstin", label: "GSTIN", format: "mono" },
      { key: "credit_limit", label: "Credit Limit", align: "right", format: "currency" },
      { key: "total_billed", label: "Billed", align: "right", format: "currency" },
      { key: "total_settled", label: "Settled", align: "right", format: "currencyEmerald" },
      { key: "balance_payable", label: "Payable Due", align: "right", format: "currencyRose" },
      { key: "over_credit_limit", label: "Over Limit", format: "booleanFlag" },
    ],
  },
  {
    id: "statements",
    categoryId: "suppliers",
    shortTitle: "Statements",
    title: "Supplier Account Statements",
    subtitle: "Select a supplier for opening-to-closing payable statement or browse vendor postings",
    endpoint: "suppliers/statements",
    supportsDateRange: true,
    supportsBranch: true,
    supportsSearch: true,
    supportsPagination: true,
    extraFilters: ["supplierSelect"],
    searchPlaceholder: "Search voucher #, supplier name or notes...",
    buildSummaryCards: (s) =>
      s?.opening_balance !== undefined
        ? [
            kpi("Opening Balance", s.opening_balance, "currency", "neutral"),
            kpi("Credits Billed", s.total_credits ?? 0, "currency", "primary", `${s?.entry_count ?? 0} entries`),
            kpi("Debits Paid", s.total_debits ?? 0, "currency", "emerald"),
            kpi("Closing Payable", s.closing_balance ?? 0, "currency", "rose"),
          ]
        : [
            kpi("Ledger Entries", s?.total_entries ?? 0, "qty", "primary"),
            kpi("Total Credits (Billed)", s?.total_credits ?? 0, "currency", "neutral"),
            kpi("Total Debits (Paid)", s?.total_debits ?? 0, "currency", "emerald"),
            kpi("Net Payable Change", s?.net_payable_change ?? 0, "currency", "rose"),
          ],
    getColumns: (data) =>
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
          ],
  },
];
