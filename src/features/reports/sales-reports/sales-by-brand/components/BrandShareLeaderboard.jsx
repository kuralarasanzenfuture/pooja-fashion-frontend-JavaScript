import { Tag } from "lucide-react";
import { formatCurrency, formatPercent, formatQty } from "../../../shared/utils/reportFormatters.js";

/**
 * Brand ranking strip displaying top brand share meters and gross profit contribution.
 */
export default function BrandShareLeaderboard({ rows = [] }) {
  const top = (Array.isArray(rows) ? rows : []).slice(0, 4);
  if (top.length === 0) return null;

  return (
    <div className="rounded-3xl border border-base-300/90 bg-base-100 p-5 shadow-2xs space-y-3.5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-base-content/65">
          <Tag className="w-4 h-4 text-primary" />
          <span>Brand Portfolio Leaders</span>
        </div>
        <span className="text-[11px] font-medium text-base-content/50">Top {top.length} brands</span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
        {top.map((b, idx) => (
          <div
            key={b.brand_code || idx}
            className="rounded-2xl border border-base-300 bg-base-200/30 p-4 space-y-2"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-extrabold text-base-content truncate">{b.brand_name}</span>
              <span className="px-2 py-0.5 rounded-lg bg-primary/10 text-primary text-[10px] font-bold tabular-nums">
                {formatPercent(b.share_percentage)}
              </span>
            </div>
            <div className="text-base font-black text-base-content tabular-nums">
              {formatCurrency(b.total_sales, false)}
            </div>
            <div className="h-1.5 rounded-full bg-base-300/70 overflow-hidden">
              <div
                className="h-full rounded-full bg-primary"
                style={{ width: `${Math.min(100, Math.max(4, Number(b.share_percentage || 0)))}%` }}
              />
            </div>
            <div className="flex items-center justify-between text-[11px] text-base-content/60 tabular-nums">
              <span>{formatQty(b.quantity_sold)} units</span>
              <span className="text-emerald-600 font-bold">
                +{formatCurrency(b.gross_profit, false)} profit
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
