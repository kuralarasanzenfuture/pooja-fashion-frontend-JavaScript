export const DEAD_STOCK_FILTER_META = {
  id: "dead",
  categoryId: "inventory",
  supportsDateRange: false,
  supportsBranch: true,
  supportsSearch: true,
  supportsPagination: true,
  extraFilters: ["deadDays"],
  searchPlaceholder: "Search unsold SKU, product or category...",
};

export const DEAD_STOCK_COLUMNS = [
  { key: "product_code", label: "Code", format: "code" },
  { key: "product_name", label: "Product", format: "strongText" },
  { key: "variant_name", label: "Variant", format: "text" },
  { key: "category_name", label: "Category", format: "text" },
  { key: "available_quantity", label: "Avail Qty", align: "right", format: "qty" },
  { key: "average_cost", label: "Unit Cost", align: "right", format: "currency" },
  { key: "tied_up_capital", label: "Tied Capital", align: "right", format: "currencyRose" },
  { key: "last_sale_date", label: "Last Sale", format: "date" },
];

export const buildDeadStockSummaryCards = (s) => [
  {
    label: "Tied-Up Capital",
    value: s?.total_tied_up_capital ?? 0,
    format: "currency",
    tone: "rose",
    subtitle: `No sales in ${s?.lookback_days ?? 90}d`,
  },
  { label: "Dead Variants", value: s?.total_dead_variants ?? 0, format: "qty", tone: "neutral" },
  { label: "Unsold Units", value: s?.total_dead_quantity ?? 0, format: "qty", tone: "amber" },
];
