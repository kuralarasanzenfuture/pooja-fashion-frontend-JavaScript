import { formatQty } from "../../../shared/utils/reportFormatters.js";

export const LOW_STOCK_FILTER_META = {
  id: "low",
  categoryId: "inventory",
  supportsDateRange: false,
  supportsBranch: true,
  supportsSearch: true,
  supportsPagination: true,
  extraFilters: ["threshold"],
  searchPlaceholder: "Search SKU, product or category...",
};

export const LOW_STOCK_COLUMNS = [
  { key: "product_code", label: "Code", format: "code" },
  { key: "product_name", label: "Product", format: "strongText" },
  { key: "variant_name", label: "Variant", format: "text" },
  { key: "category_name", label: "Category", format: "text" },
  { key: "quantity_on_hand", label: "On Hand", align: "right", format: "qty" },
  { key: "available_quantity", label: "Available", align: "right", format: "qtyRose" },
  { key: "shortfall", label: "Shortfall", align: "right", format: "qtyStrong" },
  { key: "stock_status", label: "Status", format: "badge" },
];

export const buildLowStockSummaryCards = (s) => [
  {
    label: "Low / OOS Variants",
    value: s?.total_low_stock_variants ?? 0,
    format: "qty",
    tone: "primary",
    subtitle: `Threshold <= ${s?.threshold ?? 10}`,
  },
  { label: "Out of Stock", value: s?.out_of_stock_count ?? 0, format: "qty", tone: "rose" },
  { label: "Low Stock Warning", value: s?.low_stock_count ?? 0, format: "qty", tone: "amber" },
];

export const buildLowStockInsight = (s) =>
  `${formatQty(s?.total_low_stock_variants ?? 0)} variants are below ${formatQty(
    s?.threshold ?? 10
  )} units (${formatQty(s?.out_of_stock_count ?? 0)} completely out of stock).`;
