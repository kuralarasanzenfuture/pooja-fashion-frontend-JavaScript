export const CATEGORY_SALES_FILTER_META = {
  id: "category",
  categoryId: "sales",
  supportsDateRange: true,
  supportsBranch: true,
  supportsSearch: true,
  supportsPagination: false,
  searchPlaceholder: "Search category name or code...",
  extraFilters: [],
};

export const CATEGORY_SALES_COLUMNS = [
  { key: "category_code", label: "Code", format: "code" },
  { key: "category_name", label: "Category", format: "strongText" },
  { key: "product_count", label: "Styles", align: "right", format: "qty" },
  { key: "invoice_count", label: "Bills", align: "right", format: "qty" },
  { key: "quantity_sold", label: "Qty Sold", align: "right", format: "qty" },
  { key: "tax_amount", label: "Tax", align: "right", format: "currency" },
  { key: "total_sales", label: "Revenue", align: "right", format: "currencyStrong" },
  { key: "gross_profit", label: "Profit", align: "right", format: "currencyEmerald" },
  { key: "share_percentage", label: "Share", align: "right", format: "percent" },
];

export const buildCategorySalesSummaryCards = (s) => [
  { label: "Category Sales", value: s?.total_sales ?? 0, format: "currency", tone: "primary", subtitle: `${s?.total_groups ?? 0} categories` },
  { label: "Gross Profit", value: s?.total_gross_profit ?? 0, format: "currency", tone: "emerald" },
  { label: "Total Qty Sold", value: s?.total_quantity_sold ?? 0, format: "qty", tone: "neutral" },
  { label: "GST Collected", value: s?.total_tax ?? 0, format: "currency", tone: "neutral" },
];
