import { Calendar } from "lucide-react";
import InteractiveDonutChart from "../../shared/components/charts/InteractiveDonutChart.jsx";
import { formatCurrency, formatPercent, formatQty } from "../../shared/utils/analyticsFormatters.js";
import { formatPayablesAgingLabel } from "../utils/supplierAnalyticsHelpers.js";

const AP_TONES = ["bg-emerald-500", "bg-sky-500", "bg-amber-500", "bg-orange-500", "bg-rose-500"];

/**
 * Unpaid supplier invoice AP aging bracket bars alongside vendor group spend donut.
 */
export default function PayablesAgingBracketPanel({ payablesAging = [], groupDistribution = [] }) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      <div className="rounded-3xl border border-base-300/90 bg-base-100 p-5 shadow-2xs space-y-4">
        <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-base-content/65">
          <Calendar className="w-4 h-4 text-rose-500" />
          <span>Accounts Payable Aging (Unpaid Bills)</span>
        </div>

        <div className="space-y-3">
          {(Array.isArray(payablesAging) ? payablesAging : []).map((b, idx) => (
            <div key={b.aging_bucket} className="space-y-1 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold text-base-content">{formatPayablesAgingLabel(b.aging_bucket)}</span>
                <span className="tabular-nums font-extrabold text-base-content">
                  {formatCurrency(b.billed_value, false)} ({formatPercent(b.share_percentage)})
                </span>
              </div>
              <div className="h-2.5 rounded-full bg-base-200 overflow-hidden">
                <div
                  className={`h-full rounded-full ${AP_TONES[idx % AP_TONES.length]}`}
                  style={{ width: `${Math.min(100, Math.max(3, b.share_percentage))}%` }}
                />
              </div>
              <div className="text-[10.5px] text-base-content/55 tabular-nums">
                {formatQty(b.invoice_count)} open bills
              </div>
            </div>
          ))}
        </div>
      </div>

      <InteractiveDonutChart
        title="Spend by Supplier Group"
        subtitle="Wholesalers, fabric mills, garment manufacturers & jobbers"
        segments={groupDistribution}
        labelKey="group_name"
        valueKey="gross_purchases"
        countKey="invoice_count"
        centerLabel="Gross Spend"
      />
    </div>
  );
}
