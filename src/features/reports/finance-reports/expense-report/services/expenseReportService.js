import { formatCurrency, formatQty } from "../../../shared/utils/reportFormatters.js";

export const EXPENSE_REPORT_FILTER_META = {
  id: "expense",
  categoryId: "finance",
  supportsDateRange: true,
  supportsBranch: true,
  supportsSearch: false,
  supportsPagination: true,
  extraFilters: [],
};

export const EXPENSE_REPORT_COLUMNS = [
  { key: "date", label: "Date", format: "date" },
  { key: "category", label: "Category", format: "badge" },
  { key: "reference_no", label: "Ref #", format: "code" },
  { key: "party_name", label: "Party / Vendor", format: "strongText" },
  { key: "payment_method", label: "Mode", format: "text" },
  { key: "amount", label: "Amount", align: "right", format: "currencyRose" },
  { key: "description", label: "Description", format: "text" },
];

export const buildExpenseSummaryCards = (s) => [
  { label: "Total Recorded Outflows", value: s?.total_recorded_outflows ?? 0, format: "currency", tone: "rose" },
  {
    label: "Net Purchases Cost",
    value: s?.net_purchases_cost ?? 0,
    format: "currency",
    tone: "primary",
    subtitle: `Freight ₹${Number(s?.purchase_freight_and_charges || 0).toLocaleString("en-IN")}`,
  },
  { label: "Supplier Payments", value: s?.supplier_payments_disbursed ?? 0, format: "currency", tone: "neutral" },
  {
    label: "Monthly Payroll (Net)",
    value: s?.active_monthly_payroll_net ?? 0,
    format: "currency",
    tone: "amber",
    subtitle: `${s?.active_salaried_employees ?? 0} salaried staff`,
  },
];

export const buildExpenseInsight = (s) =>
  `Total recorded outflows are ${formatCurrency(
    s?.total_recorded_outflows ?? 0,
    false
  )} (${formatCurrency(s?.supplier_payments_disbursed ?? 0, false)} supplier payouts + ${formatQty(
    s?.active_salaried_employees ?? 0
  )} salaried staff payroll).`;
