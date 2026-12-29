import { useQuery } from "@tanstack/react-query";
import api from "../../../../../config/api.js";
import { queryKeys } from "../../../../../query/queryKeys.js";
import { exportReportCsv } from "../../../shared/utils/reportFormatters.js";

const cleanParams = (params = {}) => {
  const out = {};
  Object.entries(params || {}).forEach(([key, val]) => {
    if (val === "" || val === undefined || val === null) return;
    out[key] = val;
  });
  return out;
};

/**
 * Fetches Daily Sales register, hourly intraday curve, timestamped events, and rollups.
 */
export const fetchDailySalesReport = async (params = {}) => {
  const response = await api.get("/reports/sales/daily", {
    params: cleanParams(params),
  });
  return response.data;
};

/**
 * React Query hook dedicated to the Daily Sales report workspace.
 */
export const useDailySalesReport = (params = {}, options = {}) =>
  useQuery({
    queryKey: queryKeys.reports.run("sales/daily", params),
    queryFn: () => fetchDailySalesReport(params),
    placeholderData: (prev) => prev,
    staleTime: 1000 * 30,
    enabled: options.enabled !== false,
    ...options,
  });

export const DAILY_SALES_EXPORT_COLUMNS = [
  { key: "date", label: "Date" },
  { key: "invoice_count", label: "Bills" },
  { key: "pos_bill_count", label: "POS Bills" },
  { key: "tax_invoice_count", label: "Tax Invoices" },
  { key: "total_quantity", label: "Qty" },
  { key: "subtotal", label: "Subtotal" },
  { key: "discount_amount", label: "Discounts" },
  { key: "tax_amount", label: "GST Tax" },
  { key: "gross_sales", label: "Gross Sales" },
  { key: "returns_amount", label: "Returns" },
  { key: "net_sales", label: "Net Sales" },
  { key: "paid_amount", label: "Paid" },
  { key: "due_amount", label: "Due" },
];

export const exportDailySalesRegisterCsv = (rows = []) => {
  exportReportCsv({
    filename: "daily-sales-register",
    columns: DAILY_SALES_EXPORT_COLUMNS,
    rows,
  });
};
