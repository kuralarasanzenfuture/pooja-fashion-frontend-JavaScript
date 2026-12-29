export const FAST_MOVING_FILTER_META = {
  id: "fast",
  categoryId: "inventory",
  supportsDateRange: true,
  supportsBranch: true,
  supportsSearch: true,
  supportsPagination: true,
  extraFilters: ["days"],
  searchPlaceholder: "Search product, SKU or brand...",
};

export const FAST_MOVING_COLUMNS = [
  { key: "product_code", label: "Code", format: "code" },
  { key: "product_name", label: "Product", format: "strongText" },
  { key: "category_name", label: "Category", format: "text" },
  { key: "quantity_sold", label: "Sold", align: "right", format: "qty" },
  { key: "velocity_per_day", label: "Units/Day", align: "right", format: "qtyStrong" },
  { key: "current_available", label: "Avail", align: "right", format: "qty" },
  { key: "estimated_days_of_stock", label: "Est. Cover (d)", align: "right", format: "qty" },
  { key: "total_revenue", label: "Revenue", align: "right", format: "currencyStrong" },
];

export const buildFastMovingSummaryCards = (s) => [
  {
    label: "Fast-Mover Revenue",
    value: s?.total_revenue ?? 0,
    format: "currency",
    tone: "primary",
    subtitle: `${s?.period_days ?? 30}d window`,
  },
  {
    label: "Qty Sold",
    value: s?.total_quantity_sold ?? 0,
    format: "qty",
    tone: "emerald",
    subtitle: `${s?.total_products ?? 0} styles`,
  },
  { label: "Stock Value", value: s?.total_stock_value ?? 0, format: "currency", tone: "neutral" },
];
