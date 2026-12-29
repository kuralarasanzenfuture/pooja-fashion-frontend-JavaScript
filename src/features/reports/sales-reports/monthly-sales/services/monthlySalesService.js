import { useReportData } from "../../../shared/hooks/useReports.js";
import { formatCurrency, formatQty } from "../../../shared/utils/reportFormatters.js";

export const MONTHLY_SALES_FILTER_META = {
  id: "monthly",
  categoryId: "sales",
  supportsDateRange: true,
  supportsBranch: true,
  supportsSearch: false,
  supportsPagination: false,
  extraFilters: ["year"],
};

export const MONTHLY_SALES_COLUMNS = [
  { key: "month_label", label: "Month", format: "strongText" },
  { key: "invoice_count", label: "Invoices", align: "right", format: "qty" },
  { key: "total_quantity", label: "Units Sold", align: "right", format: "qty" },
  { key: "discount_amount", label: "Discounts", align: "right", format: "currency" },
  { key: "tax_amount", label: "GST Tax", align: "right", format: "currency" },
  { key: "gross_sales", label: "Gross Sales", align: "right", format: "currency" },
  { key: "returns_amount", label: "Returns", align: "right", format: "currency" },
  { key: "net_sales", label: "Net Sales", align: "right", format: "currencyStrong" },
  { key: "due_amount", label: "Due", align: "right", format: "currencyRose" },
];

export const buildMonthlySalesSummaryCards = (s) => [
  { label: "Net Revenue", value: s?.total_net_sales ?? 0, format: "currency", tone: "primary", subtitle: `${s?.total_months ?? 0} active months` },
  { label: "Gross Sales", value: s?.total_gross_sales ?? 0, format: "currency", tone: "neutral", subtitle: `${s?.total_invoices ?? 0} bills` },
  { label: "Tax Collected", value: s?.total_tax ?? 0, format: "currency", tone: "emerald", subtitle: `Disc ₹${Number(s?.total_discount || 0).toLocaleString("en-IN")}` },
  { label: "Returns Value", value: s?.total_returns_amount ?? 0, format: "currency", tone: "rose", subtitle: `${s?.total_quantity ?? 0} units sold` },
];

export const buildMonthlySalesInsight = (s) =>
  s?.total_months
    ? `Recorded ${formatCurrency(s.total_net_sales, false)} in net turnover over ${formatQty(
        s.total_months
      )} billing months, including ${formatCurrency(s.total_tax, false)} in GST tax.`
    : "";

export const useMonthlySalesReport = (params, options = {}) =>
  useReportData("sales/monthly", params, options);
