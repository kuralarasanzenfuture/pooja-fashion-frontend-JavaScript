import { Sparkles } from "lucide-react";
import { formatCurrency, formatPercent, formatQty } from "../../../shared/utils/reportFormatters.js";

/**
 * Top 5 performing garment styles showing revenue share progress bars and gross margin pills.
 */
export default function ProductMarginSplitCard({ rows = [] }) {
  const top = (Array.isArray(rows) ? rows : []).slice(0, 5);
  if (top.length === 0) return null;

  const maxSales = Math.max(1, ...top.map((r) => Number(r.total_sales || 0)));

  return (
    <div className="rounded-3xl border border-base-300/90 bg-base-100 p-5 shadow-2xs space-y-3.5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-base-content/65">
          <Sparkles className="w-4 h-4 text-primary" />
          <span>Top Performing Styles &amp; Profit Margin</span>
        </div>
        <span className="text-[11px] font-medium text-base-content/50">Top {top.length} styles</span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-5 gap-3">
        {top.map((item, idx) => {
          const rev = Number(item.total_sales || 0);
          const profit = Number(item.gross_profit || 0);
          const marginPct = rev > 0 ? (profit / rev) * 100 : 0;
          const barPct = Math.max(6, (rev / maxSales) * 100);

          return (
            <div
              key={item.product_id || idx}
              className="rounded-2xl border border-base-300 bg-base-200/30 p-3.5 flex flex-col justify-between gap-2"
            >
              <div className="min-w-0">
                <div className="flex items-center justify-between gap-1 text-[10px] font-bold">
                  <span className="font-mono text-primary">#{idx + 1}</span>
                  <span className="px-1.5 py-0.5 rounded bg-emerald-500/12 text-emerald-700 tabular-nums">
                    {formatPercent(marginPct)} margin
                  </span>
                </div>
                <p className="text-xs font-bold text-base-content truncate mt-1">{item.product_name}</p>
                <p className="text-[11px] text-base-content/55 truncate">
                  {formatQty(item.net_quantity)} qty sold
                </p>
              </div>
              <div>
                <div className="text-sm font-black text-base-content tabular-nums">
                  {formatCurrency(rev, false)}
                </div>
                <div className="h-1.5 w-full rounded-full bg-base-300/70 overflow-hidden mt-1.5">
                  <div
                    className="h-full rounded-full bg-primary"
                    style={{ width: `${Math.min(100, barPct)}%` }}
                  />
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
