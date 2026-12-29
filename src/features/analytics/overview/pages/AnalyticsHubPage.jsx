import AnalyticsPageShell from "../../shared/components/AnalyticsPageShell.jsx";
import { useAnalyticsWorkspace } from "../../shared/hooks/useAnalyticsWorkspace.js";
import { extractEntity } from "../../shared/utils/analyticsFormatters.js";
import { useExecutiveOverview } from "../hooks/useExecutiveOverview.js";
import DomainHealthScorecardGrid from "../components/DomainHealthScorecardGrid.jsx";
import WaterfallBridgeChart from "../../shared/components/charts/WaterfallBridgeChart.jsx";
import { buildProfitWaterfallSteps } from "../../profit-analytics/utils/profitAnalyticsHelpers.js";

/**
 * Executive Analytics Hub (/analytics) uniting all 6 analytical domains.
 */
export default function AnalyticsHubPage() {
  const workspace = useAnalyticsWorkspace({ defaultDays: 30, supportsBranch: true });
  const overviewQuery = useExecutiveOverview(workspace.baseParams);
  const overview = extractEntity(overviewQuery.data) || {};
  const waterfallSteps = buildProfitWaterfallSteps(overview.profit);

  return (
    <AnalyticsPageShell
      sectionId="hub"
      title="Executive Business Analytics"
      subtitle="Unified decision intelligence across sales velocity, Pareto catalog, inventory turnover, RFM buyers, suppliers & margin"
      workspace={workspace}
      period={overview.period}
      isFetching={overviewQuery.isFetching}
      isError={overviewQuery.isError}
      error={overviewQuery.error}
      onRefetch={() => overviewQuery.refetch()}
    >
      <DomainHealthScorecardGrid overview={overview} />

      {waterfallSteps.length > 0 && (
        <WaterfallBridgeChart
          title="Executive Margin Snapshot Bridge"
          subtitle="Period profitability flow from Net Taxable Sales to Net Operating Profit"
          steps={waterfallSteps}
        />
      )}
    </AnalyticsPageShell>
  );
}
