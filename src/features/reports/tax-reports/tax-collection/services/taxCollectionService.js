export const TAX_COLLECTION_FILTER_META = {
  id: "collection",
  categoryId: "tax",
  supportsDateRange: true,
  supportsBranch: true,
  supportsSearch: false,
  supportsPagination: true,
  extraFilters: [],
};

export const TAX_COLLECTION_COLUMNS = [
  { key: "date", label: "Date", format: "date" },
  { key: "taxable_sales", label: "Taxable Sales", align: "right", format: "currency" },
  { key: "cgst_collected", label: "CGST", align: "right", format: "currency" },
  { key: "sgst_collected", label: "SGST", align: "right", format: "currency" },
  { key: "igst_collected", label: "IGST", align: "right", format: "currency" },
  { key: "gross_tax_collected", label: "Gross Tax", align: "right", format: "currency" },
  { key: "tax_reversed", label: "Reversed", align: "right", format: "currencyRose" },
  { key: "net_tax_collected", label: "Net Tax", align: "right", format: "currencyStrong" },
];

export const buildTaxCollectionSummaryCards = (s) => [
  {
    label: "Total Tax Collected",
    value: s?.total_tax_collected ?? 0,
    format: "currency",
    tone: "primary",
    subtitle: `${s?.slab_count ?? 0} GST slabs`,
  },
  { label: "Taxable Sales", value: s?.total_taxable_sales ?? 0, format: "currency", tone: "neutral" },
  {
    label: "CGST + SGST",
    value: Number(s?.total_cgst || 0) + Number(s?.total_sgst || 0),
    format: "currency",
    tone: "emerald",
  },
  { label: "IGST Collected", value: s?.total_igst ?? 0, format: "currency", tone: "neutral" },
];
