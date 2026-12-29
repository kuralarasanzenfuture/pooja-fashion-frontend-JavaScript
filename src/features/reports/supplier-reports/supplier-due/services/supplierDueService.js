export const SUPPLIER_DUE_FILTER_META = {
  id: "due",
  categoryId: "suppliers",
  supportsDateRange: false,
  supportsBranch: true,
  supportsSearch: true,
  supportsPagination: true,
  extraFilters: ["includeZero"],
  searchPlaceholder: "Search supplier name, code or GSTIN...",
};

export const SUPPLIER_DUE_COLUMNS = [
  { key: "supplier_code", label: "Code", format: "code" },
  { key: "supplier_name", label: "Supplier", format: "strongText" },
  { key: "gstin", label: "GSTIN", format: "mono" },
  { key: "credit_limit", label: "Credit Limit", align: "right", format: "currency" },
  { key: "total_billed", label: "Billed", align: "right", format: "currency" },
  { key: "total_settled", label: "Settled", align: "right", format: "currencyEmerald" },
  { key: "balance_payable", label: "Payable Due", align: "right", format: "currencyRose" },
  { key: "over_credit_limit", label: "Over Limit", format: "booleanFlag" },
];

export const buildSupplierDueSummaryCards = (s) => [
  {
    label: "Total Payable",
    value: s?.total_payable ?? 0,
    format: "currency",
    tone: "rose",
    subtitle: `${s?.total_suppliers ?? 0} suppliers`,
  },
  { label: "Total Billed", value: s?.total_billed ?? 0, format: "currency", tone: "neutral" },
  { label: "Total Settled", value: s?.total_settled ?? 0, format: "currency", tone: "emerald" },
];
