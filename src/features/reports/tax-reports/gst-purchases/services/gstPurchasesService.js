export const GST_PURCHASES_FILTER_META = {
  id: "gst-purchases",
  categoryId: "tax",
  supportsDateRange: true,
  supportsBranch: true,
  supportsSearch: true,
  supportsPagination: true,
  extraFilters: ["supplyType"],
  searchPlaceholder: "Search invoice #, supplier name or GSTIN...",
};

export const GST_PURCHASES_COLUMNS = [
  { key: "invoice_number", label: "PO Inv #", format: "code" },
  { key: "supplier_invoice_number", label: "Vendor Inv #", format: "mono" },
  { key: "invoice_date", label: "Date", format: "date" },
  { key: "supplier_name", label: "Supplier", format: "strongText" },
  { key: "supplier_gstin", label: "GSTIN", format: "mono" },
  { key: "taxable_amount", label: "Taxable", align: "right", format: "currency" },
  { key: "cgst_amount", label: "CGST", align: "right", format: "currency" },
  { key: "sgst_amount", label: "SGST", align: "right", format: "currency" },
  { key: "igst_amount", label: "IGST", align: "right", format: "currency" },
  { key: "total_tax", label: "Input Tax", align: "right", format: "currencyEmerald" },
  { key: "grand_total", label: "Total", align: "right", format: "currencyStrong" },
];

export const buildGstPurchasesSummaryCards = (s) => [
  {
    label: "Purchase Invoice Value",
    value: s?.total_invoice_value ?? 0,
    format: "currency",
    tone: "primary",
    subtitle: `${s?.total_invoices ?? 0} bills`,
  },
  {
    label: "Taxable Purchases",
    value: s?.total_taxable ?? 0,
    format: "currency",
    tone: "neutral",
    subtitle: `${s?.registered_supplier_count ?? 0} GSTIN bills`,
  },
  { label: "Total Input Tax (ITC)", value: s?.total_input_tax ?? 0, format: "currency", tone: "emerald" },
];
