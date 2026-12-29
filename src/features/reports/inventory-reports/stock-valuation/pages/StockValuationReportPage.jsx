import ReportPageShell from "../../../shared/components/ReportPageShell.jsx";
import ReportSummaryStrip from "../../../shared/components/ReportSummaryStrip.jsx";
import ReportBarVisualizer from "../../../shared/components/ReportBarVisualizer.jsx";
import ReportDataTable from "../../../shared/components/ReportDataTable.jsx";
import { useReportWorkspace } from "../../../shared/hooks/useReportWorkspace.js";
import ValuationMarginSpreadPanel from "../components/ValuationMarginSpreadPanel.jsx";
import {
  STOCK_VALUATION_COLUMNS,
  STOCK_VALUATION_FILTER_META,
  buildStockValuationInsight,
  buildStockValuationSummaryCards,
} from "../services/stockValuationService.js";

/**
 * Standalone Inventory Valuation & Margin page (/reports/inventory/valuation).
 */
export default function StockValuationReportPage() {
  const workspace = useReportWorkspace({
    endpoint: "inventory/valuation",
    filterMeta: STOCK_VALUATION_FILTER_META,
  });

  const { summary, rows, meta, isFetching, setPage, setLimit } = workspace;

  return (
    <ReportPageShell
      categoryId="inventory"
      reportId="valuation"
      title="Inventory Valuation & Margin"
      subtitle="Cost vs Retail MRP value & potential profit grouped by product, variant, category or location"
      csvFilename="inventory-valuation"
      exportColumns={STOCK_VALUATION_COLUMNS}
      filterMeta={STOCK_VALUATION_FILTER_META}
      workspace={workspace}
    >
      <ReportSummaryStrip
        cards={buildStockValuationSummaryCards(summary)}
        insight={buildStockValuationInsight(summary)}
      />

      <ValuationMarginSpreadPanel summary={summary} />

      {rows.length > 0 && (
        <ReportBarVisualizer
          title="Valuation Breakdown (Retail Value)"
          kind="categorical"
          metricLabel="Retail value"
          rows={rows}
          labelKey="group_name"
          valueKey="retail_value"
        />
      )}

      <ReportDataTable
        title="Grouped Stock Valuation"
        rows={rows}
        columns={STOCK_VALUATION_COLUMNS}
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
