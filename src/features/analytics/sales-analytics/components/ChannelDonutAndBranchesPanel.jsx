import { Building2, Monitor } from "lucide-react";
import InteractiveDonutChart from "../../shared/components/charts/InteractiveDonutChart.jsx";
import { formatCurrency, formatPercent, formatQty } from "../../shared/utils/analyticsFormatters.js";
import { normalizeChannelsForChart } from "../utils/salesAnalyticsHelpers.js";

/**
 * Combines POS vs Invoice donut, Payment Tender donut, Branch scorecard & Counter register summary.
 */
export default function ChannelDonutAndBranchesPanel({
  channels = [],
  paymentMix = [],
  branches = [],
  registers = [],
}) {
  const channelData = normalizeChannelsForChart(channels);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <InteractiveDonutChart
          title="Sales Channel Mix"
          subtitle="POS quick receipts vs GST tax invoices"
          segments={channelData}
          labelKey="channelLabel"
          valueKey="gross_sales"
          countKey="invoice_count"
          centerLabel="Gross Sales"
        />

        <InteractiveDonutChart
          title="Payment Tender Distribution"
          subtitle="Cash, UPI, Card & bank collection share"
          segments={paymentMix}
          labelKey="method_name"
          valueKey="collected_amount"
          countKey="transaction_count"
          centerLabel="Collected"
        />
      </div>

      {(branches.length > 0 || registers.length > 0) && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {branches.length > 0 && (
            <div className="rounded-3xl border border-base-300/90 bg-base-100 p-5 shadow-2xs space-y-3">
              <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-base-content/65">
                <Building2 className="w-4 h-4 text-primary" />
                <span>Branch Sales Contribution</span>
              </div>
              <div className="space-y-2.5">
                {branches.map((b) => (
                  <div key={b.branch_id} className="space-y-1 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-base-content truncate">{b.branch_name}</span>
                      <span className="tabular-nums font-extrabold text-base-content">
                        {formatCurrency(b.gross_sales, false)} ({formatPercent(b.share_percentage)})
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-base-200 overflow-hidden">
                      <div
                        className="h-full bg-primary rounded-full"
                        style={{ width: `${Math.min(100, Math.max(3, b.share_percentage))}%` }}
                      />
                    </div>
                    <div className="flex justify-between text-[10.5px] text-base-content/55 tabular-nums">
                      <span>{formatQty(b.invoice_count)} bills</span>
                      <span>Avg Ticket {formatCurrency(b.average_bill_value, false)}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {registers.length > 0 && (
            <div className="rounded-3xl border border-base-300/90 bg-base-100 p-5 shadow-2xs space-y-3">
              <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-base-content/65">
                <Monitor className="w-4 h-4 text-emerald-600" />
                <span>Active POS Counters</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {registers.map((r) => (
                  <div
                    key={r.pos_register_id}
                    className="rounded-2xl border border-base-300 bg-base-200/30 p-3.5 text-xs space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[10px] font-bold text-primary">{r.register_code}</span>
                      <span className="text-[11px] text-base-content/55 tabular-nums">
                        {formatQty(r.invoice_count)} bills
                      </span>
                    </div>
                    <div className="font-bold text-base-content truncate">{r.register_name}</div>
                    <div className="text-sm font-black text-emerald-600 tabular-nums">
                      {formatCurrency(r.gross_sales, false)}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
