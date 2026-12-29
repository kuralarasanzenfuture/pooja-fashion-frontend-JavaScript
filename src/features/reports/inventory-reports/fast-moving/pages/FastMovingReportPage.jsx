import ReportPageShell from "../../../shared/components/ReportPageShell.jsx";
import ReportSummaryStrip from "../../../shared/components/ReportSummaryStrip.jsx";
import ReportBarVisualizer from "../../../shared/components/ReportBarVisualizer.jsx";
import ReportDataTable from "../../../shared/components/ReportDataTable.jsx";
import { useReportWorkspace } from "../../../shared/hooks/useReportWorkspace.js";
import FastMoverVelocityCards from "../components/FastMoverVelocityCards.jsx";
import {
  FAST_MOVING_COLUMNS,
  FAST_MOVING_FILTER_META,
  buildFastMovingSummaryCards,
} from "../services/fastMovingService.js";

/**
 * Standalone Fast Moving Products page (/reports/inventory/fast).
 */
export default function FastMovingReportPage() {
  const workspace = useReportWorkspace({
    endpoint: "inventory/fast",
    filterMeta: FAST_MOVING_FILTER_META,
  });

  const { summary, rows, meta, isFetching, setPage, setLimit } = workspace;

  return (
    <ReportPageShell
      categoryId="inventory"
      reportId="fast"
      title="Fast Moving Products"
      subtitle="High-velocity styles ranked by daily sell-through rate & remaining days of cover"
      csvFilename="inventory-fast"
      exportColumns={FAST_MOVING_COLUMNS}
      filterMeta={FAST_MOVING_FILTER_META}
      workspace={workspace}
    >
      <ReportSummaryStrip cards={buildFastMovingSummaryCards(summary)} />

      <FastMoverVelocityCards rows={rows} />

      {rows.length > 0 && (
        <ReportBarVisualizer
          title="Fast Movers Revenue"
          kind="categorical"
          metricLabel="Revenue"
          rows={rows}
          labelKey="product_name"
          valueKey="total_revenue"
        />
      )}

      <ReportDataTable
        title="Fast Velocity Styles"
        rows={rows}
        columns={FAST_MOVING_COLUMNS}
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
