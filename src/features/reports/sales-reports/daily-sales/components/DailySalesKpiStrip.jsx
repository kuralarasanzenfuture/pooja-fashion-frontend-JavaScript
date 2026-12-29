import { Sparkles, Clock, Receipt, TrendingUp, RotateCcw } from "lucide-react";
import { formatHour12 } from "../utils/dailySalesTimeSeries.js";
import {
  formatCurrency,
  formatQty,
  formatShortReportDate,
} from "../../../shared/utils/reportFormatters.js";

/**
 * Tailored Daily Sales KPI & AI-style takeaway strip highlighting billing pace and peak hour.
 */
export default function DailySalesKpiStrip({ summary = {} }) {
  const totalDays = Number(summary?.total_days || 0);
  const totalInvoices = Number(summary?.total_invoices || 0);
  const totalNet = Number(summary?.total_net_sales || 0);
  const totalGross = Number(summary?.total_gross_sales || 0);
  const avgDaily = Number(summary?.average_daily_sales || 0);
  const paidAmt = Number(summary?.total_paid_amount || 0);
  const dueAmt = Number(summary?.total_due_amount || 0);
  const returnsAmt = Number(summary?.total_returns_amount || 0);
  const totalQty = Number(summary?.total_quantity || 0);
  const peakHour = summary?.peak_hour;
  const peakHourBills = Number(summary?.peak_hour_bills || 0);
  const peakHourNet = Number(summary?.peak_hour_net_sales || 0);
  const targetDate = summary?.target_date;

  const peakLabel =
    peakHour !== null && peakHour !== undefined
      ? `${formatHour12(peakHour)} (${String(peakHour).padStart(2, "0")}:00)`
      : "No Peak Yet";

  const cards = [
    {
      label: "Net Sales Turnover",
      value: formatCurrency(totalNet, false),
      tone: "text-primary",
      icon: TrendingUp,
      iconBg: "bg-primary/10 text-primary",
      sub: `${formatQty(totalDays)} active days • Avg ${formatCurrency(avgDaily, false)}/day`,
    },
    {
      label: "Gross Counter Billed",
      value: formatCurrency(totalGross, false),
      tone: "text-base-content",
      icon: Receipt,
      iconBg: "bg-base-200 text-base-content/75",
      sub: `${formatQty(totalInvoices)} bills • ${formatQty(totalQty)} units billed`,
    },
    {
      label: targetDate ? `Peak Hour (${formatShortReportDate(targetDate)})` : "Peak Billing Hour",
      value: peakLabel,
      tone: "text-emerald-600",
      icon: Clock,
      iconBg: "bg-emerald-500/12 text-emerald-600",
      sub:
        peakHourBills > 0
          ? `${formatQty(peakHourBills)} bills (${formatCurrency(peakHourNet, false)} net)`
          : `Paid ${formatCurrency(paidAmt, false)} • Due ${formatCurrency(dueAmt, false)}`,
    },
    {
      label: "Returns & Receivables",
      value: formatCurrency(returnsAmt, false),
      tone: "text-rose-600",
      icon: RotateCcw,
      iconBg: "bg-rose-500/12 text-rose-600",
      sub: `${formatQty(summary?.total_returns || 0)} returns • Customer due ${formatCurrency(dueAmt, false)}`,
    },
  ];

  return (
    <div className="space-y-3.5">
      {totalDays > 0 && (
        <div className="rounded-2xl border border-primary/20 bg-primary/5 px-4 py-3 flex items-start sm:items-center gap-2.5 text-xs sm:text-sm text-base-content/85">
          <span className="p-1.5 rounded-xl bg-primary/12 text-primary shrink-0">
            <Sparkles className="w-3.5 h-3.5" />
          </span>
          <p className="font-medium leading-relaxed">
            Across <strong>{formatQty(totalDays)}</strong> billing day(s), net turnover reached{" "}
            <strong className="text-primary">{formatCurrency(totalNet, false)}</strong> across{" "}
            <strong>{formatQty(totalInvoices)}</strong> invoices
            {peakHour !== null && peakHour !== undefined
              ? `, peaking around ${formatHour12(peakHour)}.`
              : "."}
          </p>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="rounded-3xl border border-base-300/90 bg-base-100 p-4 sm:p-5 shadow-2xs flex flex-col justify-between gap-2"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-base-content/55 truncate">
                  {card.label}
                </span>
                <span className={`p-1.5 rounded-xl shrink-0 ${card.iconBg}`}>
                  <Icon className="w-3.5 h-3.5" />
                </span>
              </div>
              <div className={`text-xl sm:text-2xl font-black tracking-tight tabular-nums ${card.tone}`}>
                {card.value}
              </div>
              <p className="text-xs text-base-content/55 truncate">{card.sub}</p>
            </div>
          );
        })}
      </div>
    </div>
  );
}
