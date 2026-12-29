import { CreditCard } from "lucide-react";
import { formatCurrency, formatPercent, formatQty } from "../../../shared/utils/reportFormatters.js";

const TONE_MAP = ["bg-primary", "bg-emerald-500", "bg-sky-500", "bg-amber-500", "bg-violet-500"];

/**
 * Stacked payment tender mix bar and realized settlement cards.
 */
export default function TenderSettlementMixPanel({ rows = [] }) {
  const active = (Array.isArray(rows) ? rows : []).filter((r) => Number(r.collected_amount || 0) > 0);
  if (active.length === 0) return null;

  return (
    <div className="rounded-3xl border border-base-300/90 bg-base-100 p-5 shadow-2xs space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-base-content/65">
          <CreditCard className="w-4 h-4 text-primary" />
          <span>Payment Tender Split</span>
        </div>
        <span className="text-[11px] text-base-content/50 font-medium">Cash vs UPI / Card mix</span>
      </div>

      <div className="h-3 rounded-full bg-base-200 overflow-hidden flex gap-0.5">
        {active.map((m, i) => (
          <div
            key={m.payment_method_id || i}
            style={{ width: `${Math.max(3, Number(m.share_percentage || 0))}%` }}
            className={`${TONE_MAP[i % TONE_MAP.length]} h-full`}
            title={`${m.method_name}: ${formatPercent(m.share_percentage)}`}
          />
        ))}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {active.map((m, i) => (
          <div
            key={m.payment_method_id || i}
            className="rounded-2xl border border-base-300 bg-base-200/30 p-3.5 text-xs space-y-1"
          >
            <div className="flex items-center justify-between gap-1.5">
              <div className="flex items-center gap-1.5 min-w-0">
                <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${TONE_MAP[i % TONE_MAP.length]}`} />
                <span className="font-bold text-base-content truncate">{m.method_name}</span>
              </div>
              <span className="text-[11px] font-extrabold text-primary tabular-nums">
                {formatPercent(m.share_percentage)}
              </span>
            </div>
            <div className="text-base font-black text-base-content tabular-nums">
              {formatCurrency(m.net_amount, false)}
            </div>
            <div className="flex items-center justify-between text-[11px] text-base-content/60 tabular-nums">
              <span>{formatQty(m.transaction_count)} txns</span>
              {Number(m.refunded_amount || 0) > 0 && (
                <span className="text-rose-600">-{formatCurrency(m.refunded_amount, false)}</span>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
