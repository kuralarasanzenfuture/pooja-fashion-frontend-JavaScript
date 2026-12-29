import { formatCurrency, formatQty } from "../../../shared/utils/reportFormatters.js";

export const PRODUCT_SALES_FILTER_META = {
  id: "product",
  categoryId: "sales",
  supportsDateRange: true,
  supportsBranch: true,
  supportsSearch: true,
  supportsPagination: true,
  searchPlaceholder: "Search product name, SKU code or category...",
  extraFilters: [],
};

export const PRODUCT_SALES_COLUMNS = [
  { key: "product_code", label: "Code", format: "code" },
  { key: "product_name", label: "Product", format: "strongText" },
  { key: "category_name", label: "Category", format: "text" },
  { key: "brand_name", label: "Brand", format: "text" },
  { key: "net_quantity", label: "Net Qty", align: "right", format: "qty" },
  { key: "total_sales", label: "Revenue", align: "right", format: "currencyStrong" },
  { key: "cost_amount", label: "COGS", align: "right", format: "currency" },
  { key: "gross_profit", label: "Gross Profit", align: "right", format: "currencyEmerald" },
  { key: "share_percentage", label: "Share", align: "right", format: "percent" },
];

export const buildProductSalesSummaryCards = (s) => [
  { label: "Product Revenue", value: s?.total_sales ?? 0, format: "currency", tone: "primary", subtitle: `${s?.total_products ?? 0} active styles` },
  { label: "Gross Profit", value: s?.total_gross_profit ?? 0, format: "currency", tone: "emerald", subtitle: `COGS ₹${Number(s?.total_cost || 0).toLocaleString("en-IN")}` },
  { label: "Net Units Sold", value: s?.total_quantity_sold ?? 0, format: "qty", tone: "neutral", subtitle: `Returned ${s?.total_returned_quantity ?? 0}` },
  { label: "GST Output Tax", value: s?.total_tax ?? 0, format: "currency", tone: "neutral", subtitle: `Taxable ₹${Number(s?.total_taxable || 0).toLocaleString("en-IN")}` },
];

export const buildProductSalesInsight = (s) =>
  s?.total_products
    ? `${formatQty(s.total_products)} styles generated ${formatCurrency(
        s.total_sales,
        false
      )} in sales and ${formatCurrency(s.total_gross_profit, false)} gross profit.`
    : "";
