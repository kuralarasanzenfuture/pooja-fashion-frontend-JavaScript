import { Gauge } from "lucide-react";
import { formatCurrency, formatPercent, formatQty } from "../../shared/utils/analyticsFormatters.js";

/**
 * Product sell-through velocity, days-of-cover badges & annualized turnover table.
 */
export default function TurnoverVelocityLeaderboard({ summary = {}, items = [] }) {
  const safeItems = Array.isArray(items) ? items : [];

  return (
    <div className="rounded-3xl border border-base-300/90 bg-base-100 shadow-2xs overflow-hidden">
      <div className="px-5 py-3.5 border-b border-base-200 flex flex-wrap items-center justify-between gap-2 bg-base-200/35">
        <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-base-content/65">
          <Gauge className="w-4 h-4 text-primary" />
          <span>Turnover &amp; Sell-Through Velocity ({safeItems.length})</span>
        </div>
        {summary?.portfolio_turnover_ratio !== undefined && (
          <span className="text-xs font-bold text-primary tabular-nums">
            Portfolio Turnover: {summary.portfolio_turnover_ratio}x
          </span>
        )}
      </div>

      {safeItems.length === 0 ? (
        <div className="p-10 text-center text-xs text-base-content/55">
          No product turnover metrics in this window.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-base-200/45 border-b border-base-300 text-[11px] font-bold uppercase tracking-wider text-base-content/55">
              <tr>
                <th className="px-4 py-3 text-left">Product</th>
                <th className="px-4 py-3 text-right">Sold Qty</th>
                <th className="px-4 py-3 text-right">On Hand</th>
                <th className="px-4 py-3 text-right">Daily Velocity</th>
                <th className="px-4 py-3 text-left">Sell-Through %</th>
                <th className="px-4 py-3 text-right">Turnover</th>
                <th className="px-4 py-3 text-right">Cover Days</th>
                <th className="px-4 py-3 text-right">Revenue</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-base-200/70">
              {safeItems.map((it) => (
                <tr key={it.product_id} className="hover:bg-base-200/30 transition-colors">
                  <td className="px-4 py-3">
                    <div className="font-bold text-base-content text-xs">{it.product_name}</div>
                    <div className="font-mono text-[10.5px] text-base-content/55">
                      {it.product_code} {it.category_name ? `• ${it.category_name}` : ""}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-right text-xs tabular-nums">{formatQty(it.units_sold)}</td>
                  <td className="px-4 py-3 text-right text-xs tabular-nums">{formatQty(it.on_hand_qty)}</td>
                  <td className="px-4 py-3 text-right text-xs font-bold text-primary tabular-nums">
                    {formatQty(it.daily_velocity)}/d
                  </td>
                  <td className="px-4 py-3 min-w-[140px]">
                    <div className="flex items-center gap-2 text-xs tabular-nums">
                      <div className="flex-1 h-2 rounded-full bg-base-200 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-emerald-500"
                          style={{ width: `${Math.min(100, Math.max(2, it.sell_through_pct))}%` }}
                        />
                      </div>
                      <span className="font-bold w-11 text-right">{formatPercent(it.sell_through_pct)}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-right text-xs font-black tabular-nums">
                    {it.annualized_turnover_ratio}x
                  </td>
                  <td className="px-4 py-3 text-right text-xs tabular-nums">
                    {it.days_of_cover !== null ? (
                      <span
                        className={`px-2 py-0.5 rounded-lg font-bold ${
                          it.days_of_cover <= 10
                            ? "bg-rose-500/12 text-rose-600"
                            : "bg-base-200 text-base-content/75"
                        }`}
                      >
                        {it.days_of_cover}d
                      </span>
                    ) : (
                      "—"
                    )}
                  </td>
                  <td className="px-4 py-3 text-right text-xs font-extrabold tabular-nums">
                    {formatCurrency(it.sales_revenue, false)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
