import { Truck } from "lucide-react";
import { formatCurrency, formatPercent, formatQty } from "../../../shared/utils/reportFormatters.js";

/**
 * Top supplier spend cards highlighting payment settlement ratio per vendor.
 */
export default function VendorSpendMixPanel({ rows = [] }) {
  const top = (Array.isArray(rows) ? rows : []).slice(0, 4);
  if (top.length === 0) return null;

  return (
    <div className="rounded-3xl border border-base-300/90 bg-base-100 p-5 shadow-2xs space-y-3.5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-base-content/65">
          <Truck className="w-4 h-4 text-primary" />
          <span>Top Vendor Spend &amp; Settlement Progress</span>
        </div>
        <span className="text-[11px] font-medium text-base-content/50">Top {top.length} suppliers</span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
        {top.map((sup, idx) => {
          const net = Number(sup.net_purchases || 0);
          const paid = Number(sup.paid_amount || 0);
          const settledPct = net > 0 ? Math.min(100, (paid / net) * 100) : 0;

          return (
            <div
              key={sup.supplier_code || idx}
              className="rounded-2xl border border-base-300 bg-base-200/30 p-3.5 space-y-2 text-xs"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold text-base-content truncate">{sup.supplier_name}</span>
                <span className="px-1.5 py-0.5 rounded bg-primary/10 text-primary text-[10px] font-bold tabular-nums">
                  {formatPercent(sup.share_percentage)}
                </span>
              </div>
              <div className="text-base font-black text-base-content tabular-nums">
                {formatCurrency(net, false)}
              </div>
              <div className="space-y-1">
                <div className="flex justify-between text-[10px] text-base-content/60 tabular-nums">
                  <span>{formatQty(sup.invoice_count)} bills</span>
                  <span className="text-emerald-600 font-bold">{formatPercent(settledPct)} paid</span>
                </div>
                <div className="h-1.5 rounded-full bg-base-300/70 overflow-hidden">
                  <div className="h-full rounded-full bg-emerald-500" style={{ width: `${settledPct}%` }} />
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
