import { Scale } from "lucide-react";
import { formatCurrency, formatPercent, formatQty } from "../../../shared/utils/reportFormatters.js";

/**
 * Vendor payable settlement progress bar & over-limit creditor flags.
 */
export default function PayablesExposurePanel({ rows = [], summary = {} }) {
  const safeRows = Array.isArray(rows) ? rows : [];
  const overLimit = safeRows.filter((r) => Boolean(r.over_credit_limit));
  const billed = Math.max(0, Number(summary?.total_billed || 0));
  const settled = Math.max(0, Number(summary?.total_settled || 0));
  const settledPct = billed > 0 ? Math.min(100, (settled / billed) * 100) : 0;

  if (safeRows.length === 0 && billed === 0) return null;

  return (
    <div className="rounded-3xl border border-base-300/90 bg-base-100 p-5 shadow-2xs space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-base-content/65">
          <Scale className="w-4 h-4 text-amber-600" />
          <span>Vendor Payable Settlement Ratio</span>
        </div>
        <div className="flex items-center gap-2 text-xs font-bold tabular-nums">
          <span className="px-2 py-0.5 rounded-lg bg-rose-500/12 text-rose-600">
            {formatQty(overLimit.length)} Over Limit
          </span>
          <span className="text-emerald-600">{formatPercent(settledPct)} Settled</span>
        </div>
      </div>

      <div className="h-3 rounded-full bg-rose-500/20 overflow-hidden">
        <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${settledPct}%` }} />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-base-content/65 tabular-nums">
        <span>
          Settled: <strong className="text-emerald-600">{formatCurrency(settled, false)}</strong>
        </span>
        <span>
          Payable Due: <strong className="text-rose-600">{formatCurrency(summary?.total_payable ?? 0, false)}</strong>
        </span>
      </div>
    </div>
  );
}
