import GroupedComparisonBarChart from "../../shared/components/charts/GroupedComparisonBarChart.jsx";

export default function SpendVsPaymentsGroupedChart({ monthlySpendTrend = [] }) {
  return (
    <GroupedComparisonBarChart
      title="Monthly Procurement Spend vs Payouts Disbursed"
      subtitle="Comparing gross purchases against payments settled to suppliers"
      data={monthlySpendTrend}
      labelKey="month_key"
      formatLabelAsDate
      seriesA={{ key: "gross_purchases", label: "Gross Purchases", color: "var(--color-primary, #4f46e5)" }}
      seriesB={{ key: "payments_disbursed", label: "Payments Paid", color: "#10b981" }}
    />
  );
}
