import { Crown } from "lucide-react";
import { formatCurrency, formatQty } from "../../../shared/utils/reportFormatters.js";

/**
 * Top 3 VIP customers spotlight panel with average ticket value and credit due health.
 */
export default function TopBuyersSpotlight({ rows = [] }) {
  const top = (Array.isArray(rows) ? rows : []).slice(0, 3);
  if (top.length === 0) return null;

  return (
    <div className="rounded-3xl border border-base-300/90 bg-base-100 p-5 shadow-2xs space-y-3">
      <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-base-content/65">
        <Crown className="w-4 h-4 text-primary" />
        <span>VIP Buyer Leaderboard</span>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
        {top.map((c, i) => (
          <div
            key={c.customer_code || i}
            className="rounded-2xl border border-base-300 bg-base-200/30 p-4 text-xs space-y-1.5"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-[10px] font-bold text-primary">
                #{i + 1} • {c.customer_code}
              </span>
              <span className="text-[11px] font-semibold text-base-content/60 tabular-nums">
                {formatQty(c.invoice_count)} bills
              </span>
            </div>
            <div className="text-sm font-black text-base-content truncate">{c.display_name}</div>
            <div className="text-base font-black text-primary tabular-nums">
              {formatCurrency(c.net_sales, false)}
            </div>
            <div className="flex items-center justify-between text-[11px] text-base-content/60 tabular-nums">
              <span>Avg {formatCurrency(c.average_bill_value, false)}</span>
              {Number(c.due_amount || 0) > 0 ? (
                <span className="text-rose-600 font-bold">
                  Due {formatCurrency(c.due_amount, false)}
                </span>
              ) : (
                <span className="text-emerald-600 font-bold">Settled</span>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
