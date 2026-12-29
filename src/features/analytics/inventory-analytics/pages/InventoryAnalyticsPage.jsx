import { useState } from "react";
import { useParams } from "react-router-dom";
import AnalyticsPageShell from "../../shared/components/AnalyticsPageShell.jsx";
import { useAnalyticsWorkspace } from "../../shared/hooks/useAnalyticsWorkspace.js";
import { extractEntity } from "../../shared/utils/analyticsFormatters.js";
import {
  useInventoryAnalyticsOverview,
  useInventoryHealthAging,
  useInventoryTurnover,
} from "../hooks/useInventoryAnalytics.js";
import InventoryKpiGrid from "../components/InventoryKpiGrid.jsx";
import StockHealthDonutAndAging from "../components/StockHealthDonutAndAging.jsx";
import TurnoverVelocityLeaderboard from "../components/TurnoverVelocityLeaderboard.jsx";

const SUB_TABS = [
  { id: "overview", label: "Full Stock Intelligence" },
  { id: "turnover", label: "Turnover & Velocity" },
  { id: "health-aging", label: "Health, Aging & Warehouses" },
];

export default function InventoryAnalyticsPage() {
  const { tab } = useParams();
  const [selectedTab, setSelectedTab] = useState(tab || "overview");
  const workspace = useAnalyticsWorkspace({ defaultDays: 30, supportsBranch: true });

  const overviewQuery = useInventoryAnalyticsOverview(workspace.baseParams, {
    enabled: selectedTab === "overview",
  });
  const turnoverQuery = useInventoryTurnover(workspace.baseParams, {
    enabled: selectedTab === "overview" || selectedTab === "turnover",
  });
  const healthQuery = useInventoryHealthAging(workspace.baseParams, {
    enabled: selectedTab === "health-aging",
  });

  const overviewData = extractEntity(overviewQuery.data) || {};
  const turnoverData = extractEntity(turnoverQuery.data) || {};
  const healthData = extractEntity(healthQuery.data) || {};

  const activeQuery =
    selectedTab === "turnover"
      ? turnoverQuery
      : selectedTab === "health-aging"
      ? healthQuery
      : overviewQuery;

  return (
    <AnalyticsPageShell
      sectionId="inventory"
      title="Inventory Analytics"
      subtitle="Annualized turnover, sell-through velocity, 5-bucket stock health, aging cohorts & locations"
      workspace={workspace}
      period={overviewData.period || turnoverData.period || healthData.period}
      supportsSearch
      searchPlaceholder="Filter product SKU or style..."
      isFetching={activeQuery.isFetching || turnoverQuery.isFetching}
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
      {selectedTab === "overview" && <InventoryKpiGrid kpis={overviewData.kpis} />}

      {(selectedTab === "overview" || selectedTab === "health-aging") && (
        <StockHealthDonutAndAging
          stockHealth={selectedTab === "health-aging" ? healthData.stock_health : overviewData.stock_health}
          stockAging={selectedTab === "health-aging" ? healthData.stock_aging : overviewData.stock_aging}
          locations={selectedTab === "health-aging" ? healthData.locations : overviewData.locations}
          categoryStockValue={overviewData.category_stock_value || []}
        />
      )}

      {(selectedTab === "overview" || selectedTab === "turnover") && (
        <TurnoverVelocityLeaderboard
          summary={turnoverData.summary}
          items={turnoverData.items || []}
        />
      )}
    </AnalyticsPageShell>
  );
}
