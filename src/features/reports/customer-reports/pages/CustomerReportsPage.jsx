import { useParams } from "react-router-dom";
import { CustomerSalesReportPage } from "../customer-sales/index.js";
import { CustomerDueReportPage } from "../customer-due/index.js";
import { CustomerStatementsReportPage } from "../customer-statements/index.js";

const REPORT_VIEW_MAP = {
  sales: CustomerSalesReportPage,
  due: CustomerDueReportPage,
  statements: CustomerStatementsReportPage,
};

export default function CustomerReportsPage() {
  const { reportKey = "sales" } = useParams();
  const ActivePage = REPORT_VIEW_MAP[reportKey] || CustomerSalesReportPage;
  return <ActivePage />;
}
