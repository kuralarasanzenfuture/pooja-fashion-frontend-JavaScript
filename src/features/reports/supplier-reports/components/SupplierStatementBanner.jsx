import { Truck } from "lucide-react";
import { formatCurrency } from "../../shared/utils/reportFormatters.js";

/**
 * Supplier profile and closing payable banner for /reports/suppliers/statements.
 */
export default function SupplierStatementBanner({ supplier, summary = {} }) {
  if (!supplier) return null;

  return (
    <div className="rounded-3xl border border-amber-500/25 bg-amber-500/5 p-5 flex flex-wrap items-center justify-between gap-4">
      <div className="flex items-center gap-3">
        <div className="w-11 h-11 rounded-2xl bg-amber-500 text-white flex items-center justify-center shrink-0">
          <Truck className="w-5 h-5" />
        </div>
        <div>
          <div className="text-sm font-black text-base-content">{supplier.supplier_name}</div>
          <div className="text-xs text-base-content/65 font-mono">
            {supplier.supplier_code}
            {supplier.gstin ? ` • GSTIN ${supplier.gstin}` : ""}
            {supplier.phone ? ` • ${supplier.phone}` : ""}
          </div>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-5 text-xs tabular-nums">
        <div>
          <span className="text-base-content/55 block">Credit Limit</span>
          <strong className="text-base-content">
            {formatCurrency(supplier.credit_limit ?? 0, false)}
          </strong>
        </div>
        <div>
          <span className="text-base-content/55 block">Closing Payable</span>
          <strong className="text-base font-black text-rose-600">
            {formatCurrency(summary?.closing_balance ?? 0, false)}
          </strong>
        </div>
      </div>
    </div>
  );
}
