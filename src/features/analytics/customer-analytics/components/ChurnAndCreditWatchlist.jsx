import { AlertTriangle } from "lucide-react";
import { formatCurrency, formatPercent, formatShortAnalyticsDate } from "../../shared/utils/analyticsFormatters.js";
import { getRfmSegmentMeta } from "../utils/customerAnalyticsHelpers.js";

const DORMANT_PRESETS = [30, 60, 90, 180];

/**
 * Churn-risk dormancy & over-credit-limit watchlist with adjustable inactivity threshold.
 */
export default function ChurnAndCreditWatchlist({
  watchlist = [],
  inactiveDays = 60,
  onChangeInactiveDays,
}) {
  const safeList = Array.isArray(watchlist) ? watchlist : [];

  return (
    <div className="rounded-3xl border border-base-300/90 bg-base-100 shadow-2xs overflow-hidden">
      <div className="px-5 py-3.5 border-b border-base-200 flex flex-wrap items-center justify-between gap-2 bg-base-200/35">
        <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-rose-600">
          <AlertTriangle className="w-4 h-4" />
          <span>Dormancy &amp; Credit Risk Watchlist ({safeList.length})</span>
        </div>

        <div className="flex items-center gap-1.5 text-[11px] font-bold">
          <span className="text-base-content/55">Inactive &ge;</span>
          {DORMANT_PRESETS.map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => onChangeInactiveDays?.(d)}
              className={`px-2 py-0.5 rounded-lg border cursor-pointer tabular-nums ${
                Number(inactiveDays) === d
                  ? "bg-primary text-primary-content border-primary"
                  : "bg-base-100 border-base-300 text-base-content/65"
              }`}
            >
              {d}d
            </button>
          ))}
        </div>
      </div>

      {safeList.length === 0 ? (
        <div className="p-10 text-center text-xs text-base-content/55">
          No dormant or over-credit-limit accounts flagged at {inactiveDays}d threshold.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-base-200/45 border-b border-base-300 text-[11px] font-bold uppercase tracking-wider text-base-content/55">
              <tr>
                <th className="px-4 py-3 text-left">Customer</th>
                <th className="px-4 py-3 text-left">RFM Segment</th>
                <th className="px-4 py-3 text-right">Last Order</th>
                <th className="px-4 py-3 text-right">Inactive Days</th>
                <th className="px-4 py-3 text-right">Lifetime Spend</th>
                <th className="px-4 py-3 text-right">Balance Due</th>
                <th className="px-4 py-3 text-right">Credit Used</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-base-200/70">
              {safeList.map((c) => {
                const meta = getRfmSegmentMeta(c.segment);
                return (
                  <tr key={c.customer_id} className="hover:bg-base-200/30 transition-colors">
                    <td className="px-4 py-3">
                      <div className="font-bold text-base-content text-xs">{c.display_name}</div>
                      <div className="font-mono text-[10.5px] text-base-content/55">
                        {c.customer_code} {c.phone ? `• ${c.phone}` : ""}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`px-2 py-0.5 rounded-lg border text-[10.5px] font-bold ${meta.pill}`}>
                        {meta.label}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right text-xs tabular-nums">
                      {formatShortAnalyticsDate(c.last_purchase_date)}
                    </td>
                    <td className="px-4 py-3 text-right text-xs font-bold tabular-nums">
                      {c.days_since_last_order !== null ? `${c.days_since_last_order}d` : "—"}
                    </td>
                    <td className="px-4 py-3 text-right text-xs font-extrabold tabular-nums">
                      {formatCurrency(c.lifetime_spend, false)}
                    </td>
                    <td className="px-4 py-3 text-right text-xs font-bold text-rose-600 tabular-nums">
                      {formatCurrency(c.balance_due, false)}
                    </td>
                    <td className="px-4 py-3 text-right text-xs tabular-nums">
                      <span
                        className={`px-2 py-0.5 rounded font-bold ${
                          c.over_credit_limit
                            ? "bg-rose-500/15 text-rose-600"
                            : "bg-base-200 text-base-content/70"
                        }`}
                      >
                        {formatPercent(c.credit_utilization_pct)}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
