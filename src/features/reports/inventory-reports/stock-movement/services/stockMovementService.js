export const STOCK_MOVEMENT_FILTER_META = {
  id: "movement",
  categoryId: "inventory",
  supportsDateRange: true,
  supportsBranch: true,
  supportsSearch: true,
  supportsPagination: true,
  extraFilters: ["movementType"],
  searchPlaceholder: "Search movement #, product or variant...",
};

export const STOCK_MOVEMENT_COLUMNS = [
  { key: "movement_number", label: "Movement #", format: "code" },
  { key: "movement_date", label: "Date / Time", format: "dateTime" },
  { key: "movement_type", label: "Type", format: "badge" },
  { key: "location_name", label: "Location", format: "text" },
  { key: "product_name", label: "Product", format: "strongText" },
  { key: "variant_name", label: "Variant", format: "text" },
  { key: "quantity_in", label: "In (+)", align: "right", format: "qtyEmerald" },
  { key: "quantity_out", label: "Out (-)", align: "right", format: "qtyRose" },
  { key: "balance_after", label: "Bal After", align: "right", format: "qtyStrong" },
];

export const buildStockMovementSummaryCards = (s) => [
  { label: "Total Movements", value: s?.total_movements ?? 0, format: "qty", tone: "primary" },
  {
    label: "Quantity Inward",
    value: s?.total_quantity_in ?? 0,
    format: "qty",
    tone: "emerald",
    subtitle: `Value ₹${Number(s?.total_in_value || 0).toLocaleString("en-IN")}`,
  },
  {
    label: "Quantity Outward",
    value: s?.total_quantity_out ?? 0,
    format: "qty",
    tone: "rose",
    subtitle: `Value ₹${Number(s?.total_out_value || 0).toLocaleString("en-IN")}`,
  },
  { label: "Net Qty Change", value: s?.net_quantity_change ?? 0, format: "qty", tone: "neutral" },
];
