import { Sparkles } from "lucide-react";
import { formatCurrency, formatPercent, formatQty } from "../utils/reportFormatters.js";

/**
 * Displays a plain-English human takeaway sentence and scannable KPI strip for a report.
 */
export default function ReportSummaryStrip({ cards = [], insight = "" }) {
  return (
    <div className="space-y-3.5">
      {insight && (
        <div className="rounded-2xl border border-primary/20 bg-primary/5 px-4 py-3 flex items-start sm:items-center gap-2.5 text-xs sm:text-sm text-base-content/85">
          <span className="p-1.5 rounded-xl bg-primary/12 text-primary shrink-0">
            <Sparkles className="w-3.5 h-3.5" />
          </span>
          <p className="font-medium leading-relaxed">{insight}</p>
        </div>
      )}

      {cards.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
          {cards.map((c, idx) => {
            const valText =
              c.format === "qty"
                ? formatQty(c.value)
                : c.format === "percent"
                ? formatPercent(c.value)
                : formatCurrency(c.value, false);
            const valueColor =
              c.tone === "primary"
                ? "text-primary"
                : c.tone === "emerald"
                ? "text-emerald-600"
                : c.tone === "rose"
                ? "text-rose-600"
                : c.tone === "amber"
                ? "text-amber-600"
                : "text-base-content";

            return (
              <div
                key={idx}
                className="rounded-3xl border border-base-300/90 bg-base-100 p-4 sm:p-5 shadow-2xs flex flex-col justify-between"
              >
                <span className="text-[11px] font-bold uppercase tracking-wider text-base-content/55">
                  {c.label}
                </span>
                <div className={`text-2xl font-black mt-1.5 tabular-nums ${valueColor}`}>
                  {valText}
                </div>
                {c.subtitle && (
                  <p className="text-xs text-base-content/55 mt-1 truncate">{c.subtitle}</p>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
