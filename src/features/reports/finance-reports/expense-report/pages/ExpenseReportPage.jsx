import ReportPageShell from "../../../shared/components/ReportPageShell.jsx";
import ReportSummaryStrip from "../../../shared/components/ReportSummaryStrip.jsx";
import ReportDataTable from "../../../shared/components/ReportDataTable.jsx";
import { useReportWorkspace } from "../../../shared/hooks/useReportWorkspace.js";
import OutflowCategorySplitCard from "../components/OutflowCategorySplitCard.jsx";
import {
  buildExpenseInsight,
  buildExpenseSummaryCards,
  EXPENSE_REPORT_COLUMNS,
  EXPENSE_REPORT_FILTER_META,
} from "../services/expenseReportService.js";

/**
 * Standalone Expense & Outflow Report page (/reports/finance/expense).
 */
export default function ExpenseReportPage() {
  const workspace = useReportWorkspace({
    endpoint: "finance/expense",
    filterMeta: EXPENSE_REPORT_FILTER_META,
  });

  const { summary, rows, meta, isFetching, setPage, setLimit } = workspace;

  return (
    <ReportPageShell
      categoryId="finance"
      reportId="expense"
      title="Expense & Outflow Report"
      subtitle="Supplier payments, purchase freight/charges & active employee payroll outflows"
      csvFilename="finance-expense"
      exportColumns={EXPENSE_REPORT_COLUMNS}
      filterMeta={EXPENSE_REPORT_FILTER_META}
      workspace={workspace}
    >
      <ReportSummaryStrip
        cards={buildExpenseSummaryCards(summary)}
        insight={buildExpenseInsight(summary)}
      />

      <OutflowCategorySplitCard summary={summary} />

      <ReportDataTable
        title="Itemized Outflow Vouchers"
        rows={rows}
        columns={EXPENSE_REPORT_COLUMNS}
        meta={meta}
        supportsPagination
        isFetching={isFetching}
        onChangePage={setPage}
        onChangeLimit={(n) => {
          setLimit(n);
          setPage(1);
        }}
      />
    </ReportPageShell>
  );
}
