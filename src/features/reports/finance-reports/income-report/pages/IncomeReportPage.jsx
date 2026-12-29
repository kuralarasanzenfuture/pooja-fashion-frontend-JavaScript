import ReportPageShell from "../../../shared/components/ReportPageShell.jsx";
import ReportSummaryStrip from "../../../shared/components/ReportSummaryStrip.jsx";
import ReportBarVisualizer from "../../../shared/components/ReportBarVisualizer.jsx";
import ReportDataTable from "../../../shared/components/ReportDataTable.jsx";
import { useReportWorkspace } from "../../../shared/hooks/useReportWorkspace.js";
import InflowChannelSplitCard from "../components/InflowChannelSplitCard.jsx";
import {
  buildIncomeInsight,
  buildIncomeSummaryCards,
  INCOME_REPORT_COLUMNS,
  INCOME_REPORT_FILTER_META,
} from "../services/incomeReportService.js";

/**
 * Standalone Income & Collections Report page (/reports/finance/income).
 */
export default function IncomeReportPage() {
  const workspace = useReportWorkspace({
    endpoint: "finance/income",
    filterMeta: INCOME_REPORT_FILTER_META,
  });

  const { summary, rows, filters, reportResp, meta, isFetching, setPage, setLimit } = workspace;

  return (
    <ReportPageShell
      categoryId="finance"
      reportId="income"
      title="Income & Collections Report"
      subtitle="POS counter receipts, customer credit recoveries & return deductions by date"
      csvFilename="finance-income"
      exportColumns={INCOME_REPORT_COLUMNS}
      filterMeta={INCOME_REPORT_FILTER_META}
      workspace={workspace}
    >
      <ReportSummaryStrip
        cards={buildIncomeSummaryCards(summary)}
        insight={buildIncomeInsight(summary)}
      />

      <InflowChannelSplitCard rows={rows} />

      {(rows.length > 0 || reportResp) && (
        <ReportBarVisualizer
          title="Daily Cash & Bank Inflow"
          kind="daily"
          metricLabel="Net inflow"
          rows={rows}
          labelKey="date"
          valueKey="total_cash_bank_inflow"
          fromDate={filters.fromDate}
          toDate={filters.toDate}
        />
      )}

      <ReportDataTable
        title="Daily Collections Register"
        rows={rows}
        columns={INCOME_REPORT_COLUMNS}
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
