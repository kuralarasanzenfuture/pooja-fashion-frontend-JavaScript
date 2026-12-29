import ReportPageShell from "../../../shared/components/ReportPageShell.jsx";
import ReportSummaryStrip from "../../../shared/components/ReportSummaryStrip.jsx";
import ReportBarVisualizer from "../../../shared/components/ReportBarVisualizer.jsx";
import ReportDataTable from "../../../shared/components/ReportDataTable.jsx";
import { useReportWorkspace } from "../../../shared/hooks/useReportWorkspace.js";
import ProfitLossWaterfallPanel from "../components/ProfitLossWaterfallPanel.jsx";
import {
  buildProfitLossInsight,
  buildProfitLossSummaryCards,
  PROFIT_LOSS_COLUMNS,
  PROFIT_LOSS_FILTER_META,
} from "../services/profitLossService.js";

/**
 * Standalone Profit & Loss Statement page (/reports/finance/pl).
 */
export default function ProfitLossReportPage() {
  const workspace = useReportWorkspace({
    endpoint: "finance/pl",
    itemsKey: "monthly_trend",
    filterMeta: PROFIT_LOSS_FILTER_META,
  });

  const { summary, rows, filters, reportResp, isFetching } = workspace;

  return (
    <ReportPageShell
      categoryId="finance"
      reportId="pl"
      title="Profit & Loss Statement"
      subtitle="Taxable net sales, return-adjusted COGS, gross margin, operating expenses & net profit"
      csvFilename="finance-pl"
      exportColumns={PROFIT_LOSS_COLUMNS}
      filterMeta={PROFIT_LOSS_FILTER_META}
      workspace={workspace}
    >
      <ReportSummaryStrip
        cards={buildProfitLossSummaryCards(summary)}
        insight={buildProfitLossInsight(summary)}
      />

      <ProfitLossWaterfallPanel summary={summary} />

      {(rows.length > 0 || reportResp) && (
        <ReportBarVisualizer
          title="Monthly Gross Profit Trend"
          kind="monthly"
          metricLabel="Gross profit"
          rows={rows}
          labelKey="month_key"
          valueKey="gross_profit"
          fromDate={filters.fromDate}
          toDate={filters.toDate}
        />
      )}

      <ReportDataTable
        title="Monthly Gross Margin Trend"
        rows={rows}
        columns={PROFIT_LOSS_COLUMNS}
        isFetching={isFetching}
      />
    </ReportPageShell>
  );
}
