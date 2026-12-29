import { formatCurrency, formatQty } from "../../shared/utils/reportFormatters.js";

const kpi = (label, value, format = "currency", tone = "neutral", subtitle = "") => ({
  label,
  value,
  format,
  tone,
  subtitle,
});

export const FINANCE_REPORTS = [
  {
    id: "income",
    categoryId: "finance",
    shortTitle: "Income Report",
    title: "Income & Collections Report",
    subtitle: "POS counter receipts, customer credit recoveries & return deductions by date",
    endpoint: "finance/income",
    supportsDateRange: true,
    supportsBranch: true,
    supportsPagination: true,
    chart: {
      kind: "daily",
      listKey: "items",
      labelKey: "date",
      valueKey: "total_cash_bank_inflow",
      metricLabel: "Net inflow",
      title: "Daily Cash & Bank Inflow",
    },
    buildInsight: (s) =>
      `Total collections stand at ${formatCurrency(
        s?.total_collections ?? 0,
        false
      )}, yielding ${formatCurrency(s?.net_cash_collected ?? 0, false)} net cash inflow after returns.`,
    buildSummaryCards: (s) => [
      kpi("Net Billed Income", s?.net_billed_income ?? 0, "currency", "primary", `Gross ₹${Number(s?.gross_sales_billed || 0).toLocaleString("en-IN")}`),
      kpi("Total Collections", s?.total_collections ?? 0, "currency", "emerald", "POS + Credit receipts"),
      kpi("Net Cash Collected", s?.net_cash_collected ?? 0, "currency", "emerald"),
      kpi("Returns Deducted", s?.sales_returns_amount ?? 0, "currency", "rose"),
    ],
    columns: [
      { key: "date", label: "Date", format: "date" },
      { key: "sales_billed", label: "Sales Billed", align: "right", format: "currency" },
      { key: "immediate_collections", label: "POS Collections", align: "right", format: "currencyEmerald" },
      { key: "credit_collections", label: "Credit Recd", align: "right", format: "currency" },
      { key: "returns_amount", label: "Returns", align: "right", format: "currencyRose" },
      { key: "total_cash_bank_inflow", label: "Net Inflow", align: "right", format: "currencyStrong" },
    ],
  },
  {
    id: "expense",
    categoryId: "finance",
    shortTitle: "Expense Report",
    title: "Expense & Outflow Report",
    subtitle: "Supplier payments, purchase freight/charges & active employee payroll outflows",
    endpoint: "finance/expense",
    supportsDateRange: true,
    supportsBranch: true,
    supportsPagination: true,
    buildInsight: (s) =>
      `Total recorded outflows are ${formatCurrency(
        s?.total_recorded_outflows ?? 0,
        false
      )} (${formatCurrency(s?.supplier_payments_disbursed ?? 0, false)} supplier payouts + ${formatQty(
        s?.active_salaried_employees ?? 0
      )} salaried staff payroll).`,
    buildSummaryCards: (s) => [
      kpi("Total Recorded Outflows", s?.total_recorded_outflows ?? 0, "currency", "rose"),
      kpi("Net Purchases Cost", s?.net_purchases_cost ?? 0, "currency", "primary", `Freight ₹${Number(s?.purchase_freight_and_charges || 0).toLocaleString("en-IN")}`),
      kpi("Supplier Payments", s?.supplier_payments_disbursed ?? 0, "currency", "neutral"),
      kpi("Monthly Payroll (Net)", s?.active_monthly_payroll_net ?? 0, "currency", "amber", `${s?.active_salaried_employees ?? 0} salaried staff`),
    ],
    columns: [
      { key: "date", label: "Date", format: "date" },
      { key: "category", label: "Category", format: "badge" },
      { key: "reference_no", label: "Ref #", format: "code" },
      { key: "party_name", label: "Party / Vendor", format: "strongText" },
      { key: "payment_method", label: "Mode", format: "text" },
      { key: "amount", label: "Amount", align: "right", format: "currencyRose" },
      { key: "description", label: "Description", format: "text" },
    ],
  },
  {
    id: "cash",
    categoryId: "finance",
    shortTitle: "Cash Report",
    title: "Cash Flow & Drawer Sessions",
    subtitle: "Cash sales, customer cash receipts, refunds, cash payouts & live register reconciliations",
    endpoint: "finance/cash",
    supportsDateRange: true,
    supportsBranch: true,
    supportsPagination: true,
    buildSummaryCards: (s) => [
      kpi("Net Cash Flow", s?.net_cash_flow ?? 0, "currency", "primary"),
      kpi("Total Cash Inflow", s?.total_cash_inflow ?? 0, "currency", "emerald", `POS ₹${Number(s?.cash_sales_inflow || 0).toLocaleString("en-IN")}`),
      kpi("Total Cash Outflow", s?.total_cash_outflow ?? 0, "currency", "rose", `Refunds ₹${Number(s?.cash_refunds_outflow || 0).toLocaleString("en-IN")}`),
    ],
    columns: [
      { key: "transaction_date", label: "Date / Time", format: "dateTime" },
      { key: "direction", label: "Direction", format: "badge" },
      { key: "source_type", label: "Source", format: "text" },
      { key: "reference_no", label: "Reference #", format: "code" },
      { key: "amount", label: "Amount", align: "right", format: "currencyStrong" },
      { key: "notes", label: "Notes", format: "text" },
    ],
  },
  {
    id: "bank",
    categoryId: "finance",
    shortTitle: "Bank Report",
    title: "Bank & Digital Tender Report",
    subtitle: "Company bank balances with UPI, Card, NEFT/RTGS & Cheque digital inflows/outflows",
    endpoint: "finance/bank",
    supportsDateRange: true,
    supportsBranch: true,
    supportsPagination: true,
    buildSummaryCards: (s) => [
      kpi("Bank Current Balance", s?.total_current_bank_balance ?? 0, "currency", "primary", `${s?.active_bank_accounts ?? 0} active accounts`),
      kpi("Total Bank Inflow", s?.total_bank_inflow ?? 0, "currency", "emerald"),
      kpi("Total Bank Outflow", s?.total_bank_outflow ?? 0, "currency", "rose"),
      kpi("Net Bank Flow", s?.net_bank_flow ?? 0, "currency", "neutral"),
    ],
    columns: [
      { key: "transaction_date", label: "Date / Time", format: "dateTime" },
      { key: "direction", label: "Direction", format: "badge" },
      { key: "payment_method", label: "Method", format: "badge" },
      { key: "bank_account_name", label: "Bank Account", format: "strongText" },
      { key: "reference_no", label: "Reference #", format: "code" },
      { key: "amount", label: "Amount", align: "right", format: "currencyStrong" },
    ],
  },
  {
    id: "pl",
    categoryId: "finance",
    shortTitle: "Profit & Loss",
    title: "Profit & Loss Statement",
    subtitle: "Taxable net sales, return-adjusted COGS, gross margin, operating expenses & net profit",
    endpoint: "finance/pl",
    supportsDateRange: true,
    supportsBranch: true,
    itemsKey: "monthly_trend",
    chart: {
      kind: "monthly",
      listKey: "monthly_trend",
      labelKey: "month_key",
      valueKey: "gross_profit",
      metricLabel: "Gross profit",
      title: "Monthly Gross Profit Trend",
    },
    buildInsight: (s) =>
      `Net taxable revenue is ${formatCurrency(s?.net_sales_revenue ?? 0, false)}, delivering ${formatCurrency(
        s?.gross_profit ?? 0,
        false
      )} gross profit (${s?.gross_margin_percentage ?? 0}%) and ${formatCurrency(
        s?.net_profit ?? 0,
        false
      )} net profit.`,
    buildSummaryCards: (s) => [
      kpi("Net Sales Revenue", s?.net_sales_revenue ?? 0, "currency", "primary", `Tax ₹${Number(s?.sales_tax_collected || 0).toLocaleString("en-IN")}`),
      kpi("Net COGS", s?.net_cogs ?? 0, "currency", "neutral"),
      kpi("Gross Profit", s?.gross_profit ?? 0, "currency", "emerald", `${s?.gross_margin_percentage ?? 0}% gross margin`),
      kpi("Net Profit", s?.net_profit ?? 0, "currency", Number(s?.net_profit || 0) >= 0 ? "emerald" : "rose", `${s?.net_margin_percentage ?? 0}% net margin`),
    ],
    columns: [
      { key: "month_key", label: "Month", format: "code" },
      { key: "invoice_count", label: "Bills", align: "right", format: "qty" },
      { key: "net_sales_revenue", label: "Net Revenue", align: "right", format: "currency" },
      { key: "cogs_amount", label: "COGS", align: "right", format: "currency" },
      { key: "gross_profit", label: "Gross Profit", align: "right", format: "currencyEmerald" },
      { key: "gross_margin_percentage", label: "Margin %", align: "right", format: "percent" },
    ],
  },
];
