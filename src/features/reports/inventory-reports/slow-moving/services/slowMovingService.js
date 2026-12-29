export const SLOW_MOVING_FILTER_META = {
  id: "slow",
  categoryId: "inventory",
  supportsDateRange: true,
  supportsBranch: true,
  supportsSearch: true,
  supportsPagination: true,
  extraFilters: ["days", "slowThreshold", "includeZeroSales"],
  searchPlaceholder: "Search product, SKU or category...",
};

export const SLOW_MOVING_COLUMNS = [
  { key: "product_code", label: "Code", format: "code" },
  { key: "product_name", label: "Product", format: "strongText" },
  { key: "category_name", label: "Category", format: "text" },
  { key: "quantity_sold", label: "Sold", align: "right", format: "qty" },
  { key: "velocity_per_day", label: "Units/Day", align: "right", format: "qty" },
  { key: "current_available", label: "Avail", align: "right", format: "qtyStrong" },
  { key: "current_stock_value", label: "Stock Value", align: "right", format: "currencyRose" },
  { key: "total_revenue", label: "Revenue", align: "right", format: "currency" },
];

export const buildSlowMovingSummaryCards = (s) => [
  {
    label: "Slow-Stock Value",
    value: s?.total_stock_value ?? 0,
    format: "currency",
    tone: "amber",
    subtitle: `${s?.total_products ?? 0} styles`,
  },
  {
    label: "Period Qty Sold",
    value: s?.total_quantity_sold ?? 0,
    format: "qty",
    tone: "neutral",
    subtitle: `${s?.period_days ?? 30}d window`,
  },
  { label: "Revenue", value: s?.total_revenue ?? 0, format: "currency", tone: "primary" },
];
