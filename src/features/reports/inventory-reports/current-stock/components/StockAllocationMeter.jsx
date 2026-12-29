import { Layers } from "lucide-react";
import { formatPercent, formatQty } from "../../../shared/utils/reportFormatters.js";

/**
 * Available vs Reserved stock allocation meter across store warehouses.
 */
export default function StockAllocationMeter({ summary = {} }) {
  const onHand = Math.max(0, Number(summary?.total_on_hand || 0));
  const avail = Math.max(0, Number(summary?.total_available || 0));
  const reserved = Math.max(0, Number(summary?.total_reserved || 0));
  if (onHand === 0 && !summary?.total_records) return null;

  const availPct = onHand > 0 ? Math.min(100, (avail / onHand) * 100) : 0;

  return (
    <div className="rounded-3xl border border-base-300/90 bg-base-100 p-5 shadow-2xs space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-base-content/65">
          <Layers className="w-4 h-4 text-primary" />
          <span>Sellable vs Reserved Stock Ratio</span>
        </div>
        <span className="text-xs font-bold text-emerald-600 tabular-nums">
          {formatPercent(availPct)} Ready to Sell
        </span>
      </div>

      <div className="h-3 rounded-full bg-amber-500/20 overflow-hidden flex">
        <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${availPct}%` }} />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-base-content/65 tabular-nums">
        <span>
          Available to Sell: <strong className="text-emerald-600">{formatQty(avail)} units</strong>
        </span>
        <span>
          Reserved / Hold: <strong className="text-amber-600">{formatQty(reserved)} units</strong>
        </span>
      </div>
    </div>
  );
}
