import { formatCurrency, formatQty } from "../../../shared/utils/reportFormatters.js";

export const CURRENT_STOCK_FILTER_META = {
  id: "current",
  categoryId: "inventory",
  supportsDateRange: false,
  supportsBranch: true,
  supportsSearch: true,
  supportsPagination: true,
  extraFilters: ["includeZero"],
  searchPlaceholder: "Search SKU, product name, location or category...",
};

export const CURRENT_STOCK_COLUMNS = [
  { key: "product_code", label: "Code", format: "code" },
  { key: "product_name", label: "Product", format: "strongText" },
  { key: "variant_name", label: "Variant", format: "text" },
  { key: "location_name", label: "Location", format: "text" },
  { key: "quantity_on_hand", label: "On Hand", align: "right", format: "qty" },
  { key: "quantity_reserved", label: "Reserved", align: "right", format: "qty" },
  { key: "available_quantity", label: "Available", align: "right", format: "qtyStrong" },
  { key: "average_cost", label: "Avg Cost", align: "right", format: "currency" },
  { key: "stock_value", label: "Value", align: "right", format: "currencyStrong" },
];

export const buildCurrentStockSummaryCards = (s) => [
  { label: "Stock Capital Value", value: s?.total_stock_value ?? 0, format: "currency", tone: "primary", subtitle: `${s?.total_records ?? 0} SKU rows` },
  { label: "On Hand Qty", value: s?.total_on_hand ?? 0, format: "qty", tone: "neutral" },
  { label: "Available Qty", value: s?.total_available ?? 0, format: "qty", tone: "emerald", subtitle: `Reserved ${s?.total_reserved ?? 0}` },
];

export const buildCurrentStockInsight = (s) =>
  s?.total_records
    ? `You currently hold ${formatQty(s.total_on_hand)} units across ${formatQty(
        s.total_records
      )} stocked SKU rows valued at ${formatCurrency(s.total_stock_value, false)}.`
    : "";
