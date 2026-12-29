import { formatCurrency } from "../../../shared/utils/reportFormatters.js";

export const STOCK_VALUATION_FILTER_META = {
  id: "valuation",
  categoryId: "inventory",
  supportsDateRange: false,
  supportsBranch: true,
  supportsSearch: true,
  supportsPagination: true,
  extraFilters: ["groupBy"],
  searchPlaceholder: "Search product, category or location...",
};

export const STOCK_VALUATION_COLUMNS = [
  { key: "group_code", label: "Code", format: "code" },
  { key: "group_name", label: "Group Name", format: "strongText" },
  { key: "variant_count", label: "Variants", align: "right", format: "qty" },
  { key: "available_quantity", label: "Available", align: "right", format: "qty" },
  { key: "cost_value", label: "Cost Value", align: "right", format: "currency" },
  { key: "retail_value", label: "Retail Value", align: "right", format: "currencyStrong" },
  { key: "potential_margin", label: "Est. Margin", align: "right", format: "currencyEmerald" },
  { key: "share_percentage", label: "Cost Share", align: "right", format: "percent" },
];

export const buildStockValuationSummaryCards = (s) => [
  {
    label: "Total Cost Value",
    value: s?.total_cost_value ?? 0,
    format: "currency",
    tone: "primary",
    subtitle: `${s?.total_groups ?? 0} groups`,
  },
  {
    label: "Total Retail Value",
    value: s?.total_retail_value ?? 0,
    format: "currency",
    tone: "neutral",
    subtitle: `On hand ${s?.total_on_hand ?? 0}`,
  },
  {
    label: "Potential Margin",
    value: s?.potential_margin ?? 0,
    format: "currency",
    tone: "emerald",
    subtitle: `${s?.potential_margin_percentage ?? 0}% potential`,
  },
];

export const buildStockValuationInsight = (s) =>
  s?.total_retail_value
    ? `At retail price, current stock is worth ${formatCurrency(
        s.total_retail_value,
        false
      )} against ${formatCurrency(s.total_cost_value, false)} cost — an estimated ${
        s.potential_margin_percentage ?? 0
      }% margin.`
    : "";
