import { useMemo, useState } from "react";
import { useParams } from "react-router-dom";
import AnalyticsPageShell from "../../shared/components/AnalyticsPageShell.jsx";
import { useAnalyticsWorkspace } from "../../shared/hooks/useAnalyticsWorkspace.js";
import { extractEntity } from "../../shared/utils/analyticsFormatters.js";
import {
  useCustomerAnalyticsOverview,
  useCustomerRetentionRisk,
  useCustomerSegments,
} from "../hooks/useCustomerAnalytics.js";
import CustomerKpiGrid from "../components/CustomerKpiGrid.jsx";
import RfmSegmentMosaic from "../components/RfmSegmentMosaic.jsx";
import CustomerRetentionGaugeAndTrend from "../components/CustomerRetentionGaugeAndTrend.jsx";
import ChurnAndCreditWatchlist from "../components/ChurnAndCreditWatchlist.jsx";

const SUB_TABS = [
  { id: "overview", label: "Full Customer Intelligence" },
  { id: "segments", label: "RFM & Segments" },
  { id: "retention-risk", label: "Retention & Risk" },
];

export default function CustomerAnalyticsPage() {
  const { tab } = useParams();
  const [selectedTab, setSelectedTab] = useState(tab || "overview");
  const [inactiveDays, setInactiveDays] = useState(60);

  const workspace = useAnalyticsWorkspace({ defaultDays: 30, supportsBranch: true });

  const retentionParams = useMemo(
    () => ({ ...workspace.baseParams, inactive_days: inactiveDays }),
    [workspace.baseParams, inactiveDays]
  );

  const overviewQuery = useCustomerAnalyticsOverview(workspace.baseParams, {
    enabled: selectedTab === "overview",
  });
  const segmentsQuery = useCustomerSegments(workspace.baseParams, {
    enabled: selectedTab === "segments",
  });
  const retentionQuery = useCustomerRetentionRisk(retentionParams, {
    enabled: selectedTab === "overview" || selectedTab === "retention-risk",
  });

  const overviewData = extractEntity(overviewQuery.data) || {};
  const segmentsData = extractEntity(segmentsQuery.data) || {};
  const retentionData = extractEntity(retentionQuery.data) || {};

  const activeQuery =
    selectedTab === "segments"
      ? segmentsQuery
      : selectedTab === "retention-risk"
      ? retentionQuery
      : overviewQuery;

  return (
    <AnalyticsPageShell
      sectionId="customers"
      title="Customer Analytics"
      subtitle="RFM segmentation, repeat buyer retention rate, acquisition cohort curve & credit risk"
      workspace={workspace}
      period={overviewData.period || segmentsData.period || retentionData.period}
      supportsSearch
      searchPlaceholder="Filter customer name, code or phone..."
      isFetching={activeQuery.isFetching || retentionQuery.isFetching}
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
      {selectedTab === "overview" && <CustomerKpiGrid kpis={overviewData.kpis} />}

      {(selectedTab === "overview" || selectedTab === "segments") && (
        <RfmSegmentMosaic
          segments={selectedTab === "segments" ? segmentsData.segments : overviewData.segments}
          groupMix={selectedTab === "segments" ? segmentsData.group_mix : overviewData.group_mix}
          topCustomers={
            selectedTab === "segments" ? segmentsData.customers : overviewData.top_customers
          }
        />
      )}

      {(selectedTab === "overview" || selectedTab === "retention-risk") && (
        <CustomerRetentionGaugeAndTrend
          kpis={overviewData.kpis}
          retentionSummary={retentionData.retention_summary}
          monthlyAcquisition={retentionData.monthly_acquisition || overviewData.monthly_acquisition || []}
        />
      )}

      {(selectedTab === "overview" || selectedTab === "retention-risk") && (
        <ChurnAndCreditWatchlist
          watchlist={retentionData.watchlist || []}
          inactiveDays={inactiveDays}
          onChangeInactiveDays={setInactiveDays}
        />
      )}
    </AnalyticsPageShell>
  );
}
