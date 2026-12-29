import { RotateCcw } from "lucide-react";
import GroupedComparisonBarChart from "../../shared/components/charts/GroupedComparisonBarChart.jsx";
import { formatCurrency, formatPercent, formatQty } from "../../shared/utils/analyticsFormatters.js";
import { formatDiscountTierLabel } from "../utils/productAnalyticsHelpers.js";

/**
 * Side-by-side grouped chart showing discount impact on profitability + return hotspot reasons.
 */
export default function DiscountVsReturnImpactPanel({
  discountImpact = [],
  returnReasons = [],
  returnHotspots = [],
}) {
  const mappedDiscounts = (Array.isArray(discountImpact) ? discountImpact : []).map((d) => ({
    ...d,
    tierLabel: formatDiscountTierLabel(d.discount_tier),
  }));

  return (
    <div className="space-y-4">
      <GroupedComparisonBarChart
        title="Discount Tier Margin Impact"
        subtitle="Comparing Net Revenue vs Gross Profit across promotional discount tiers"
        data={mappedDiscounts}
        labelKey="tierLabel"
        seriesA={{ key: "net_revenue", label: "Net Revenue", color: "var(--color-primary, #4f46e5)" }}
        seriesB={{ key: "gross_profit", label: "Gross Profit", color: "#10b981" }}
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-3xl border border-base-300/90 bg-base-100 p-5 shadow-2xs space-y-3">
          <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-base-content/65">
            <RotateCcw className="w-4 h-4 text-rose-500" />
            <span>Return Reasons &amp; Disposition</span>
          </div>
          {returnReasons.length === 0 ? (
            <p className="text-xs text-base-content/50 py-6 text-center">No customer return reasons logged.</p>
          ) : (
            <div className="space-y-2">
              {returnReasons.map((r, i) => (
                <div
                  key={i}
                  className="rounded-2xl border border-base-300 bg-base-200/30 p-3 flex items-center justify-between gap-2 text-xs"
                >
                  <div className="min-w-0">
                    <div className="font-bold text-base-content capitalize truncate">
                      {String(r.return_reason || "Unspecified").replace(/_/g, " ")}
                    </div>
                    <div className="text-[11px] text-base-content/55 capitalize">
                      Disposition: {String(r.stock_disposition || "restocked").replace(/_/g, " ")} •{" "}
                      {formatQty(r.returned_qty)} units
                    </div>
                  </div>
                  <div className="font-black text-rose-600 tabular-nums shrink-0">
                    {formatCurrency(r.returned_amount, false)}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-3xl border border-base-300/90 bg-base-100 p-5 shadow-2xs space-y-3">
          <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-base-content/65">
            <RotateCcw className="w-4 h-4 text-amber-600" />
            <span>Highest-Return Alert SKUs</span>
          </div>
          {returnHotspots.length === 0 ? (
            <p className="text-xs text-base-content/50 py-6 text-center">No return hotspots in window.</p>
          ) : (
            <div className="space-y-2">
              {returnHotspots.map((h) => (
                <div
                  key={h.product_id}
                  className="rounded-2xl border border-base-300 bg-base-200/30 p-3 flex items-center justify-between gap-2 text-xs"
                >
                  <div className="min-w-0">
                    <div className="font-bold text-base-content truncate">{h.product_name}</div>
                    <div className="text-[11px] text-base-content/55 font-mono">
                      {h.product_code} • {formatQty(h.returned_qty)}/{formatQty(h.units_sold)} returned
                    </div>
                  </div>
                  <div className="text-right tabular-nums shrink-0">
                    <div className="font-black text-rose-600">{formatPercent(h.return_rate_pct)}</div>
                    <div className="text-[11px] text-base-content/60">
                      {formatCurrency(h.returned_amount, false)}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
