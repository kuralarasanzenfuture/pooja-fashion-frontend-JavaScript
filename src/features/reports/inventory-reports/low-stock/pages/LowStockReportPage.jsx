import ReportPageShell from "../../../shared/components/ReportPageShell.jsx";
import ReportSummaryStrip from "../../../shared/components/ReportSummaryStrip.jsx";
import ReportDataTable from "../../../shared/components/ReportDataTable.jsx";
import { useReportWorkspace } from "../../../shared/hooks/useReportWorkspace.js";
import ReorderUrgencyPanel from "../components/ReorderUrgencyPanel.jsx";
import {
  LOW_STOCK_COLUMNS,
  LOW_STOCK_FILTER_META,
  buildLowStockInsight,
  buildLowStockSummaryCards,
} from "../services/lowStockService.js";

/**
 * Standalone Low & Out-of-Stock Alerts page (/reports/inventory/low).
 */
export default function LowStockReportPage() {
  const workspace = useReportWorkspace({
    endpoint: "inventory/low",
    filterMeta: LOW_STOCK_FILTER_META,
  });

  const { summary, rows, meta, isFetching, setPage, setLimit } = workspace;

  return (
    <ReportPageShell
      categoryId="inventory"
      reportId="low"
      title="Low & Out-of-Stock Alerts"
      subtitle="Identify SKUs below reorder threshold so fast sellers never stock out"
      csvFilename="inventory-low"
      exportColumns={LOW_STOCK_COLUMNS}
      filterMeta={LOW_STOCK_FILTER_META}
      workspace={workspace}
    >
      <ReportSummaryStrip
        cards={buildLowStockSummaryCards(summary)}
        insight={buildLowStockInsight(summary)}
      />

      <ReorderUrgencyPanel rows={rows} />

      <ReportDataTable
        title="SKUs Requiring Replenishment"
        rows={rows}
        columns={LOW_STOCK_COLUMNS}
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
