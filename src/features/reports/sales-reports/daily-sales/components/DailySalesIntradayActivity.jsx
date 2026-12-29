import { Clock, Receipt, RotateCcw } from "lucide-react";
import { formatTimeDual } from "../utils/dailySalesTimeSeries.js";
import {
  formatCurrency,
  formatQty,
  formatShortReportDate,
} from "../../../shared/utils/reportFormatters.js";

/**
 * Timestamped counter bill & return activity feed for the focused day on the Daily Sales report.
 */
export default function DailySalesIntradayActivity({ events = [], targetDate }) {
  return (
    <div className="rounded-3xl border border-base-300/90 bg-base-100 shadow-2xs overflow-hidden flex flex-col h-full">
      <div className="px-5 py-3.5 border-b border-base-200 flex items-center justify-between gap-2 bg-base-200/35">
        <div className="flex items-center gap-2 min-w-0">
          <Clock className="w-4 h-4 text-primary shrink-0" />
          <span className="text-xs font-extrabold uppercase tracking-wider text-base-content/70 truncate">
            Counter Activity
          </span>
        </div>
        {targetDate && (
          <span className="px-2 py-0.5 rounded-lg bg-primary/10 text-primary text-[11px] font-bold whitespace-nowrap">
            {formatShortReportDate(targetDate)}
          </span>
        )}
      </div>

      {events.length === 0 ? (
        <div className="p-8 text-center my-auto">
          <Clock className="w-8 h-8 text-base-content/20 mx-auto mb-2" />
          <p className="text-xs font-bold text-base-content/75">No timestamped bills</p>
          <p className="text-[11px] text-base-content/50 mt-1">
            Select an active day row in the register to inspect its counter timestamps.
          </p>
        </div>
      ) : (
        <div className="divide-y divide-base-200/70 max-h-[420px] overflow-y-auto">
          {events.map((ev) => {
            const isReturn = ev.event_type === "return";
            const { time12, time24 } = formatTimeDual(ev.hour, ev.minute);
            return (
              <div
                key={`${ev.event_type}-${ev.id}`}
                className="px-4 py-3 hover:bg-base-200/35 transition-colors flex items-start justify-between gap-3"
              >
                <div className="flex items-start gap-2.5 min-w-0">
                  <div
                    className={`w-7 h-7 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${
                      isReturn
                        ? "bg-rose-500/12 text-rose-600"
                        : "bg-primary/10 text-primary"
                    }`}
                  >
                    {isReturn ? (
                      <RotateCcw className="w-3.5 h-3.5" />
                    ) : (
                      <Receipt className="w-3.5 h-3.5" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-mono text-xs font-bold text-base-content">
                        {ev.invoice_number || ev.ref_number}
                      </span>
                      <span
                        className={`px-1.5 py-0.5 rounded-md text-[10px] font-bold uppercase ${
                          isReturn
                            ? "bg-rose-500/12 text-rose-600"
                            : ev.sale_type === "invoice"
                            ? "bg-emerald-500/12 text-emerald-700"
                            : "bg-base-200 text-base-content/70"
                        }`}
                      >
                        {isReturn ? "Return" : ev.sale_type === "invoice" ? "Tax Inv" : "POS"}
                      </span>
                    </div>
                    <p className="text-xs font-medium text-base-content/70 truncate mt-0.5">
                      {ev.customer_name}
                      {!isReturn && ev.total_quantity > 0 && ` • ${formatQty(ev.total_quantity)} qty`}
                    </p>
                    <p className="text-[11px] font-medium text-base-content/45 tabular-nums mt-0.5">
                      {time12} <span className="text-base-content/35">({time24})</span>
                    </p>
                  </div>
                </div>

                <div className="text-right shrink-0 tabular-nums">
                  <div
                    className={`text-xs font-extrabold ${
                      isReturn ? "text-rose-600" : "text-base-content"
                    }`}
                  >
                    {isReturn
                      ? `-${formatCurrency(ev.returns_amount, false)}`
                      : formatCurrency(ev.gross_sales, false)}
                  </div>
                  {!isReturn && (
                    <div className="text-[10px] font-semibold mt-0.5">
                      {ev.due_amount > 0 ? (
                        <span className="text-rose-600">
                          Due {formatCurrency(ev.due_amount, false)}
                        </span>
                      ) : (
                        <span className="text-emerald-600">Paid</span>
                      )}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
