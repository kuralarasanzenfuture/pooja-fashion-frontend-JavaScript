import ReportPageShell from "../../../shared/components/ReportPageShell.jsx";
import ReportSummaryStrip from "../../../shared/components/ReportSummaryStrip.jsx";
import ReportBarVisualizer from "../../../shared/components/ReportBarVisualizer.jsx";
import ReportDataTable from "../../../shared/components/ReportDataTable.jsx";
import { useReportWorkspace } from "../../../shared/hooks/useReportWorkspace.js";
import MonthlyTurnoverHighlights from "../components/MonthlyTurnoverHighlights.jsx";
import {
  MONTHLY_SALES_COLUMNS,
  MONTHLY_SALES_FILTER_META,
  buildMonthlySalesInsight,
  buildMonthlySalesSummaryCards,
} from "../services/monthlySalesService.js";

/**
 * Standalone Monthly Sales Breakdown page (/reports/sales/monthly).
 */
export default function MonthlySalesReportPage() {
  const workspace = useReportWorkspace({
    endpoint: "sales/monthly",
    filterMeta: MONTHLY_SALES_FILTER_META,
  });

  const { summary, rows, filters, reportResp, isFetching } = workspace;

  return (
    <ReportPageShell
      categoryId="sales"
      reportId="monthly"
      title="Monthly Sales Breakdown"
      subtitle="Month-by-month revenue, discounts, GST taxes & returns across the year"
      csvFilename="sales-monthly"
      exportColumns={MONTHLY_SALES_COLUMNS}
      filterMeta={MONTHLY_SALES_FILTER_META}
      workspace={workspace}
    >
      <ReportSummaryStrip
        cards={buildMonthlySalesSummaryCards(summary)}
        insight={buildMonthlySalesInsight(summary)}
      />

      <MonthlyTurnoverHighlights rows={rows} summary={summary} year={filters.year} />

      {(rows.length > 0 || reportResp) && (
        <ReportBarVisualizer
          title="Monthly Net Sales"
          kind="monthly"
          metricLabel="Net sales"
          rows={rows}
          labelKey="month_label"
          valueKey="net_sales"
          year={filters.year}
          fromDate={filters.fromDate}
          toDate={filters.toDate}
        />
      )}

      <ReportDataTable
        title="Monthly Breakdown Records"
        rows={rows}
        columns={MONTHLY_SALES_COLUMNS}
        isFetching={isFetching}
      />
    </ReportPageShell>
  );
}
