import { useParams } from "react-router-dom";
import { DailySalesReportPage } from "../daily-sales/index.js";
import { MonthlySalesReportPage } from "../monthly-sales/index.js";
import { SalesByProductReportPage } from "../sales-by-product/index.js";
import { SalesByCategoryReportPage } from "../sales-by-category/index.js";
import { SalesByBrandReportPage } from "../sales-by-brand/index.js";
import { SalesByEmployeeReportPage } from "../sales-by-employee/index.js";
import { SalesByPaymentReportPage } from "../sales-by-payment/index.js";

const REPORT_VIEW_MAP = {
  daily: DailySalesReportPage,
  monthly: MonthlySalesReportPage,
  product: SalesByProductReportPage,
  category: SalesByCategoryReportPage,
  brand: SalesByBrandReportPage,
  employee: SalesByEmployeeReportPage,
  payment: SalesByPaymentReportPage,
};

export default function SalesReportsPage() {
  const { reportKey = "daily" } = useParams();
  const ActivePage = REPORT_VIEW_MAP[reportKey] || DailySalesReportPage;
  return <ActivePage />;
}
