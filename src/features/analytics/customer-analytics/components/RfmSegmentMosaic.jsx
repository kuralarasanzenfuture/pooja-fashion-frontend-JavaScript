import { Crown } from "lucide-react";
import InteractiveDonutChart from "../../shared/components/charts/InteractiveDonutChart.jsx";
import { formatCurrency, formatPercent, formatQty } from "../../shared/utils/analyticsFormatters.js";
import { getRfmSegmentMeta } from "../utils/customerAnalyticsHelpers.js";

/**
 * RFM Segment Mosaic Cards paired with Retail/Wholesale Group Donut & Top Buyers leaderboard.
 */
export default function RfmSegmentMosaic({
  segments = [],
  groupMix = [],
  topCustomers = [],
}) {
  return (
    <div className="space-y-4">
      <div className="rounded-3xl border border-base-300/90 bg-base-100 p-5 shadow-2xs space-y-3.5">
        <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-base-content/65">
          <Crown className="w-4 h-4 text-primary" />
          <span>RFM Segmentation Cohorts (Recency, Frequency, Spend)</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {(Array.isArray(segments) ? segments : []).map((seg) => {
            const meta = getRfmSegmentMeta(seg.segment);
            return (
              <div
                key={seg.segment}
                className={`rounded-2xl border p-3.5 text-xs space-y-1.5 ${meta.accent}`}
              >
                <div className="flex items-center justify-between gap-1.5">
                  <span className={`px-2 py-0.5 rounded-lg border text-[10px] font-extrabold ${meta.pill}`}>
                    {meta.label}
                  </span>
                  <span className="font-bold text-base-content/70 tabular-nums">
                    {formatPercent(seg.spend_share_pct)}
                  </span>
                </div>
                <div className="text-lg font-black text-base-content tabular-nums pt-0.5">
                  {formatQty(seg.customer_count)} buyers
                </div>
                <div className="text-[11px] font-bold text-base-content/75 tabular-nums">
                  Spend {formatCurrency(seg.lifetime_spend, false)}
                </div>
                <div className="text-[10.5px] text-base-content/55 tabular-nums">
                  {formatQty(seg.lifetime_orders)} orders • Due {formatCurrency(seg.balance_due, false)}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <InteractiveDonutChart
          title="Customer Group Revenue Mix"
          subtitle="Retail vs VIP vs Wholesale buyer segments"
          segments={groupMix}
          labelKey="group_name"
          valueKey="gross_sales"
          countKey="active_buyer_count"
          centerLabel="Group Sales"
        />

        <div className="rounded-3xl border border-base-300/90 bg-base-100 p-5 shadow-2xs space-y-3">
          <div className="text-sm font-bold text-base-content">Top Customers by Lifetime Value</div>
          {topCustomers.length === 0 ? (
            <p className="text-xs text-base-content/50 py-8 text-center">No customer spend records yet.</p>
          ) : (
            <div className="space-y-2 max-h-[290px] overflow-y-auto pr-1">
              {topCustomers.slice(0, 8).map((c) => {
                const meta = getRfmSegmentMeta(c.segment);
                return (
                  <div
                    key={c.customer_id}
                    className="rounded-2xl border border-base-300/80 bg-base-200/30 p-3 flex items-center justify-between gap-2 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="font-bold text-base-content truncate">{c.display_name}</span>
                        <span className={`px-1.5 py-0.5 rounded border text-[9.5px] font-bold ${meta.pill}`}>
                          {meta.label}
                        </span>
                      </div>
                      <div className="text-[11px] text-base-content/55 tabular-nums">
                        {formatQty(c.lifetime_orders)} orders • AOV{" "}
                        {formatCurrency(c.average_order_value, false)}
                      </div>
                    </div>
                    <div className="text-right shrink-0 tabular-nums">
                      <div className="font-black text-primary">{formatCurrency(c.lifetime_spend, false)}</div>
                      {c.balance_due > 0 && (
                        <div className="text-[10.5px] font-semibold text-rose-600">
                          Due {formatCurrency(c.balance_due, false)}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
