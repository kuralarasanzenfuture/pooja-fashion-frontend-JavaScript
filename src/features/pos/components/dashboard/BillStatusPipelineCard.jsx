import { useMemo } from "react";
import { Layers, Wallet } from "lucide-react";
import {
  PAYMENT_METHOD_TYPE_LABELS,
  SALE_STATUSES,
  formatCompactCurrency,
  formatQty,
} from "../../utils/posHelper.js";

/**
 * Horizontal capsule pipeline & tender collection card
 * inspired by Reference Image 2 ("Pipeline health") and Reference Image 5 ("Order Status").
 * Clicking any stage pill filters the ledger below cleanly.
 */
export default function BillStatusPipelineCard({
  stats = {},
  paymentBreakdown = [],
  activeStatusFilter = "",
  onSelectStatus,
  onClearStatus,
}) {
  const totalSalesCount = Math.max(1, Number(stats.total_sales || 0));

  const stages = useMemo(
    () => [
      {
        id: SALE_STATUSES.POSTED,
        label: "Posted & Billed",
        count: Number(stats.posted_count || 0),
        barClass: "bg-primary",
      },
      {
        id: SALE_STATUSES.HELD,
        label: "Held Queue",
        count: Number(stats.held_count || 0),
        barClass: "bg-amber-500",
      },
      {
        id: SALE_STATUSES.DRAFT,
        label: "Draft Estimates",
        count: Number(stats.draft_count || 0),
        barClass: "bg-sky-500",
      },
      {
        id: SALE_STATUSES.RETURNED,
        label: "Returned / Partial",
        count: Number(stats.returned_count || 0) + Number(stats.partially_returned_count || 0),
        barClass: "bg-violet-500",
      },
      {
        id: SALE_STATUSES.CANCELLED,
        label: "Voided / Cancelled",
        count: Number(stats.cancelled_count || 0),
        barClass: "bg-rose-500",
      },
    ],
    [stats]
  );

  const tenders = useMemo(
    () => (Array.isArray(paymentBreakdown) ? paymentBreakdown.slice(0, 4) : []),
    [paymentBreakdown]
  );

  return (
    <div className="bg-base-100 rounded-3xl border border-base-300/90 shadow-[0_1px_2px_rgba(15,23,42,0.03),0_10px_28px_-16px_rgba(15,23,42,0.07)] p-5 sm:p-6 flex flex-col justify-between gap-5 h-full">
      {/* Horizontal Capsule Pipeline */}
      <div>
        <div className="flex items-center justify-between gap-2 mb-3.5">
          <div className="flex items-center gap-2 text-xs font-semibold text-base-content/65">
            <span className="p-1.5 rounded-xl bg-base-200/80 text-primary">
              <Layers className="w-3.5 h-3.5" />
            </span>
            <span>Order Status Pipeline</span>
          </div>

          {activeStatusFilter && onClearStatus && (
            <button
              type="button"
              onClick={onClearStatus}
              className="text-[11px] font-bold text-primary hover:underline cursor-pointer"
            >
              Show All
            </button>
          )}
        </div>

        <div className="space-y-2.5">
          {stages.map((st) => {
            const pct = stats.total_sales > 0 ? Math.round((st.count / totalSalesCount) * 100) : 0;
            const fillWidth = st.count > 0 ? Math.max(14, pct) : 4;
            const isSelected = activeStatusFilter === st.id;

            return (
              <button
                key={st.id}
                type="button"
                onClick={() => onSelectStatus?.(isSelected ? "" : st.id)}
                className={`w-full text-left rounded-xl p-1.5 -mx-1.5 transition-colors cursor-pointer ${
                  isSelected ? "bg-primary/8 ring-1 ring-primary/30" : "hover:bg-base-200/50"
                }`}
              >
                <div className="flex items-center justify-between text-xs mb-1 px-0.5">
                  <span className="font-semibold text-base-content/85">{st.label}</span>
                  <span className="font-bold text-base-content tabular-nums">
                    {formatQty(st.count)}{" "}
                    <span className="text-[10px] font-normal text-base-content/45">
                      ({pct}%)
                    </span>
                  </span>
                </div>
                <div className="w-full h-3 rounded-full bg-base-200 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${st.barClass} ${
                      st.count === 0 ? "opacity-20" : ""
                    }`}
                    style={{ width: `${fillWidth}%` }}
                  />
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Tender Mix Mini Strip */}
      <div className="pt-3.5 border-t border-base-200">
        <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-base-content/55 mb-2.5">
          <Wallet className="w-3.5 h-3.5 text-emerald-600" />
          <span>Payment Tender Share</span>
        </div>

        {tenders.length === 0 ? (
          <p className="text-xs text-base-content/45">No payments collected yet.</p>
        ) : (
          <div className="grid grid-cols-2 gap-2">
            {tenders.map((t, i) => (
              <div
                key={t.payment_method_id || i}
                className="rounded-2xl bg-base-200/45 border border-base-300/70 px-3 py-2 flex items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <div className="text-[11px] font-bold text-base-content truncate">
                    {t.method_name || PAYMENT_METHOD_TYPE_LABELS[t.method_type] || "Tender"}
                  </div>
                  <div className="text-[10px] text-base-content/55 tabular-nums">
                    {formatQty(t.transaction_count)} txns • {Number(t.share_percentage ?? t.percentage_share ?? 0).toFixed(0)}%
                  </div>
                </div>
                <span className="text-xs font-black text-emerald-600 tabular-nums shrink-0">
                  {formatCompactCurrency(t.collected_amount ?? t.total_amount ?? 0)}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
