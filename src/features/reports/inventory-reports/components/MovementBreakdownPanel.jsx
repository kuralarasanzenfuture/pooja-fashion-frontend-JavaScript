import { Boxes } from "lucide-react";
import { formatQty } from "../../shared/utils/reportFormatters.js";

/**
 * Transaction type summary chips for /reports/inventory/movement.
 */
export default function MovementBreakdownPanel({ summary = {} }) {
  const list = Array.isArray(summary?.breakdown_by_type) ? summary.breakdown_by_type : [];
  if (list.length === 0) return null;

  return (
    <div className="bg-base-100 rounded-3xl border border-base-300/90 p-5 space-y-3 shadow-2xs">
      <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-base-content/65">
        <Boxes className="w-4 h-4 text-primary" />
        <span>Movement Summary by Transaction Type</span>
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
        {list.map((b, i) => (
          <div key={i} className="rounded-2xl border border-base-300 bg-base-200/35 p-3 text-xs">
            <div className="font-bold capitalize truncate">
              {String(b.movement_type || "").replace(/_/g, " ")}
            </div>
            <div className="text-[11px] text-base-content/60 mt-1 tabular-nums">
              {formatQty(b.count)} entries
            </div>
            <div className="flex items-center justify-between gap-1 mt-1 font-extrabold tabular-nums">
              <span className="text-emerald-600">+{formatQty(b.quantity_in)}</span>
              <span className="text-rose-600">-{formatQty(b.quantity_out)}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
