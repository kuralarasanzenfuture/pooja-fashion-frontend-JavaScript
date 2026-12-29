import { useParams } from "react-router-dom";
import { TaxSummaryReportPage } from "../tax-summary/index.js";
import { GstSalesReportPage } from "../gst-sales/index.js";
import { GstPurchasesReportPage } from "../gst-purchases/index.js";
import { TaxCollectionReportPage } from "../tax-collection/index.js";

const REPORT_VIEW_MAP = {
  summary: TaxSummaryReportPage,
  "gst-sales": GstSalesReportPage,
  "gst-purchases": GstPurchasesReportPage,
  collection: TaxCollectionReportPage,
};

export default function TaxReportsPage() {
  const { reportKey = "summary" } = useParams();
  const ActivePage = REPORT_VIEW_MAP[reportKey] || TaxSummaryReportPage;
  return <ActivePage />;
}
