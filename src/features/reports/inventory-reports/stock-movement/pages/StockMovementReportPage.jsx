import ReportPageShell from "../../../shared/components/ReportPageShell.jsx";
import ReportSummaryStrip from "../../../shared/components/ReportSummaryStrip.jsx";
import ReportDataTable from "../../../shared/components/ReportDataTable.jsx";
import { useReportWorkspace } from "../../../shared/hooks/useReportWorkspace.js";
import MovementBreakdownPanel from "../../components/MovementBreakdownPanel.jsx";
import {
  STOCK_MOVEMENT_COLUMNS,
  STOCK_MOVEMENT_FILTER_META,
  buildStockMovementSummaryCards,
} from "../services/stockMovementService.js";

/**
 * Standalone Stock Movement Ledger page (/reports/inventory/movement).
 */
export default function StockMovementReportPage() {
  const workspace = useReportWorkspace({
    endpoint: "inventory/movement",
    filterMeta: STOCK_MOVEMENT_FILTER_META,
  });

  const { summary, rows, meta, isFetching, setPage, setLimit } = workspace;

  return (
    <ReportPageShell
      categoryId="inventory"
      reportId="movement"
      title="Stock Movement Ledger"
      subtitle="Audit inward receipts, counter sales, transfers, adjustments & opening stock"
      csvFilename="inventory-movement"
      exportColumns={STOCK_MOVEMENT_COLUMNS}
      filterMeta={STOCK_MOVEMENT_FILTER_META}
      workspace={workspace}
    >
      <ReportSummaryStrip cards={buildStockMovementSummaryCards(summary)} />

      <MovementBreakdownPanel summary={summary} />

      <ReportDataTable
        title="Movement Audit Entries"
        rows={rows}
        columns={STOCK_MOVEMENT_COLUMNS}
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
