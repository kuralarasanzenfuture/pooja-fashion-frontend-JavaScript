import { formatCompactCurrency, formatCurrency, formatQty } from "../../shared/utils/reportFormatters.js";

/**
 * Rate-wise GST Slab Summary Grid for /reports/tax/collection.
 */
export default function TaxSlabsGrid({ slabs = [] }) {
  if (!Array.isArray(slabs) || slabs.length === 0) return null;

  return (
    <div className="bg-base-100 rounded-3xl border border-base-300/90 p-5 shadow-2xs">
      <h4 className="text-xs font-extrabold uppercase tracking-wider text-base-content/65 mb-3">
        GST Slab Breakdown
      </h4>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {slabs.map((sl, i) => (
          <div key={i} className="rounded-2xl border border-base-300 bg-base-200/35 p-3.5 text-xs">
            <div className="flex items-center justify-between font-black text-primary">
              <span>{Number(sl.tax_rate || 0)}% GST</span>
              <span className="text-base-content/60 font-semibold">{formatQty(sl.invoice_count)} bills</span>
            </div>
            <div className="text-lg font-black text-base-content tabular-nums mt-1">
              {formatCurrency(sl.tax_collected, false)}
            </div>
            <div className="text-[11px] text-base-content/60 mt-1 tabular-nums">
              Taxable {formatCompactCurrency(sl.taxable_amount)}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
