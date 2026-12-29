import ReportPageShell from "../../../shared/components/ReportPageShell.jsx";
import ReportSummaryStrip from "../../../shared/components/ReportSummaryStrip.jsx";
import ReportDataTable from "../../../shared/components/ReportDataTable.jsx";
import { useReportWorkspace } from "../../../shared/hooks/useReportWorkspace.js";
import StockAllocationMeter from "../components/StockAllocationMeter.jsx";
import {
  CURRENT_STOCK_COLUMNS,
  CURRENT_STOCK_FILTER_META,
  buildCurrentStockInsight,
  buildCurrentStockSummaryCards,
} from "../services/currentStockService.js";

/**
 * Standalone Current Stock Snapshot page (/reports/inventory/current).
 */
export default function CurrentStockReportPage() {
  const workspace = useReportWorkspace({
    endpoint: "inventory/current",
    filterMeta: CURRENT_STOCK_FILTER_META,
  });

  const { summary, rows, meta, isFetching, setPage, setLimit } = workspace;

  return (
    <ReportPageShell
      categoryId="inventory"
      reportId="current"
      title="Current Stock Snapshot"
      subtitle="On-hand, reserved & available garment quantities across store locations"
      csvFilename="inventory-current"
      exportColumns={CURRENT_STOCK_COLUMNS}
      filterMeta={CURRENT_STOCK_FILTER_META}
      workspace={workspace}
    >
      <ReportSummaryStrip
        cards={buildCurrentStockSummaryCards(summary)}
        insight={buildCurrentStockInsight(summary)}
      />

      <StockAllocationMeter summary={summary} />

      <ReportDataTable
        title="Live SKU Inventory Balances"
        rows={rows}
        columns={CURRENT_STOCK_COLUMNS}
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
