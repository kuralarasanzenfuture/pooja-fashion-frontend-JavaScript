import { useMemo, useState } from "react";
import { useParams } from "react-router-dom";
import AnalyticsPageShell from "../../shared/components/AnalyticsPageShell.jsx";
import { useAnalyticsWorkspace } from "../../shared/hooks/useAnalyticsWorkspace.js";
import { extractEntity } from "../../shared/utils/analyticsFormatters.js";
import {
  useSalesAnalyticsOverview,
  useSalesChannels,
  useSalesPeakHours,
  useSalesTrends,
} from "../hooks/useSalesAnalytics.js";
import SalesComparisonKpis from "../components/SalesComparisonKpis.jsx";
import SalesTrendsDualChart from "../components/SalesTrendsDualChart.jsx";
import PeakBillingHeatmapPanel from "../components/PeakBillingHeatmapPanel.jsx";
import ChannelDonutAndBranchesPanel from "../components/ChannelDonutAndBranchesPanel.jsx";

const SUB_TABS = [
  { id: "overview", label: "Full Sales Intelligence" },
  { id: "trends", label: "Revenue Trends" },
  { id: "peak-hours", label: "Peak Hours & Days" },
  { id: "channels", label: "Channels & Counters" },
];

export default function SalesAnalyticsPage() {
  const { tab } = useParams();
  const [selectedTab, setSelectedTab] = useState(tab || "overview");
  const [granularity, setGranularity] = useState("day");
  const [saleType, setSaleType] = useState("all");

  const workspace = useAnalyticsWorkspace({ defaultDays: 30, supportsBranch: true });

  const trendParams = useMemo(
    () => ({ ...workspace.baseParams, granularity, sale_type: saleType }),
    [workspace.baseParams, granularity, saleType]
  );

  const overviewQuery = useSalesAnalyticsOverview(workspace.baseParams, {
    enabled: selectedTab === "overview",
  });
  const trendsQuery = useSalesTrends(trendParams, {
    enabled: selectedTab === "overview" || selectedTab === "trends",
  });
  const peakQuery = useSalesPeakHours(workspace.baseParams, {
    enabled: selectedTab === "peak-hours",
  });
  const channelsQuery = useSalesChannels(workspace.baseParams, {
    enabled: selectedTab === "channels",
  });

  const overviewData = extractEntity(overviewQuery.data) || {};
  const trendsData = extractEntity(trendsQuery.data) || {};
  const peakData = extractEntity(peakQuery.data) || {};
  const channelsData = extractEntity(channelsQuery.data) || {};

  const activeQuery =
    selectedTab === "trends"
      ? trendsQuery
      : selectedTab === "peak-hours"
      ? peakQuery
      : selectedTab === "channels"
      ? channelsQuery
      : overviewQuery;

  const kpis = overviewData.kpis || trendsData.kpis || {};
  const period = overviewData.period || trendsData.period || peakData.period || channelsData.period;

  return (
    <AnalyticsPageShell
      sectionId="sales"
      title="Sales Analytics"
      subtitle="Period-over-period growth, intraday counter heatmaps, channels, registers & tender share"
      workspace={workspace}
      period={period}
      isFetching={activeQuery.isFetching || trendsQuery.isFetching}
      isError={activeQuery.isError}
      error={activeQuery.error}
      onRefetch={() => {
        activeQuery.refetch();
        if (selectedTab === "overview") trendsQuery.refetch();
      }}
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
      {(selectedTab === "overview" || selectedTab === "trends") && (
        <SalesComparisonKpis kpis={kpis} />
      )}

      {(selectedTab === "overview" || selectedTab === "trends") && (
        <SalesTrendsDualChart
          trends={trendsData.trends || overviewData.trends || []}
          granularity={granularity}
          onChangeGranularity={setGranularity}
          saleType={saleType}
          onChangeSaleType={setSaleType}
        />
      )}

      {(selectedTab === "overview" || selectedTab === "peak-hours") && (
        <PeakBillingHeatmapPanel
          hourly={selectedTab === "peak-hours" ? peakData.hourly : overviewData.hourly}
          weekdays={selectedTab === "peak-hours" ? peakData.weekdays : overviewData.weekdays}
          peakHour={selectedTab === "peak-hours" ? peakData.peak_hour : overviewData.peak_hour}
          peakWeekday={selectedTab === "peak-hours" ? peakData.peak_weekday : overviewData.peak_weekday}
        />
      )}

      {(selectedTab === "overview" || selectedTab === "channels") && (
        <ChannelDonutAndBranchesPanel
          channels={selectedTab === "channels" ? channelsData.channels : overviewData.channels}
          paymentMix={selectedTab === "channels" ? channelsData.payment_mix : overviewData.payment_mix}
          branches={selectedTab === "channels" ? channelsData.branches : overviewData.branches}
          registers={selectedTab === "channels" ? channelsData.registers : overviewData.registers}
        />
      )}
    </AnalyticsPageShell>
  );
}
