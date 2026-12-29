import { UserCheck } from "lucide-react";
import { formatCurrency, formatPercent, formatQty } from "../../../shared/utils/reportFormatters.js";

/**
 * Staff podium spotlight cards showing top cashiers, average ticket size & collection efficiency.
 */
export default function CashierPodiumCards({ rows = [] }) {
  const top = (Array.isArray(rows) ? rows : []).slice(0, 3);
  if (top.length === 0) return null;

  return (
    <div className="rounded-3xl border border-base-300/90 bg-base-100 p-5 shadow-2xs space-y-3.5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-base-content/65">
          <UserCheck className="w-4 h-4 text-primary" />
          <span>Top Cashier Performance</span>
        </div>
        <span className="text-[11px] font-medium text-base-content/50">Top {top.length} staff</span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
        {top.map((staff, idx) => {
          const total = Number(staff.total_sales || 0);
          const paid = Number(staff.paid_amount || 0);
          const collRate = total > 0 ? Math.min(100, (paid / total) * 100) : 0;

          return (
            <div
              key={staff.user_id || staff.employee_code || idx}
              className="rounded-2xl border border-base-300 bg-base-200/30 p-4 space-y-2.5"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <span className="text-[10px] font-mono font-bold text-primary">
                    RANK #{idx + 1} • {staff.employee_code || staff.username || "STAFF"}
                  </span>
                  <div className="text-sm font-black text-base-content truncate mt-0.5">
                    {staff.employee_name}
                  </div>
                </div>
                <span className="px-2 py-0.5 rounded-lg bg-primary/10 text-primary text-[11px] font-bold tabular-nums">
                  {formatPercent(staff.share_percentage)}
                </span>
              </div>

              <div className="flex items-baseline justify-between gap-2">
                <span className="text-lg font-black text-base-content tabular-nums">
                  {formatCurrency(total, false)}
                </span>
                <span className="text-[11px] text-base-content/60 tabular-nums">
                  {formatQty(staff.invoice_count)} bills • Avg {formatCurrency(staff.average_bill_value, false)}
                </span>
              </div>

              <div className="space-y-1">
                <div className="flex justify-between text-[10px] font-bold text-base-content/55 tabular-nums">
                  <span>Collection Rate</span>
                  <span className="text-emerald-600">{formatPercent(collRate)}</span>
                </div>
                <div className="h-1.5 rounded-full bg-base-300/70 overflow-hidden">
                  <div className="h-full rounded-full bg-emerald-500" style={{ width: `${collRate}%` }} />
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
