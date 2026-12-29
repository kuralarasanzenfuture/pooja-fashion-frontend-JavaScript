import { useParams } from "react-router-dom";
import { IncomeReportPage } from "../income-report/index.js";
import { ExpenseReportPage } from "../expense-report/index.js";
import { CashReportPage } from "../cash-report/index.js";
import { BankReportPage } from "../bank-report/index.js";
import { ProfitLossReportPage } from "../profit-loss/index.js";

const REPORT_VIEW_MAP = {
  income: IncomeReportPage,
  expense: ExpenseReportPage,
  cash: CashReportPage,
  bank: BankReportPage,
  pl: ProfitLossReportPage,
};

export default function FinanceReportsPage() {
  const { reportKey = "income" } = useParams();
  const ActivePage = REPORT_VIEW_MAP[reportKey] || IncomeReportPage;
  return <ActivePage />;
}
