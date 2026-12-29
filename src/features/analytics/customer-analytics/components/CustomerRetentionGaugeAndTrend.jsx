import RadialGaugeMeter from "../../shared/components/charts/RadialGaugeMeter.jsx";
import GroupedComparisonBarChart from "../../shared/components/charts/GroupedComparisonBarChart.jsx";
import { formatQty } from "../../shared/utils/analyticsFormatters.js";

/**
 * Combines repeat loyalty radial gauge, at-risk summary gauge & monthly acquisition bar chart.
 */
export default function CustomerRetentionGaugeAndTrend({
  kpis = {},
  retentionSummary = {},
  monthlyAcquisition = [],
}) {
  const repeatRate = retentionSummary?.repeat_purchase_rate_pct ?? kpis?.repeat_purchase_rate_pct ?? 0;
  const regShare = kpis?.registered_share_pct ?? 0;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <RadialGaugeMeter
          value={repeatRate}
          label="Repeat Buyer Retention"
          subtitle={`${formatQty(
            retentionSummary?.repeat_customers ?? kpis?.repeat_customers ?? 0
          )} returning customers vs ${formatQty(
            retentionSummary?.one_time_customers ?? kpis?.one_time_customers ?? 0
          )} single-bill buyers`}
          color="#10b981"
        />
        <RadialGaugeMeter
          value={regShare}
          label="Identified Registered Revenue"
          subtitle="Share of counter turnover linked to customer CRM accounts vs anonymous walk-ins"
          color="var(--color-primary, #4f46e5)"
        />
      </div>

      <GroupedComparisonBarChart
        title="Monthly Acquisition & Active Buyers"
        subtitle="New customer signups compared with returning/active buyers per month"
        data={monthlyAcquisition}
        labelKey="month_key"
        formatLabelAsDate
        isCount
        seriesA={{ key: "new_customers", label: "New Signups", color: "var(--color-primary, #4f46e5)" }}
        seriesB={{ key: "active_buyers", label: "Active Buyers", color: "#10b981" }}
      />
    </div>
  );
}
