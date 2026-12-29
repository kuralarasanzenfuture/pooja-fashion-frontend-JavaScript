import { formatCurrency, formatQty } from "../../../shared/utils/reportFormatters.js";

export const CUSTOMER_SALES_FILTER_META = {
  id: "sales",
  categoryId: "customers",
  supportsDateRange: true,
  supportsBranch: true,
  supportsSearch: true,
  supportsPagination: true,
  searchPlaceholder: "Search customer name, code or phone...",
  extraFilters: [],
};

export const CUSTOMER_SALES_COLUMNS = [
  { key: "customer_code", label: "Code", format: "code" },
  { key: "display_name", label: "Customer", format: "strongText" },
  { key: "phone", label: "Phone", format: "mono" },
  { key: "invoice_count", label: "Bills", align: "right", format: "qty" },
  { key: "average_bill_value", label: "Avg Bill", align: "right", format: "currency" },
  { key: "net_sales", label: "Net Sales", align: "right", format: "currencyStrong" },
  { key: "paid_amount", label: "Paid", align: "right", format: "currencyEmerald" },
  { key: "due_amount", label: "Due", align: "right", format: "currencyRose" },
];

export const buildCustomerSalesSummaryCards = (s) => [
  {
    label: "Net Customer Sales",
    value: s?.total_net_sales ?? 0,
    format: "currency",
    tone: "primary",
    subtitle: `${s?.total_customers ?? 0} buyers`,
  },
  {
    label: "Gross Sales",
    value: s?.total_gross_sales ?? 0,
    format: "currency",
    tone: "neutral",
    subtitle: `${s?.total_invoices ?? 0} bills`,
  },
  { label: "Returns", value: s?.total_returns_amount ?? 0, format: "currency", tone: "neutral" },
  { label: "Balance Due", value: s?.total_due_amount ?? 0, format: "currency", tone: "rose" },
];

export const buildCustomerSalesInsight = (s) =>
  s?.total_customers
    ? `${formatQty(s.total_customers)} registered customers generated ${formatCurrency(
        s.total_net_sales,
        false
      )} across ${formatQty(s.total_invoices)} bills.`
    : "";
