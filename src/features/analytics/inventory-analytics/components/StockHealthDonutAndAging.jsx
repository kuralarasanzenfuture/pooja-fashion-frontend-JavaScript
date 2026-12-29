import { Clock, Warehouse } from "lucide-react";
import InteractiveDonutChart from "../../shared/components/charts/InteractiveDonutChart.jsx";
import { formatCurrency, formatPercent, formatQty } from "../../shared/utils/analyticsFormatters.js";
import { formatAgingBucketLabel, formatHealthBucketLabel } from "../utils/inventoryAnalyticsHelpers.js";

const AGING_COLORS = ["bg-emerald-500", "bg-sky-500", "bg-amber-500", "bg-rose-500"];

/**
 * Stock health donut ring, aging bracket waterfall bars, location utilization & category mix.
 */
export default function StockHealthDonutAndAging({
  stockHealth = [],
  stockAging = [],
  locations = [],
  categoryStockValue = [],
}) {
  const healthFormatted = (Array.isArray(stockHealth) ? stockHealth : []).map((h) => ({
    ...h,
    bucketLabel: formatHealthBucketLabel(h.health_bucket),
  }));

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <InteractiveDonutChart
          title="Stock Health Classification"
          subtitle="Variant distribution from out-of-stock to overstocked"
          segments={healthFormatted}
          labelKey="bucketLabel"
          valueKey="variant_count"
          countKey="quantity"
          valueFormat="qty"
          centerLabel="Variants"
        />

        {/* Aging Cohort Bars */}
        <div className="rounded-3xl border border-base-300/90 bg-base-100 p-5 shadow-2xs space-y-4">
          <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-base-content/65">
            <Clock className="w-4 h-4 text-primary" />
            <span>Inventory Cost Aging Cohorts</span>
          </div>
          <div className="space-y-3">
            {(Array.isArray(stockAging) ? stockAging : []).map((ag, idx) => (
              <div key={ag.aging_bucket} className="space-y-1 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-base-content">{formatAgingBucketLabel(ag.aging_bucket)}</span>
                  <span className="tabular-nums font-extrabold text-base-content">
                    {formatCurrency(ag.cost_value, false)} ({formatPercent(ag.share_percentage)})
                  </span>
                </div>
                <div className="h-2.5 rounded-full bg-base-200 overflow-hidden">
                  <div
                    className={`h-full rounded-full ${AGING_COLORS[idx % AGING_COLORS.length]}`}
                    style={{ width: `${Math.min(100, Math.max(3, ag.share_percentage))}%` }}
                  />
                </div>
                <div className="text-[10.5px] text-base-content/55 tabular-nums">
                  {formatQty(ag.balance_rows)} SKU bins • {formatQty(ag.quantity_on_hand)} units on hand
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {locations.length > 0 && (
          <div className="rounded-3xl border border-base-300/90 bg-base-100 p-5 shadow-2xs space-y-3">
            <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-base-content/65">
              <Warehouse className="w-4 h-4 text-primary" />
              <span>Warehouse &amp; Store Location Utilization</span>
            </div>
            <div className="space-y-2.5">
              {locations.map((loc) => (
                <div
                  key={loc.stock_location_id}
                  className="rounded-2xl border border-base-300 bg-base-200/30 p-3.5 text-xs space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-base-content truncate">
                      {loc.location_name}{" "}
                      <span className="text-base-content/55 font-normal">({loc.branch_name})</span>
                    </span>
                    <span className="font-black text-primary tabular-nums">
                      {formatCurrency(loc.cost_value, false)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-base-content/60 tabular-nums">
                    <span>
                      Avail {formatQty(loc.available_quantity)} / {formatQty(loc.quantity_on_hand)} on hand
                    </span>
                    <span>Reserved {formatQty(loc.quantity_reserved)}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {categoryStockValue.length > 0 && (
          <InteractiveDonutChart
            title="Stock Capital by Category"
            subtitle="Cost value held across garment categories"
            segments={categoryStockValue}
            labelKey="category_name"
            valueKey="cost_value"
            countKey="available_quantity"
            centerLabel="Stock Cost"
          />
        )}
      </div>
    </div>
  );
}
