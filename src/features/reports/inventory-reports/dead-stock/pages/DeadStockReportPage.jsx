import ReportPageShell from "../../../shared/components/ReportPageShell.jsx";
import ReportSummaryStrip from "../../../shared/components/ReportSummaryStrip.jsx";
import ReportDataTable from "../../../shared/components/ReportDataTable.jsx";
import { useReportWorkspace } from "../../../shared/hooks/useReportWorkspace.js";
import DeadCapitalExposurePanel from "../components/DeadCapitalExposurePanel.jsx";
import {
  DEAD_STOCK_COLUMNS,
  DEAD_STOCK_FILTER_META,
  buildDeadStockSummaryCards,
} from "../services/deadStockService.js";

/**
 * Standalone Dead & Stagnant Stock page (/reports/inventory/dead).
 */
export default function DeadStockReportPage() {
  const workspace = useReportWorkspace({
    endpoint: "inventory/dead",
    filterMeta: DEAD_STOCK_FILTER_META,
  });

  const { summary, rows, meta, isFetching, setPage, setLimit } = workspace;

  return (
    <ReportPageShell
      categoryId="inventory"
      reportId="dead"
      title="Dead & Stagnant Stock"
      subtitle="Unsold inventory tying up working capital over the configured lookback window"
      csvFilename="inventory-dead"
      exportColumns={DEAD_STOCK_COLUMNS}
      filterMeta={DEAD_STOCK_FILTER_META}
      workspace={workspace}
    >
      <ReportSummaryStrip cards={buildDeadStockSummaryCards(summary)} />

      <DeadCapitalExposurePanel rows={rows} />

      <ReportDataTable
        title="Stagnant Stock Register"
        rows={rows}
        columns={DEAD_STOCK_COLUMNS}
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
