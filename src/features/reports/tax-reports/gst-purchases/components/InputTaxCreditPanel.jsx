import { ShieldCheck } from "lucide-react";
import { formatCurrency, formatPercent, formatQty } from "../../../shared/utils/reportFormatters.js";

/**
 * ITC eligibility verification ratio bar comparing registered GSTIN supplier bills vs total bills.
 */
export default function InputTaxCreditPanel({ summary = {} }) {
  const totalInv = Number(summary?.total_invoices || 0);
  const regInv = Number(summary?.registered_supplier_count || 0);
  if (totalInv === 0 && !summary?.total_input_tax) return null;

  const regPct = totalInv > 0 ? Math.min(100, (regInv / totalInv) * 100) : 0;

  return (
    <div className="rounded-3xl border border-base-300/90 bg-base-100 p-5 shadow-2xs space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-base-content/65">
          <ShieldCheck className="w-4 h-4 text-emerald-600" />
          <span>GSTR-2/3B GSTIN ITC Eligibility Coverage</span>
        </div>
        <span className="text-xs font-bold text-emerald-600 tabular-nums">
          {formatPercent(regPct)} GSTIN Verified Bills
        </span>
      </div>

      <div className="h-3 rounded-full bg-base-200 overflow-hidden">
        <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${regPct}%` }} />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-base-content/65 tabular-nums">
        <span>
          Eligible Supplier Bills: <strong className="text-emerald-600">{formatQty(regInv)}</strong> of{" "}
          <strong>{formatQty(totalInv)}</strong>
        </span>
        <span>
          Total Claimable Input Tax: <strong className="text-primary">{formatCurrency(summary?.total_input_tax ?? 0, false)}</strong>
        </span>
      </div>
    </div>
  );
}
