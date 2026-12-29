export const GST_SALES_FILTER_META = {
  id: "gst-sales",
  categoryId: "tax",
  supportsDateRange: true,
  supportsBranch: true,
  supportsSearch: true,
  supportsPagination: true,
  extraFilters: ["supplyType"],
  searchPlaceholder: "Search bill #, invoice #, customer or GSTIN...",
};

export const GST_SALES_COLUMNS = [
  { key: "sale_number", label: "Sale #", format: "code" },
  { key: "invoice_number", label: "Invoice #", format: "mono" },
  { key: "sale_date", label: "Date", format: "dateTime" },
  { key: "customer_name", label: "Customer", format: "strongText" },
  { key: "customer_gstin", label: "GSTIN", format: "mono" },
  { key: "supply_type", label: "Supply", format: "badge" },
  { key: "taxable_amount", label: "Taxable", align: "right", format: "currency" },
  { key: "cgst_amount", label: "CGST", align: "right", format: "currency" },
  { key: "sgst_amount", label: "SGST", align: "right", format: "currency" },
  { key: "igst_amount", label: "IGST", align: "right", format: "currency" },
  { key: "total_tax", label: "Tax", align: "right", format: "currencyEmerald" },
  { key: "grand_total", label: "Grand Total", align: "right", format: "currencyStrong" },
];

export const buildGstSalesSummaryCards = (s) => [
  {
    label: "Total Invoice Value",
    value: s?.total_invoice_value ?? 0,
    format: "currency",
    tone: "primary",
    subtitle: `${s?.total_invoices ?? 0} bills`,
  },
  {
    label: "Taxable Sales",
    value: s?.total_taxable ?? 0,
    format: "currency",
    tone: "neutral",
    subtitle: `B2B: ${s?.b2b_count ?? 0} • B2C: ${s?.b2c_count ?? 0}`,
  },
  {
    label: "Output GST",
    value: s?.total_tax ?? 0,
    format: "currency",
    tone: "emerald",
    subtitle: `IGST ₹${Number(s?.total_igst || 0).toLocaleString("en-IN")}`,
  },
];
