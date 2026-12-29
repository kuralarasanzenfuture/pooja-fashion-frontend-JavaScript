import ReportPageShell from "../../../shared/components/ReportPageShell.jsx";
import ReportSummaryStrip from "../../../shared/components/ReportSummaryStrip.jsx";
import ReportBarVisualizer from "../../../shared/components/ReportBarVisualizer.jsx";
import ReportDataTable from "../../../shared/components/ReportDataTable.jsx";
import { useReportWorkspace } from "../../../shared/hooks/useReportWorkspace.js";
import CategoryShareMixPanel from "../components/CategoryShareMixPanel.jsx";
import {
  CATEGORY_SALES_COLUMNS,
  CATEGORY_SALES_FILTER_META,
  buildCategorySalesSummaryCards,
} from "../services/salesByCategoryService.js";

/**
 * Standalone Sales by Category report page (/reports/sales/category).
 */
export default function SalesByCategoryReportPage() {
  const workspace = useReportWorkspace({
    endpoint: "sales/category",
    filterMeta: CATEGORY_SALES_FILTER_META,
  });

  const { summary, rows, isFetching } = workspace;

  return (
    <ReportPageShell
      categoryId="sales"
      reportId="category"
      title="Sales by Category"
      subtitle="Category-wise revenue mix, unit throughput & profit contribution"
      csvFilename="sales-by-category"
      exportColumns={CATEGORY_SALES_COLUMNS}
      filterMeta={CATEGORY_SALES_FILTER_META}
      workspace={workspace}
    >
      <ReportSummaryStrip cards={buildCategorySalesSummaryCards(summary)} />

      <CategoryShareMixPanel rows={rows} />

      {rows.length > 0 && (
        <ReportBarVisualizer
          title="Revenue by Category"
          kind="categorical"
          metricLabel="Revenue"
          rows={rows}
          labelKey="category_name"
          valueKey="total_sales"
        />
      )}

      <ReportDataTable
        title="Category Sales Breakdown"
        rows={rows}
        columns={CATEGORY_SALES_COLUMNS}
        isFetching={isFetching}
      />
    </ReportPageShell>
  );
}
