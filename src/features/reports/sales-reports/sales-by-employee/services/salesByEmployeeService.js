export const EMPLOYEE_SALES_FILTER_META = {
  id: "employee",
  categoryId: "sales",
  supportsDateRange: true,
  supportsBranch: true,
  supportsSearch: true,
  supportsPagination: false,
  searchPlaceholder: "Search employee code, name or username...",
  extraFilters: [],
};

export const EMPLOYEE_SALES_COLUMNS = [
  { key: "employee_code", label: "Emp Code", format: "code" },
  { key: "employee_name", label: "Staff / Cashier", format: "strongText" },
  { key: "invoice_count", label: "Bills", align: "right", format: "qty" },
  { key: "total_quantity", label: "Qty", align: "right", format: "qty" },
  { key: "discount_amount", label: "Discounts", align: "right", format: "currency" },
  { key: "average_bill_value", label: "Avg Bill", align: "right", format: "currency" },
  { key: "total_sales", label: "Total Sales", align: "right", format: "currencyStrong" },
  { key: "paid_amount", label: "Collected", align: "right", format: "currencyEmerald" },
  { key: "share_percentage", label: "Share", align: "right", format: "percent" },
];

export const buildEmployeeSalesSummaryCards = (s) => [
  { label: "Staff Billed", value: s?.total_sales ?? 0, format: "currency", tone: "primary", subtitle: `${s?.total_employees ?? 0} staff members` },
  { label: "Collected", value: s?.total_paid_amount ?? 0, format: "currency", tone: "emerald" },
  { label: "Total Invoices", value: s?.total_invoices ?? 0, format: "qty", tone: "neutral" },
];
