import { Package } from "lucide-react";
import { formatCurrency, formatPercent, formatQty } from "../../../shared/utils/reportFormatters.js";

/**
 * Highlights top procured product styles with weighted unit cost and share meters.
 */
export default function PurchasedStyleCostCards({ rows = [] }) {
  const top = (Array.isArray(rows) ? rows : []).slice(0, 4);
  if (top.length === 0) return null;

  return (
    <div className="rounded-3xl border border-base-300/90 bg-base-100 p-5 shadow-2xs space-y-3.5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-base-content/65">
          <Package className="w-4 h-4 text-primary" />
          <span>Highest Procurement Styles</span>
        </div>
        <span className="text-[11px] font-medium text-base-content/50">Top {top.length} styles</span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
        {top.map((item, idx) => (
          <div
            key={item.product_code || idx}
            className="rounded-2xl border border-base-300 bg-base-200/30 p-3.5 space-y-1.5 text-xs"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-[10px] font-bold text-primary">
                {item.product_code || `#${idx + 1}`}
              </span>
              <span className="px-1.5 py-0.5 rounded bg-primary/10 text-primary text-[10px] font-bold tabular-nums">
                {formatPercent(item.share_percentage)}
              </span>
            </div>
            <p className="font-bold text-base-content truncate">{item.product_name}</p>
            <div className="text-base font-black text-base-content tabular-nums">
              {formatCurrency(item.total_amount, false)}
            </div>
            <div className="flex items-center justify-between text-[11px] text-base-content/60 tabular-nums pt-0.5">
              <span>{formatQty(item.quantity_purchased)} units</span>
              <span>Avg {formatCurrency(item.average_unit_cost, false)}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
