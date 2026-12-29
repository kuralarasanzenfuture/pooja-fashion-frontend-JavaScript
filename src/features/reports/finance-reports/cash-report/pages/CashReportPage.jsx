import ReportPageShell from "../../../shared/components/ReportPageShell.jsx";
import ReportSummaryStrip from "../../../shared/components/ReportSummaryStrip.jsx";
import ReportDataTable from "../../../shared/components/ReportDataTable.jsx";
import { useReportWorkspace } from "../../../shared/hooks/useReportWorkspace.js";
import CashDrawerOverview from "../components/CashDrawerOverview.jsx";
import {
  buildCashSummaryCards,
  CASH_REPORT_COLUMNS,
  CASH_REPORT_FILTER_META,
} from "../services/cashReportService.js";

/**
 * Standalone Cash Flow & Drawer Sessions page (/reports/finance/cash).
 */
export default function CashReportPage() {
  const workspace = useReportWorkspace({
    endpoint: "finance/cash",
    filterMeta: CASH_REPORT_FILTER_META,
  });

  const { payload, summary, rows, meta, isFetching, setPage, setLimit } = workspace;

  return (
    <ReportPageShell
      categoryId="finance"
      reportId="cash"
      title="Cash Flow & Drawer Sessions"
      subtitle="Cash sales, customer cash receipts, refunds, cash payouts & live register reconciliations"
      csvFilename="finance-cash"
      exportColumns={CASH_REPORT_COLUMNS}
      filterMeta={CASH_REPORT_FILTER_META}
      workspace={workspace}
    >
      <ReportSummaryStrip cards={buildCashSummaryCards(summary)} />

      <CashDrawerOverview summary={summary} sessions={payload?.register_sessions} />

      <ReportDataTable
        title="Cash Drawer Transactions"
        rows={rows}
        columns={CASH_REPORT_COLUMNS}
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
