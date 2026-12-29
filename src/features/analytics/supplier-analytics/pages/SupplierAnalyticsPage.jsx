import { useState } from "react";
import { useParams } from "react-router-dom";
import AnalyticsPageShell from "../../shared/components/AnalyticsPageShell.jsx";
import { useAnalyticsWorkspace } from "../../shared/hooks/useAnalyticsWorkspace.js";
import { extractEntity } from "../../shared/utils/analyticsFormatters.js";
import {
  useSupplierAnalyticsOverview,
  useSupplierPerformance,
  useSupplierSpendPayables,
} from "../hooks/useSupplierAnalytics.js";
import SupplierKpiGrid from "../components/SupplierKpiGrid.jsx";
import VendorScorecardBoard from "../components/VendorScorecardBoard.jsx";
import SpendVsPaymentsGroupedChart from "../components/SpendVsPaymentsGroupedChart.jsx";
import PayablesAgingBracketPanel from "../components/PayablesAgingBracketPanel.jsx";

const SUB_TABS = [
  { id: "overview", label: "Full Vendor Intelligence" },
  { id: "performance", label: "Vendor Scorecard" },
  { id: "spend-payables", label: "Spend & AP Aging" },
];

export default function SupplierAnalyticsPage() {
  const { tab } = useParams();
  const [selectedTab, setSelectedTab] = useState(tab || "overview");
  const workspace = useAnalyticsWorkspace({ defaultDays: 90, supportsBranch: true });

  const overviewQuery = useSupplierAnalyticsOverview(workspace.baseParams, {
    enabled: selectedTab === "overview",
  });
  const perfQuery = useSupplierPerformance(workspace.baseParams, {
    enabled: selectedTab === "performance",
  });
  const spendQuery = useSupplierSpendPayables(workspace.baseParams, {
    enabled: selectedTab === "spend-payables",
  });

  const overviewData = extractEntity(overviewQuery.data) || {};
  const perfData = extractEntity(perfQuery.data) || {};
  const spendData = extractEntity(spendQuery.data) || {};

  const activeQuery =
    selectedTab === "performance"
      ? perfQuery
      : selectedTab === "spend-payables"
      ? spendQuery
      : overviewQuery;

  return (
    <AnalyticsPageShell
      sectionId="suppliers"
      title="Supplier Analytics"
      subtitle="Weighted vendor quality & delivery scorecards, procurement spend & accounts payable aging"
      workspace={workspace}
      period={overviewData.period || perfData.period || spendData.period}
      supportsSearch
      searchPlaceholder="Filter supplier code or vendor name..."
      isFetching={activeQuery.isFetching}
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
      {selectedTab === "overview" && <SupplierKpiGrid kpis={overviewData.kpis} />}

      {(selectedTab === "overview" || selectedTab === "performance") && (
        <VendorScorecardBoard
          kpis={overviewData.kpis}
          summary={perfData.summary}
          scorecard={selectedTab === "performance" ? perfData.scorecard : overviewData.supplier_scorecard}
        />
      )}

      {(selectedTab === "overview" || selectedTab === "spend-payables") && (
        <>
          <SpendVsPaymentsGroupedChart
            monthlySpendTrend={
              selectedTab === "spend-payables"
                ? spendData.monthly_spend_trend
                : overviewData.monthly_spend_trend
            }
          />
          <PayablesAgingBracketPanel
            payablesAging={
              selectedTab === "spend-payables" ? spendData.payables_aging : overviewData.payables_aging
            }
            groupDistribution={
              selectedTab === "spend-payables"
                ? spendData.group_distribution
                : overviewData.group_distribution
            }
          />
        </>
      )}
    </AnalyticsPageShell>
  );
}
