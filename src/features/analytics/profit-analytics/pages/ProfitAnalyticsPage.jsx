import { useMemo, useState } from "react";
import { useParams } from "react-router-dom";
import AnalyticsPageShell from "../../shared/components/AnalyticsPageShell.jsx";
import { useAnalyticsWorkspace } from "../../shared/hooks/useAnalyticsWorkspace.js";
import { extractEntity } from "../../shared/utils/analyticsFormatters.js";
import {
  useProfitAnalyticsOverview,
  useProfitMargins,
  useProfitTrendsBranches,
} from "../hooks/useProfitAnalytics.js";
import ProfitComparisonKpis from "../components/ProfitComparisonKpis.jsx";
import ProfitWaterfallBridge from "../components/ProfitWaterfallBridge.jsx";
import MarginTrajectoryChart from "../components/MarginTrajectoryChart.jsx";
import ProfitMarginQuadrantPanel from "../components/ProfitMarginQuadrantPanel.jsx";

const SUB_TABS = [
  { id: "overview", label: "Full Profit Intelligence" },
  { id: "margins", label: "Category & SKU Margins" },
  { id: "trends-branches", label: "Trends & Branches" },
];

export default function ProfitAnalyticsPage() {
  const { tab } = useParams();
  const [selectedTab, setSelectedTab] = useState(tab || "overview");
  const [granularity, setGranularity] = useState("month");

  const workspace = useAnalyticsWorkspace({ defaultDays: 90, supportsBranch: true });

  const trendParams = useMemo(
    () => ({ ...workspace.baseParams, granularity }),
    [workspace.baseParams, granularity]
  );

  const overviewQuery = useProfitAnalyticsOverview(workspace.baseParams, {
    enabled: selectedTab === "overview",
  });
  const marginsQuery = useProfitMargins(workspace.baseParams, {
    enabled: selectedTab === "margins",
  });
  const trendsBranchesQuery = useProfitTrendsBranches(trendParams, {
    enabled: selectedTab === "overview" || selectedTab === "trends-branches",
  });

  const overviewData = extractEntity(overviewQuery.data) || {};
  const marginsData = extractEntity(marginsQuery.data) || {};
  const tbData = extractEntity(trendsBranchesQuery.data) || {};

  const activeQuery =
    selectedTab === "margins"
      ? marginsQuery
      : selectedTab === "trends-branches"
      ? trendsBranchesQuery
      : overviewQuery;

  const kpis = overviewData.kpis || marginsData.kpis || tbData.kpis || {};
  const activeDim = selectedTab === "margins" ? marginsData : overviewData;

  return (
    <AnalyticsPageShell
      sectionId="profit"
      title="Profit Analytics"
      subtitle="Revenue-to-net-profit waterfall, margin & markup spreads, discount erosion & branch profit"
      workspace={workspace}
      period={overviewData.period || marginsData.period || tbData.period}
      isFetching={activeQuery.isFetching || trendsBranchesQuery.isFetching}
      isError={activeQuery.isError}
      error={activeQuery.error}
      onRefetch={() => activeQuery.refetch()}
      extraControls={
        <div className="flex flex-wrap items-center gap-1.5">
          {SUB_TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setSelectedTab(t.id)}
              className={`px-3 py-1 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                selectedTab === t.id
                  ? "bg-primary text-primary-content border-primary shadow-xs"
                  : "bg-base-100 border-base-300 text-base-content/70 hover:border-primary/45"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      }
    >
      <ProfitComparisonKpis kpis={kpis} />

      {selectedTab === "overview" && <ProfitWaterfallBridge kpis={kpis} />}

      {(selectedTab === "overview" || selectedTab === "trends-branches") && (
        <MarginTrajectoryChart
          profitTrend={tbData.profit_trend || overviewData.profit_trend || []}
          granularity={granularity}
          onChangeGranularity={setGranularity}
        />
      )}

      <ProfitMarginQuadrantPanel
        categoryProfitability={activeDim.category_profitability || []}
        brandProfitability={activeDim.brand_profitability || []}
        branchProfitability={
          selectedTab === "trends-branches"
            ? tbData.branch_profitability || []
            : activeDim.branch_profitability || []
        }
        topProfitProducts={activeDim.top_profit_products || []}
        lowestMarginProducts={activeDim.lowest_margin_products || []}
      />
    </AnalyticsPageShell>
  );
}
