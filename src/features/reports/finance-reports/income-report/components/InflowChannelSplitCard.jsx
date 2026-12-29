import { Wallet } from "lucide-react";
import { formatCurrency, formatPercent } from "../../../shared/utils/reportFormatters.js";

/**
 * Splits daily inflows between immediate POS counter receipts and credit customer recoveries.
 */
export default function InflowChannelSplitCard({ rows = [] }) {
  const safeRows = Array.isArray(rows) ? rows : [];
  if (safeRows.length === 0) return null;

  const posTotal = safeRows.reduce((s, r) => s + Number(r.immediate_collections || 0), 0);
  const creditTotal = safeRows.reduce((s, r) => s + Number(r.credit_collections || 0), 0);
  const total = posTotal + creditTotal;
  const posPct = total > 0 ? Math.min(100, (posTotal / total) * 100) : 0;

  return (
    <div className="rounded-3xl border border-base-300/90 bg-base-100 p-5 shadow-2xs space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-base-content/65">
          <Wallet className="w-4 h-4 text-emerald-600" />
          <span>POS Receipts vs Credit Recovery Mix</span>
        </div>
        <span className="text-xs font-bold text-primary tabular-nums">{formatPercent(posPct)} Immediate POS</span>
      </div>

      <div className="h-3 rounded-full bg-sky-500/25 overflow-hidden">
        <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${posPct}%` }} />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-base-content/65 tabular-nums">
        <span>
          Immediate POS: <strong className="text-emerald-600">{formatCurrency(posTotal, false)}</strong>
        </span>
        <span>
          Customer Credit Recovered: <strong className="text-sky-600">{formatCurrency(creditTotal, false)}</strong>
        </span>
      </div>
    </div>
  );
}
