import { Scale } from "lucide-react";
import { formatCurrency, formatQty } from "../../shared/utils/reportFormatters.js";

/**
 * Output GST vs Input Tax Credit (ITC) breakdown for /reports/tax/summary.
 */
export default function TaxPositionPanel({ summary = {} }) {
  const isPayable = summary.tax_position !== "INPUT_CREDIT_CARRYFORWARD";

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      <div className="bg-base-100 rounded-3xl border border-base-300/90 p-5 space-y-2.5 shadow-2xs">
        <div className="flex items-center justify-between">
          <span className="text-xs font-extrabold uppercase tracking-wider text-primary">
            Output GST Liability (Sales)
          </span>
          <span className="text-xs text-base-content/55">
            {formatQty(summary.sales_invoice_count ?? 0)} invoices
          </span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs pt-1">
          <div className="p-2.5 rounded-2xl bg-base-200/45">
            <div className="text-base-content/55 text-[10px] font-bold">CGST</div>
            <div className="font-extrabold tabular-nums">{formatCurrency(summary.output_cgst, false)}</div>
          </div>
          <div className="p-2.5 rounded-2xl bg-base-200/45">
            <div className="text-base-content/55 text-[10px] font-bold">SGST</div>
            <div className="font-extrabold tabular-nums">{formatCurrency(summary.output_sgst, false)}</div>
          </div>
          <div className="p-2.5 rounded-2xl bg-base-200/45">
            <div className="text-base-content/55 text-[10px] font-bold">IGST</div>
            <div className="font-extrabold tabular-nums">{formatCurrency(summary.output_igst, false)}</div>
          </div>
          <div className="p-2.5 rounded-2xl bg-rose-500/8 border border-rose-500/20">
            <div className="text-rose-600 text-[10px] font-bold">Returns Adj.</div>
            <div className="font-extrabold text-rose-600 tabular-nums">
              -{formatCurrency(summary.sales_return_tax, false)}
            </div>
          </div>
        </div>
      </div>

      <div className="bg-base-100 rounded-3xl border border-base-300/90 p-5 space-y-2.5 shadow-2xs">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-extrabold uppercase tracking-wider text-emerald-600">
            Input Tax Credit (Purchases ITC)
          </span>
          <span
            className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold border ${
              isPayable
                ? "bg-rose-500/12 text-rose-600 border-rose-500/25"
                : "bg-emerald-500/12 text-emerald-700 border-emerald-500/25"
            }`}
          >
            <Scale className="w-3 h-3 inline mr-1" />
            {isPayable ? "NET GST PAYABLE" : "ITC CARRYFORWARD"}
          </span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs pt-1">
          <div className="p-2.5 rounded-2xl bg-base-200/45">
            <div className="text-base-content/55 text-[10px] font-bold">Input CGST</div>
            <div className="font-extrabold tabular-nums">{formatCurrency(summary.input_cgst, false)}</div>
          </div>
          <div className="p-2.5 rounded-2xl bg-base-200/45">
            <div className="text-base-content/55 text-[10px] font-bold">Input SGST</div>
            <div className="font-extrabold tabular-nums">{formatCurrency(summary.input_sgst, false)}</div>
          </div>
          <div className="p-2.5 rounded-2xl bg-base-200/45">
            <div className="text-base-content/55 text-[10px] font-bold">Input IGST</div>
            <div className="font-extrabold tabular-nums">{formatCurrency(summary.input_igst, false)}</div>
          </div>
          <div className="p-2.5 rounded-2xl bg-rose-500/8 border border-rose-500/20">
            <div className="text-rose-600 text-[10px] font-bold">Pur. Ret ITC</div>
            <div className="font-extrabold text-rose-600 tabular-nums">
              -{formatCurrency(summary.purchase_return_tax, false)}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
