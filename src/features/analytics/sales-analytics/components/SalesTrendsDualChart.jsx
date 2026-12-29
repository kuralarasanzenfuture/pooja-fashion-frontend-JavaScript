import DualTrendAreaChart from "../../shared/components/charts/DualTrendAreaChart.jsx";

const GRANULARITIES = [
  { id: "day", label: "Daily" },
  { id: "week", label: "Weekly" },
  { id: "month", label: "Monthly" },
];

const SALE_TYPES = [
  { id: "all", label: "All Bills" },
  { id: "pos", label: "POS" },
  { id: "invoice", label: "Tax Inv" },
];

/**
 * Dual-series Sales Velocity Area Chart with granularity & bill channel controls.
 */
export default function SalesTrendsDualChart({
  trends = [],
  granularity = "day",
  onChangeGranularity,
  saleType = "all",
  onChangeSaleType,
}) {
  return (
    <DualTrendAreaChart
      title="Revenue Trajectory (Net vs Gross)"
      subtitle="Compare net sales after returns against gross billing across periods"
      data={trends}
      labelKey="period_start"
      primaryKey="net_sales"
      primaryLabel="Net Sales"
      secondaryKey="gross_sales"
      secondaryLabel="Gross Sales"
      secondaryColor="#10b981"
      headerRight={
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center gap-0.5 rounded-xl bg-base-200/75 border border-base-300/70 p-0.5">
            {SALE_TYPES.map((st) => (
              <button
                key={st.id}
                type="button"
                onClick={() => onChangeSaleType?.(st.id)}
                className={`px-2 py-1 rounded-[9px] text-[10.5px] font-bold transition-all cursor-pointer ${
                  saleType === st.id
                    ? "bg-base-100 text-primary shadow-xs"
                    : "text-base-content/55 hover:text-base-content"
                }`}
              >
                {st.label}
              </button>
            ))}
          </div>
          <div className="inline-flex items-center gap-0.5 rounded-xl bg-base-200/75 border border-base-300/70 p-0.5">
            {GRANULARITIES.map((g) => (
              <button
                key={g.id}
                type="button"
                onClick={() => onChangeGranularity?.(g.id)}
                className={`px-2 py-1 rounded-[9px] text-[10.5px] font-bold transition-all cursor-pointer ${
                  granularity === g.id
                    ? "bg-primary text-primary-content shadow-xs"
                    : "text-base-content/60 hover:text-base-content"
                }`}
              >
                {g.label}
              </button>
            ))}
          </div>
        </div>
      }
    />
  );
}
