import { CalendarRange, Award, Percent } from "lucide-react";
import { formatCurrency, formatPercent, formatQty } from "../../../shared/utils/reportFormatters.js";

/**
 * Full-year highlight ribbon summarizing peak billing month, tax share & return leakage.
 */
export default function MonthlyTurnoverHighlights({ rows = [], summary = {}, year }) {
  if (!Array.isArray(rows) || rows.length === 0) return null;

  const peakMonth = rows.reduce(
    (best, cur) => (Number(cur.net_sales || 0) > Number(best?.net_sales || -1) ? cur : best),
    null
  );
  const gross = Number(summary?.total_gross_sales || 0);
  const returns = Number(summary?.total_returns_amount || 0);
  const tax = Number(summary?.total_tax || 0);
  const bills = Number(summary?.total_invoices || 0);
  const returnRate = gross > 0 ? (returns / gross) * 100 : 0;
  const taxShare = gross > 0 ? (tax / gross) * 100 : 0;
  const avgBill = bills > 0 ? gross / bills : 0;

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
      <div className="rounded-3xl border border-base-300/90 bg-base-100 p-4 shadow-2xs flex items-center gap-3">
        <div className="w-10 h-10 rounded-2xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
          <Award className="w-5 h-5" />
        </div>
        <div className="min-w-0">
          <span className="text-[11px] font-bold uppercase tracking-wider text-base-content/55 block">
            Peak Month ({year})
          </span>
          <div className="text-sm font-black text-base-content truncate mt-0.5">
            {peakMonth?.month_label || "—"} • {formatCurrency(peakMonth?.net_sales ?? 0, false)}
          </div>
          <span className="text-[11px] text-base-content/55 tabular-nums">
            {formatQty(peakMonth?.invoice_count ?? 0)} bills posted
          </span>
        </div>
      </div>

      <div className="rounded-3xl border border-base-300/90 bg-base-100 p-4 shadow-2xs flex items-center gap-3">
        <div className="w-10 h-10 rounded-2xl bg-emerald-500/12 text-emerald-600 flex items-center justify-center shrink-0">
          <CalendarRange className="w-5 h-5" />
        </div>
        <div className="min-w-0">
          <span className="text-[11px] font-bold uppercase tracking-wider text-base-content/55 block">
            Average Ticket Value
          </span>
          <div className="text-sm font-black text-emerald-600 tabular-nums mt-0.5">
            {formatCurrency(avgBill, false)} per bill
          </div>
          <span className="text-[11px] text-base-content/55 tabular-nums">
            Across {formatQty(bills)} total bills
          </span>
        </div>
      </div>

      <div className="rounded-3xl border border-base-300/90 bg-base-100 p-4 shadow-2xs flex items-center gap-3">
        <div className="w-10 h-10 rounded-2xl bg-rose-500/12 text-rose-600 flex items-center justify-center shrink-0">
          <Percent className="w-5 h-5" />
        </div>
        <div className="min-w-0">
          <span className="text-[11px] font-bold uppercase tracking-wider text-base-content/55 block">
            Return Rate &amp; GST Mix
          </span>
          <div className="text-sm font-black text-base-content tabular-nums mt-0.5">
            {formatPercent(returnRate)} returns • {formatPercent(taxShare)} GST
          </div>
          <span className="text-[11px] text-base-content/55">Share of gross billing</span>
        </div>
      </div>
    </div>
  );
}
