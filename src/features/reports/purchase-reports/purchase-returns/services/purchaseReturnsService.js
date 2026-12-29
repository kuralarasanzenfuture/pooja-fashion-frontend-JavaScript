export const PURCHASE_RETURNS_FILTER_META = {
  id: "returns",
  categoryId: "purchases",
  supportsDateRange: true,
  supportsBranch: true,
  supportsSearch: false,
  supportsPagination: true,
  extraFilters: ["purchaseReturnStatus", "settlementType"],
};

export const PURCHASE_RETURNS_COLUMNS = [
  { key: "return_number", label: "Return #", format: "code" },
  { key: "return_date", label: "Date", format: "date" },
  { key: "supplier_name", label: "Supplier", format: "strongText" },
  { key: "invoice_number", label: "Source Inv #", format: "mono" },
  { key: "settlement_type", label: "Settlement", format: "badge" },
  { key: "returned_quantity", label: "Qty", align: "right", format: "qty" },
  { key: "tax_amount", label: "Tax", align: "right", format: "currency" },
  { key: "grand_total", label: "Amount", align: "right", format: "currencyStrong" },
  { key: "status", label: "Status", format: "badge" },
];

export const buildPurchaseReturnsSummaryCards = (s) => [
  { label: "Returns Total", value: s?.total_returns_amount ?? 0, format: "currency", tone: "rose", subtitle: `${s?.total_returns ?? 0} vouchers` },
  { label: "Return Subtotal", value: s?.total_subtotal ?? 0, format: "currency", tone: "neutral" },
  { label: "Tax Reversed", value: s?.total_tax_amount ?? 0, format: "currency", tone: "neutral" },
];
