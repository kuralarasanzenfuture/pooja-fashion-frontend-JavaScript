import { AlertTriangle } from "lucide-react";
import { formatQty } from "../../../shared/utils/reportFormatters.js";

/**
 * Reorder urgency banner spotlighting zero-stock SKUs vs low-buffer warnings.
 */
export default function ReorderUrgencyPanel({ rows = [] }) {
  const urgent = (Array.isArray(rows) ? rows : []).slice(0, 4);
  if (urgent.length === 0) return null;

  return (
    <div className="rounded-3xl border border-rose-500/20 bg-base-100 p-5 shadow-2xs space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-rose-600">
          <AlertTriangle className="w-4 h-4" />
          <span>Priority Restock Queue</span>
        </div>
        <span className="text-[11px] font-medium text-base-content/50">Highest shortfall SKUs</span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
        {urgent.map((sku, idx) => (
          <div
            key={`${sku.product_code}-${sku.variant_name}-${idx}`}
            className="rounded-2xl border border-base-300 bg-rose-500/4 p-3.5 text-xs space-y-1"
          >
            <div className="flex items-center justify-between gap-1.5">
              <span className="font-mono text-[10px] font-bold text-primary">{sku.product_code}</span>
              <span className="px-1.5 py-0.5 rounded bg-rose-500/15 text-rose-600 text-[10px] font-extrabold">
                Need +{formatQty(sku.shortfall)}
              </span>
            </div>
            <p className="font-bold text-base-content truncate">{sku.product_name}</p>
            <div className="text-[11px] text-base-content/60 truncate">
              {sku.variant_name || sku.category_name || "Default"} • Avail{" "}
              <strong className="text-rose-600">{formatQty(sku.available_quantity)}</strong>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
