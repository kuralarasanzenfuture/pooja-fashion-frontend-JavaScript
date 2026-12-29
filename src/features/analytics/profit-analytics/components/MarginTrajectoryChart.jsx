import DualTrendAreaChart from "../../shared/components/charts/DualTrendAreaChart.jsx";

const GRANULARITIES = [
  { id: "day", label: "Daily" },
  { id: "month", label: "Monthly" },
];

export default function MarginTrajectoryChart({
  profitTrend = [],
  granularity = "month",
  onChangeGranularity,
}) {
  return (
    <DualTrendAreaChart
      title="Gross Profit vs Net Revenue Trajectory"
      subtitle="Tracks earned profit margin alongside net taxable revenue"
      data={profitTrend}
      labelKey="period_start"
      primaryKey="gross_profit"
      primaryLabel="Gross Profit"
      secondaryKey="net_revenue"
      secondaryLabel="Net Revenue"
      secondaryColor="#10b981"
      headerRight={
        <div className="inline-flex items-center gap-0.5 rounded-xl bg-base-200/75 border border-base-300/70 p-0.5">
          {GRANULARITIES.map((g) => (
            <button
              key={g.id}
              type="button"
              onClick={() => onChangeGranularity?.(g.id)}
              className={`px-2.5 py-1 rounded-[9px] text-[10.5px] font-bold transition-all cursor-pointer ${
                granularity === g.id
                  ? "bg-primary text-primary-content shadow-xs"
                  : "text-base-content/60 hover:text-base-content"
              }`}
            >
              {g.label}
            </button>
          ))}
        </div>
      }
    />
  );
}
