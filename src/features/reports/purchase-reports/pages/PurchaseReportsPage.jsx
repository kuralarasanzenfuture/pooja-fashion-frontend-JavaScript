import { useParams } from "react-router-dom";
import { PurchaseSummaryReportPage } from "../purchase-summary/index.js";
import { PurchaseBySupplierReportPage } from "../purchase-by-supplier/index.js";
import { PurchaseByProductReportPage } from "../purchase-by-product/index.js";
import { PurchaseReturnsReportPage } from "../purchase-returns/index.js";

const REPORT_VIEW_MAP = {
  summary: PurchaseSummaryReportPage,
  supplier: PurchaseBySupplierReportPage,
  product: PurchaseByProductReportPage,
  returns: PurchaseReturnsReportPage,
};

export default function PurchaseReportsPage() {
  const { reportKey = "summary" } = useParams();
  const ActivePage = REPORT_VIEW_MAP[reportKey] || PurchaseSummaryReportPage;
  return <ActivePage />;
}
