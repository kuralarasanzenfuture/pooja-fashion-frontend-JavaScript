export const PURCHASE_SUPPLIER_FILTER_META = {
  id: "supplier",
  categoryId: "purchases",
  supportsDateRange: true,
  supportsBranch: true,
  supportsSearch: true,
  supportsPagination: true,
  searchPlaceholder: "Search supplier name, code or GSTIN...",
  extraFilters: [],
};

export const PURCHASE_SUPPLIER_COLUMNS = [
  { key: "supplier_code", label: "Code", format: "code" },
  { key: "supplier_name", label: "Supplier", format: "strongText" },
  { key: "gstin", label: "GSTIN", format: "mono" },
  { key: "invoice_count", label: "Bills", align: "right", format: "qty" },
  { key: "gross_purchases", label: "Gross", align: "right", format: "currency" },
  { key: "returns_amount", label: "Returns", align: "right", format: "currencyRose" },
  { key: "net_purchases", label: "Net Spend", align: "right", format: "currencyStrong" },
  { key: "paid_amount", label: "Paid", align: "right", format: "currencyEmerald" },
  { key: "share_percentage", label: "Share", align: "right", format: "percent" },
];

export const buildPurchaseSupplierSummaryCards = (s) => [
  { label: "Net Purchases", value: s?.total_net_purchases ?? 0, format: "currency", tone: "primary", subtitle: `${s?.total_suppliers ?? 0} suppliers` },
  { label: "Gross Billed", value: s?.total_gross_purchases ?? 0, format: "currency", tone: "neutral" },
  { label: "Paid to Suppliers", value: s?.total_paid_amount ?? 0, format: "currency", tone: "emerald" },
  { label: "Purchase Returns", value: s?.total_returns_amount ?? 0, format: "currency", tone: "rose" },
];
