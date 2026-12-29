export const BRAND_SALES_FILTER_META = {
  id: "brand",
  categoryId: "sales",
  supportsDateRange: true,
  supportsBranch: true,
  supportsSearch: true,
  supportsPagination: false,
  searchPlaceholder: "Search brand name or code...",
  extraFilters: [],
};

export const BRAND_SALES_COLUMNS = [
  { key: "brand_code", label: "Code", format: "code" },
  { key: "brand_name", label: "Brand", format: "strongText" },
  { key: "product_count", label: "Styles", align: "right", format: "qty" },
  { key: "invoice_count", label: "Bills", align: "right", format: "qty" },
  { key: "quantity_sold", label: "Qty Sold", align: "right", format: "qty" },
  { key: "total_sales", label: "Revenue", align: "right", format: "currencyStrong" },
  { key: "gross_profit", label: "Profit", align: "right", format: "currencyEmerald" },
  { key: "share_percentage", label: "Share", align: "right", format: "percent" },
];

export const buildBrandSalesSummaryCards = (s) => [
  { label: "Brand Sales", value: s?.total_sales ?? 0, format: "currency", tone: "primary", subtitle: `${s?.total_groups ?? 0} brands` },
  { label: "Gross Profit", value: s?.total_gross_profit ?? 0, format: "currency", tone: "emerald" },
  { label: "Units Sold", value: s?.total_quantity_sold ?? 0, format: "qty", tone: "neutral" },
  { label: "Taxable Sales", value: s?.total_taxable ?? 0, format: "currency", tone: "neutral" },
];
