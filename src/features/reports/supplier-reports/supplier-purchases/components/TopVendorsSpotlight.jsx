import { Award } from "lucide-react";
import { formatCurrency, formatQty } from "../../../shared/utils/reportFormatters.js";

/**
 * Top 3 suppliers procurement spotlight with PO count and returns ratio.
 */
export default function TopVendorsSpotlight({ rows = [] }) {
  const top = (Array.isArray(rows) ? rows : []).slice(0, 3);
  if (top.length === 0) return null;

  return (
    <div className="rounded-3xl border border-base-300/90 bg-base-100 p-5 shadow-2xs space-y-3">
      <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-base-content/65">
        <Award className="w-4 h-4 text-primary" />
        <span>Key Vendor Volume Leaders</span>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
        {top.map((sup, i) => (
          <div
            key={sup.supplier_code || i}
            className="rounded-2xl border border-base-300 bg-base-200/30 p-4 text-xs space-y-1.5"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-[10px] font-bold text-primary">
                #{i + 1} • {sup.supplier_code}
              </span>
              <span className="text-[11px] font-semibold text-base-content/60 tabular-nums">
                {formatQty(sup.po_count)} POs • {formatQty(sup.invoice_count)} inv
              </span>
            </div>
            <div className="text-sm font-black text-base-content truncate">{sup.supplier_name}</div>
            <div className="text-base font-black text-primary tabular-nums">
              {formatCurrency(sup.net_purchases, false)}
            </div>
            {Number(sup.returns_amount || 0) > 0 && (
              <div className="text-[11px] font-semibold text-rose-600 tabular-nums">
                Returns -{formatCurrency(sup.returns_amount, false)}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
