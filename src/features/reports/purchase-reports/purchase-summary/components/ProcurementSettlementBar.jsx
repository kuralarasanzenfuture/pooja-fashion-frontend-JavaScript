import { ShoppingBag } from "lucide-react";
import { formatCurrency, formatPercent, formatQty } from "../../../shared/utils/reportFormatters.js";

/**
 * Settlement progress meter comparing supplier paid amount vs remaining payable balance.
 */
export default function ProcurementSettlementBar({ summary = {} }) {
  const paid = Math.max(0, Number(summary?.total_paid || 0));
  const due = Math.max(0, Number(summary?.outstanding_payable || 0));
  const total = paid + due;
  if (total === 0 && !summary?.total_invoices) return null;

  const paidPct = total > 0 ? Math.min(100, (paid / total) * 100) : 0;

  return (
    <div className="rounded-3xl border border-base-300/90 bg-base-100 p-5 shadow-2xs space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-base-content/65">
          <ShoppingBag className="w-4 h-4 text-primary" />
          <span>Procurement Settlement &amp; Document Flow</span>
        </div>
        <div className="flex flex-wrap items-center gap-3 text-xs font-bold tabular-nums">
          <span className="text-base-content/60">
            POs: <strong className="text-base-content">{formatQty(summary?.total_po_count ?? 0)}</strong>
          </span>
          <span className="text-base-content/60">
            GRNs: <strong className="text-base-content">{formatQty(summary?.grn_count ?? 0)}</strong>
          </span>
          <span className="text-emerald-600">{formatPercent(paidPct)} Settled</span>
        </div>
      </div>

      <div className="h-3 rounded-full bg-rose-500/20 overflow-hidden flex">
        <div
          className="h-full bg-emerald-500 rounded-full transition-all duration-300"
          style={{ width: `${paidPct}%` }}
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs tabular-nums text-base-content/65">
        <span>
          Paid to Vendors: <strong className="text-emerald-600">{formatCurrency(paid, false)}</strong>
        </span>
        <span>
          Payable Due: <strong className="text-rose-600">{formatCurrency(due, false)}</strong>
        </span>
      </div>
    </div>
  );
}
