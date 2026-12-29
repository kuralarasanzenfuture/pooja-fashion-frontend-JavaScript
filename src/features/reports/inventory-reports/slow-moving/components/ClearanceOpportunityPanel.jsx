import { Percent } from "lucide-react";
import { formatCurrency, formatQty } from "../../../shared/utils/reportFormatters.js";

/**
 * Highlights high-stock-value slow movers ready for bundle promotions or clearance discounts.
 */
export default function ClearanceOpportunityPanel({ rows = [] }) {
  const candidates = (Array.isArray(rows) ? rows : []).slice(0, 4);
  if (candidates.length === 0) return null;

  return (
    <div className="rounded-3xl border border-base-300/90 bg-base-100 p-5 shadow-2xs space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-base-content/65">
          <Percent className="w-4 h-4 text-amber-600" />
          <span>Promotional Markdown Priorities</span>
        </div>
        <span className="text-[11px] text-base-content/50 font-medium">High idle inventory</span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
        {candidates.map((item, idx) => (
          <div
            key={item.product_code || idx}
            className="rounded-2xl border border-base-300 bg-base-200/30 p-3.5 text-xs space-y-1"
          >
            <div className="flex items-center justify-between gap-1.5">
              <span className="font-mono text-[10px] font-bold text-primary">{item.product_code}</span>
              <span className="px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-700 text-[10px] font-bold tabular-nums">
                Sold {formatQty(item.quantity_sold)}
              </span>
            </div>
            <p className="font-bold text-base-content truncate">{item.product_name}</p>
            <div className="text-base font-black text-rose-600 tabular-nums">
              {formatCurrency(item.current_stock_value, false)}
            </div>
            <div className="text-[11px] text-base-content/55 tabular-nums">
              Avail {formatQty(item.current_available)} units
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
