import ReportPageShell from "../../../shared/components/ReportPageShell.jsx";
import ReportSummaryStrip from "../../../shared/components/ReportSummaryStrip.jsx";
import ReportBarVisualizer from "../../../shared/components/ReportBarVisualizer.jsx";
import ReportDataTable from "../../../shared/components/ReportDataTable.jsx";
import { useReportWorkspace } from "../../../shared/hooks/useReportWorkspace.js";
import BrandShareLeaderboard from "../components/BrandShareLeaderboard.jsx";
import {
  BRAND_SALES_COLUMNS,
  BRAND_SALES_FILTER_META,
  buildBrandSalesSummaryCards,
} from "../services/salesByBrandService.js";

/**
 * Standalone Sales by Brand report page (/reports/sales/brand).
 */
export default function SalesByBrandReportPage() {
  const workspace = useReportWorkspace({
    endpoint: "sales/brand",
    filterMeta: BRAND_SALES_FILTER_META,
  });

  const { summary, rows, isFetching } = workspace;

  return (
    <ReportPageShell
      categoryId="sales"
      reportId="brand"
      title="Sales by Brand"
      subtitle="Brand revenue distribution, style velocity & gross margin"
      csvFilename="sales-by-brand"
      exportColumns={BRAND_SALES_COLUMNS}
      filterMeta={BRAND_SALES_FILTER_META}
      workspace={workspace}
    >
      <ReportSummaryStrip cards={buildBrandSalesSummaryCards(summary)} />

      <BrandShareLeaderboard rows={rows} />

      {rows.length > 0 && (
        <ReportBarVisualizer
          title="Revenue by Brand"
          kind="categorical"
          metricLabel="Revenue"
          rows={rows}
          labelKey="brand_name"
          valueKey="total_sales"
        />
      )}

      <ReportDataTable
        title="Brand Performance Table"
        rows={rows}
        columns={BRAND_SALES_COLUMNS}
        isFetching={isFetching}
      />
    </ReportPageShell>
  );
}
