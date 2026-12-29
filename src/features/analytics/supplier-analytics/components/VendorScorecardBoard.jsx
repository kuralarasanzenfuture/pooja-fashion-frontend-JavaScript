import { Award } from "lucide-react";
import RadialGaugeMeter from "../../shared/components/charts/RadialGaugeMeter.jsx";
import { formatCurrency, formatPercent, formatQty } from "../../shared/utils/analyticsFormatters.js";
import { scoreToneClass } from "../utils/supplierAnalyticsHelpers.js";

/**
 * Vendor fulfillment radial gauges & composite quality/delivery scorecard table.
 */
export default function VendorScorecardBoard({ kpis = {}, summary = {}, scorecard = [] }) {
  const safeList = Array.isArray(scorecard) ? scorecard : [];
  const acceptRate = kpis.acceptance_rate_pct ?? 100;
  const onTimeRate = kpis.on_time_delivery_rate_pct ?? 100;
  const avgScore =
    summary?.average_vendor_score ??
    (safeList.length
      ? Math.round(safeList.reduce((s, x) => s + Number(x.vendor_score || 0), 0) / safeList.length)
      : 100);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <RadialGaugeMeter
          value={avgScore}
          label="Weighted Vendor Score"
          subtitle="Composite index (45% acceptance, 35% on-time, 20% return-free)"
          color="var(--color-primary, #4f46e5)"
        />
        <RadialGaugeMeter
          value={acceptRate}
          label="GRN Quality Acceptance"
          subtitle={`${formatPercent(kpis.rejection_rate_pct ?? 0)} rejection rate across deliveries`}
          color="#10b981"
        />
        <RadialGaugeMeter
          value={onTimeRate}
          label="On-Time Fulfillment Rate"
          subtitle="Deliveries arriving on or before expected PO date"
          color="#0ea5e9"
        />
      </div>

      <div className="rounded-3xl border border-base-300/90 bg-base-100 shadow-2xs overflow-hidden">
        <div className="px-5 py-3.5 border-b border-base-200 flex items-center justify-between gap-2 bg-base-200/35">
          <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-base-content/65">
            <Award className="w-4 h-4 text-primary" />
            <span>Supplier Fulfillment Scorecard ({safeList.length})</span>
          </div>
          <span className="text-[11px] text-base-content/50">Scored 0 – 100</span>
        </div>

        {safeList.length === 0 ? (
          <div className="p-10 text-center text-xs text-base-content/55">
            No supplier scorecard activity in this window.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-base-200/45 border-b border-base-300 text-[11px] font-bold uppercase tracking-wider text-base-content/55">
                <tr>
                  <th className="px-4 py-3 text-left">Supplier</th>
                  <th className="px-4 py-3 text-right">PO / GRN</th>
                  <th className="px-4 py-3 text-right">Acceptance</th>
                  <th className="px-4 py-3 text-right">On-Time</th>
                  <th className="px-4 py-3 text-right">Lead Time</th>
                  <th className="px-4 py-3 text-right">Return %</th>
                  <th className="px-4 py-3 text-center">Score</th>
                  <th className="px-4 py-3 text-right">Net Spend</th>
                  <th className="px-4 py-3 text-right">Payable Due</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-base-200/70">
                {safeList.map((s) => (
                  <tr key={s.supplier_id} className="hover:bg-base-200/30 transition-colors">
                    <td className="px-4 py-3">
                      <div className="font-bold text-base-content text-xs">{s.supplier_name}</div>
                      <div className="font-mono text-[10.5px] text-base-content/55">
                        {s.supplier_code} {s.group_name ? `• ${s.group_name}` : ""}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right text-xs tabular-nums">
                      {formatQty(s.po_count)} / {formatQty(s.grn_count)}
                    </td>
                    <td className="px-4 py-3 text-right text-xs font-bold text-emerald-600 tabular-nums">
                      {formatPercent(s.acceptance_rate_pct)}
                    </td>
                    <td className="px-4 py-3 text-right text-xs font-bold text-sky-600 tabular-nums">
                      {formatPercent(s.on_time_rate_pct)}
                    </td>
                    <td className="px-4 py-3 text-right text-xs tabular-nums">
                      {s.avg_lead_time_days !== null ? `${s.avg_lead_time_days}d` : "—"}
                    </td>
                    <td className="px-4 py-3 text-right text-xs text-rose-600 tabular-nums">
                      {formatPercent(s.return_rate_pct)}
                    </td>
                    <td className="px-4 py-3 text-center">
                      <span
                        className={`px-2 py-0.5 rounded-lg border text-[11px] font-black tabular-nums ${scoreToneClass(
                          s.vendor_score
                        )}`}
                      >
                        {s.vendor_score}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right text-xs font-extrabold tabular-nums">
                      {formatCurrency(s.net_purchases, false)}
                    </td>
                    <td className="px-4 py-3 text-right text-xs font-bold text-rose-600 tabular-nums">
                      {formatCurrency(s.balance_payable, false)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
