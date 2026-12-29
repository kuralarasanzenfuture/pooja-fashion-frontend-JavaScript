import { AlertCircle } from "lucide-react";
import { formatCurrency, formatQty } from "../../../shared/utils/reportFormatters.js";

/**
 * Highlights top stagnant SKUs locking up working capital.
 */
export default function DeadCapitalExposurePanel({ rows = [] }) {
  const top = (Array.isArray(rows) ? rows : []).slice(0, 4);
  if (top.length === 0) return null;

  return (
    <div className="rounded-3xl border border-amber-500/20 bg-base-100 p-5 shadow-2xs space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-amber-700">
          <AlertCircle className="w-4 h-4" />
          <span>Highest Locked-Capital Items</span>
        </div>
        <span className="text-[11px] font-medium text-base-content/50">Markdown candidates</span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
        {top.map((item, idx) => (
          <div
            key={`${item.product_code}-${idx}`}
            className="rounded-2xl border border-base-300 bg-base-200/30 p-3.5 text-xs space-y-1"
          >
            <div className="flex items-center justify-between gap-1.5">
              <span className="font-mono text-[10px] font-bold text-primary">{item.product_code}</span>
              <span className="text-[11px] font-bold text-base-content/60 tabular-nums">
                {formatQty(item.available_quantity)} idle
              </span>
            </div>
            <p className="font-bold text-base-content truncate">{item.product_name}</p>
            <div className="text-base font-black text-rose-600 tabular-nums pt-0.5">
              {formatCurrency(item.tied_up_capital, false)}
            </div>
            <div className="text-[11px] text-base-content/55 truncate">
              {item.variant_name || item.category_name || "No recent bills"}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
