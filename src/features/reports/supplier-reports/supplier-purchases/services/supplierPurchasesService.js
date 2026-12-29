import { formatCurrency, formatQty } from "../../../shared/utils/reportFormatters.js";

export const SUPPLIER_PURCHASES_FILTER_META = {
  id: "purchases",
  categoryId: "suppliers",
  supportsDateRange: true,
  supportsBranch: true,
  supportsSearch: true,
  supportsPagination: true,
  searchPlaceholder: "Search supplier code, name or GSTIN...",
  extraFilters: [],
};

export const SUPPLIER_PURCHASES_COLUMNS = [
  { key: "supplier_code", label: "Code", format: "code" },
  { key: "supplier_name", label: "Supplier", format: "strongText" },
  { key: "gstin", label: "GSTIN", format: "mono" },
  { key: "po_count", label: "POs", align: "right", format: "qty" },
  { key: "invoice_count", label: "Invoices", align: "right", format: "qty" },
  { key: "gross_purchases", label: "Gross", align: "right", format: "currency" },
  { key: "returns_amount", label: "Returns", align: "right", format: "currencyRose" },
  { key: "net_purchases", label: "Net Spend", align: "right", format: "currencyStrong" },
];

export const buildSupplierPurchasesSummaryCards = (s) => [
  {
    label: "Net Purchases",
    value: s?.total_net_purchases ?? 0,
    format: "currency",
    tone: "primary",
    subtitle: `${s?.total_suppliers ?? 0} suppliers`,
  },
  {
    label: "Gross Purchases",
    value: s?.total_gross_purchases ?? 0,
    format: "currency",
    tone: "neutral",
    subtitle: `${s?.total_invoices ?? 0} invoices`,
  },
  { label: "Returns Deducted", value: s?.total_returns_amount ?? 0, format: "currency", tone: "rose" },
];

export const buildSupplierPurchasesInsight = (s) =>
  s?.total_suppliers
    ? `Across ${formatQty(s.total_suppliers)} active vendors (${formatQty(
        s.total_invoices
      )} bills), net purchases total ${formatCurrency(s.total_net_purchases, false)}.`
    : "";
