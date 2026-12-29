import { Scale } from "lucide-react";
import { formatCurrency, formatPercent, formatQty } from "../../../shared/utils/reportFormatters.js";

/**
 * B2B vs B2C invoice mix bar and outward CGST/SGST/IGST breakdown pills for GSTR-1.
 */
export default function OutwardTaxSplitBar({ summary = {} }) {
  const b2b = Number(summary?.b2b_count || 0);
  const b2c = Number(summary?.b2c_count || 0);
  const totalInv = b2b + b2c;
  const b2bPct = totalInv > 0 ? (b2b / totalInv) * 100 : 0;

  if (totalInv === 0 && !summary?.total_tax) return null;

  return (
    <div className="rounded-3xl border border-base-300/90 bg-base-100 p-5 shadow-2xs space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-base-content/65">
          <Scale className="w-4 h-4 text-primary" />
          <span>GSTR-1 Supply Classification (B2B GSTIN vs B2C)</span>
        </div>
        <span className="text-xs font-bold text-primary tabular-nums">{formatPercent(b2bPct)} B2B Registered</span>
      </div>

      <div className="h-3 rounded-full bg-base-200 overflow-hidden flex">
        <div className="h-full bg-primary rounded-l-full" style={{ width: `${b2bPct}%` }} />
        <div className="h-full bg-emerald-500 flex-1 rounded-r-full" />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-base-content/65 tabular-nums">
        <span>
          B2B Invoices: <strong className="text-primary">{formatQty(b2b)} bills</strong> • B2C Retail:{" "}
          <strong className="text-emerald-600">{formatQty(b2c)} bills</strong>
        </span>
        <span>
          CGST {formatCurrency(summary?.total_cgst ?? 0, false)} • SGST{" "}
          {formatCurrency(summary?.total_sgst ?? 0, false)} • IGST{" "}
          {formatCurrency(summary?.total_igst ?? 0, false)}
        </span>
      </div>
    </div>
  );
}
