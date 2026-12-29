import { AlertTriangle } from "lucide-react";
import { formatCurrency, formatPercent, formatQty } from "../../../shared/utils/reportFormatters.js";

/**
 * Credit exposure watchlist flagging accounts exceeding credit limit & overall recovery ratio.
 */
export default function ReceivablesRiskPanel({ rows = [], summary = {} }) {
  const safeRows = Array.isArray(rows) ? rows : [];
  const overLimit = safeRows.filter((r) => Boolean(r.over_credit_limit));
  const debits = Math.max(0, Number(summary?.total_debits || 0));
  const credits = Math.max(0, Number(summary?.total_credits || 0));
  const recoveryPct = debits > 0 ? Math.min(100, (credits / debits) * 100) : 0;

  if (safeRows.length === 0 && debits === 0) return null;

  return (
    <div className="rounded-3xl border border-base-300/90 bg-base-100 p-5 shadow-2xs space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-base-content/65">
          <AlertTriangle className="w-4 h-4 text-rose-500" />
          <span>Receivables Collection &amp; Credit Limit Risk</span>
        </div>
        <div className="flex items-center gap-2 text-xs font-bold tabular-nums">
          <span className="px-2 py-0.5 rounded-lg bg-rose-500/12 text-rose-600">
            {formatQty(overLimit.length)} Over Limit
          </span>
          <span className="text-emerald-600">{formatPercent(recoveryPct)} Recovered</span>
        </div>
      </div>

      <div className="h-3 rounded-full bg-rose-500/20 overflow-hidden">
        <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${recoveryPct}%` }} />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-base-content/65 tabular-nums">
        <span>
          Collected (Cr): <strong className="text-emerald-600">{formatCurrency(credits, false)}</strong>
        </span>
        <span>
          Pending Balance: <strong className="text-rose-600">{formatCurrency(summary?.total_receivable ?? 0, false)}</strong>
        </span>
      </div>
    </div>
  );
}
