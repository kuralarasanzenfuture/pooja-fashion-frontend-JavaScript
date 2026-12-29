import { RotateCcw } from "lucide-react";
import { formatCurrency, formatQty } from "../../../shared/utils/reportFormatters.js";

/**
 * Groups visible return vouchers by settlement mode (supplier credit, cash refund, replacement).
 */
export default function ReturnSettlementBreakdown({ rows = [] }) {
  const safeRows = Array.isArray(rows) ? rows : [];
  if (safeRows.length === 0) return null;

  const grouped = safeRows.reduce((acc, row) => {
    const key = row.settlement_type || "other";
    if (!acc[key]) acc[key] = { type: key, count: 0, amount: 0, qty: 0 };
    acc[key].count += 1;
    acc[key].amount += Number(row.grand_total || 0);
    acc[key].qty += Number(row.returned_quantity || 0);
    return acc;
  }, {});

  const buckets = Object.values(grouped);

  return (
    <div className="rounded-3xl border border-base-300/90 bg-base-100 p-5 shadow-2xs space-y-3">
      <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-base-content/65">
        <RotateCcw className="w-4 h-4 text-rose-500" />
        <span>Return Settlement Mix</span>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {buckets.map((b) => (
          <div key={b.type} className="rounded-2xl border border-base-300 bg-base-200/30 p-3.5 text-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="font-bold capitalize text-base-content">
                {String(b.type).replace(/_/g, " ")}
              </span>
              <span className="text-[11px] font-semibold text-base-content/60 tabular-nums">
                {formatQty(b.count)} vouchers
              </span>
            </div>
            <div className="text-base font-black text-rose-600 tabular-nums mt-1">
              {formatCurrency(b.amount, false)}
            </div>
            <div className="text-[11px] text-base-content/55 mt-0.5 tabular-nums">
              {formatQty(b.qty)} units returned
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
