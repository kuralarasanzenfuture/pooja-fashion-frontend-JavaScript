import { Zap } from "lucide-react";
import { formatCurrency, formatQty } from "../../../shared/utils/reportFormatters.js";

/**
 * Velocity spotlight cards highlighting daily run rate and remaining days of cover.
 */
export default function FastMoverVelocityCards({ rows = [] }) {
  const top = (Array.isArray(rows) ? rows : []).slice(0, 4);
  if (top.length === 0) return null;

  return (
    <div className="rounded-3xl border border-base-300/90 bg-base-100 p-5 shadow-2xs space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-base-content/65">
          <Zap className="w-4 h-4 text-emerald-600" />
          <span>High-Velocity Stock Cover Watch</span>
        </div>
        <span className="text-[11px] font-medium text-base-content/50">Daily sell-through rate</span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
        {top.map((item, idx) => {
          const cover = Number(item.estimated_days_of_stock || 0);
          const lowCover = cover > 0 && cover <= 7;
          return (
            <div
              key={item.product_code || idx}
              className="rounded-2xl border border-base-300 bg-base-200/30 p-3.5 text-xs space-y-1"
            >
              <div className="flex items-center justify-between gap-1.5">
                <span className="font-mono text-[10px] font-bold text-primary">{item.product_code}</span>
                <span
                  className={`px-1.5 py-0.5 rounded text-[10px] font-bold tabular-nums ${
                    lowCover
                      ? "bg-rose-500/15 text-rose-600"
                      : "bg-emerald-500/15 text-emerald-700"
                  }`}
                >
                  {formatQty(cover)}d cover
                </span>
              </div>
              <p className="font-bold text-base-content truncate">{item.product_name}</p>
              <div className="text-base font-black text-base-content tabular-nums">
                {formatCurrency(item.total_revenue, false)}
              </div>
              <div className="text-[11px] text-base-content/60 tabular-nums">
                <strong>{formatQty(item.velocity_per_day)}</strong> / day • Avail {formatQty(item.current_available)}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
