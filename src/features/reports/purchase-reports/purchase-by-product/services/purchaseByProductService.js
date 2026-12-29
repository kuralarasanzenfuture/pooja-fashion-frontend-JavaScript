export const PURCHASE_PRODUCT_FILTER_META = {
  id: "product",
  categoryId: "purchases",
  supportsDateRange: true,
  supportsBranch: true,
  supportsSearch: true,
  supportsPagination: true,
  searchPlaceholder: "Search product name, code or category...",
  extraFilters: [],
};

export const PURCHASE_PRODUCT_COLUMNS = [
  { key: "product_code", label: "Code", format: "code" },
  { key: "product_name", label: "Product", format: "strongText" },
  { key: "category_name", label: "Category", format: "text" },
  { key: "invoice_count", label: "Bills", align: "right", format: "qty" },
  { key: "quantity_purchased", label: "Qty", align: "right", format: "qty" },
  { key: "average_unit_cost", label: "Avg Cost", align: "right", format: "currency" },
  { key: "tax_amount", label: "Tax", align: "right", format: "currency" },
  { key: "total_amount", label: "Total", align: "right", format: "currencyStrong" },
  { key: "share_percentage", label: "Share", align: "right", format: "percent" },
];

export const buildPurchaseProductSummaryCards = (s) => [
  { label: "Purchase Spend", value: s?.total_amount ?? 0, format: "currency", tone: "primary", subtitle: `${s?.total_products ?? 0} styles` },
  { label: "Total Qty Procured", value: s?.total_quantity ?? 0, format: "qty", tone: "neutral" },
  { label: "Taxable Cost", value: s?.total_taxable ?? 0, format: "currency", tone: "neutral" },
  { label: "Input GST Tax", value: s?.total_tax ?? 0, format: "currency", tone: "emerald" },
];
