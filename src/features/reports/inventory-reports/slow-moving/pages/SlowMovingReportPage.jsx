import ReportPageShell from "../../../shared/components/ReportPageShell.jsx";
import ReportSummaryStrip from "../../../shared/components/ReportSummaryStrip.jsx";
import ReportDataTable from "../../../shared/components/ReportDataTable.jsx";
import { useReportWorkspace } from "../../../shared/hooks/useReportWorkspace.js";
import ClearanceOpportunityPanel from "../components/ClearanceOpportunityPanel.jsx";
import {
  SLOW_MOVING_COLUMNS,
  SLOW_MOVING_FILTER_META,
  buildSlowMovingSummaryCards,
} from "../services/slowMovingService.js";

/**
 * Standalone Slow Moving Products page (/reports/inventory/slow).
 */
export default function SlowMovingReportPage() {
  const workspace = useReportWorkspace({
    endpoint: "inventory/slow",
    filterMeta: SLOW_MOVING_FILTER_META,
  });

  const { summary, rows, meta, isFetching, setPage, setLimit } = workspace;

  return (
    <ReportPageShell
      categoryId="inventory"
      reportId="slow"
      title="Slow Moving Products"
      subtitle="Low-velocity inventory candidates for discounts, bundles or seasonal clearance"
      csvFilename="inventory-slow"
      exportColumns={SLOW_MOVING_COLUMNS}
      filterMeta={SLOW_MOVING_FILTER_META}
      workspace={workspace}
    >
      <ReportSummaryStrip cards={buildSlowMovingSummaryCards(summary)} />

      <ClearanceOpportunityPanel rows={rows} />

      <ReportDataTable
        title="Slow-Turnover SKUs"
        rows={rows}
        columns={SLOW_MOVING_COLUMNS}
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
