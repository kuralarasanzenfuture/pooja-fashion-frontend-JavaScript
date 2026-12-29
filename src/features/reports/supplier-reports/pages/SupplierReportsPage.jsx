import { useParams } from "react-router-dom";
import { SupplierPurchasesReportPage } from "../supplier-purchases/index.js";
import { SupplierDueReportPage } from "../supplier-due/index.js";
import { SupplierStatementsReportPage } from "../supplier-statements/index.js";

const REPORT_VIEW_MAP = {
  purchases: SupplierPurchasesReportPage,
  due: SupplierDueReportPage,
  statements: SupplierStatementsReportPage,
};

export default function SupplierReportsPage() {
  const { reportKey = "purchases" } = useParams();
  const ActivePage = REPORT_VIEW_MAP[reportKey] || SupplierPurchasesReportPage;
  return <ActivePage />;
}
