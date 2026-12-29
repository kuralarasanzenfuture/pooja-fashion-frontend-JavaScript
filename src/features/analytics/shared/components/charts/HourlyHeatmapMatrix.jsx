import { useState } from "react";
import { Clock } from "lucide-react";
import { formatCurrency, formatQty } from "../../utils/analyticsFormatters.js";

/**
 * Combines 24-hour vertical billing pulse bars and 7-day intensity heatmap tiles.
 */
export default function HourlyHeatmapMatrix({
  hourly = [],
  weekdays = [],
  peakHour = null,
  peakWeekday = null,
}) {
  const [hoveredHour, setHoveredHour] = useState(null);

  const safeHourly = Array.isArray(hourly) ? hourly : [];
  const safeWeekdays = Array.isArray(weekdays) ? weekdays : [];
  const maxHourVal = Math.max(1, ...safeHourly.map((h) => Number(h.gross_sales || 0)));
  const maxDayVal = Math.max(1, ...safeWeekdays.map((d) => Number(d.gross_sales || 0)));

  const activeHour =
    hoveredHour !== null
      ? safeHourly[hoveredHour]
      : peakHour || safeHourly.find((h) => Number(h.gross_sales) > 0) || null;

  return (
    <div className="rounded-3xl border border-base-300/90 bg-base-100 p-5 shadow-2xs space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
            <Clock className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-base-content">Peak Counter Hours &amp; Weekday Traffic</h3>
            <p className="text-[11px] text-base-content/55">
              Peak Hour:{" "}
              <strong className="text-primary">{peakHour?.hour_label || "—"}</strong> • Busiest Day:{" "}
              <strong className="text-emerald-600">{peakWeekday?.day_label || "—"}</strong>
            </p>
          </div>
        </div>

        {activeHour && (
          <div className="px-3 py-1 rounded-xl bg-neutral text-neutral-content text-xs font-bold tabular-nums flex items-center gap-2.5">
            <span>{activeHour.hour_label} IST</span>
            <span className="text-emerald-300">{formatCurrency(activeHour.gross_sales, false)}</span>
            <span className="text-neutral-content/65">({formatQty(activeHour.invoice_count)} bills)</span>
          </div>
        )}
      </div>

      {/* 24-Hour Vertical Intensity Bars */}
      <div className="space-y-2">
        <div className="text-[11px] font-bold uppercase tracking-wider text-base-content/55">
          24-Hour Sales Pulse (00:00 – 23:00)
        </div>
        <div className="grid grid-cols-12 sm:grid-cols-24 gap-1 items-end h-28 pt-2">
          {safeHourly.map((h, idx) => {
            const val = Number(h.gross_sales || 0);
            const pct = val > 0 ? Math.max(10, (val / maxHourVal) * 100) : 4;
            const isPeak = peakHour?.hour_of_day === h.hour_of_day && val > 0;
            const isHover = hoveredHour === idx;
            return (
              <div
                key={h.hour_of_day}
                onMouseEnter={() => setHoveredHour(idx)}
                onMouseLeave={() => setHoveredHour(null)}
                className="flex flex-col items-center gap-1 h-full justify-end cursor-pointer group"
                title={`${h.hour_label}: ${formatCurrency(val, false)} (${h.invoice_count} bills)`}
              >
                <div
                  style={{ height: `${pct}%` }}
                  className={`w-full rounded-t-md transition-all ${
                    isHover
                      ? "bg-primary scale-y-105"
                      : isPeak
                      ? "bg-emerald-500"
                      : val > 0
                      ? "bg-primary/45 group-hover:bg-primary"
                      : "bg-base-300/60"
                  }`}
                />
                {idx % 3 === 0 && (
                  <span className="text-[9px] font-semibold text-base-content/50 tabular-nums">
                    {String(idx).padStart(2, "0")}h
                  </span>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* 7-Day Weekday Intensity Tiles */}
      {safeWeekdays.length > 0 && (
        <div className="space-y-2 pt-2 border-t border-base-200">
          <div className="text-[11px] font-bold uppercase tracking-wider text-base-content/55">
            Day-of-Week Store Velocity
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5">
            {safeWeekdays.map((d) => {
              const val = Number(d.gross_sales || 0);
              const ratio = val / maxDayVal;
              const isPeakDay = peakWeekday?.day_of_week === d.day_of_week && val > 0;
              return (
                <div
                  key={d.day_of_week}
                  className={`rounded-2xl border p-3 text-xs transition-colors ${
                    isPeakDay
                      ? "border-primary/45 bg-primary/8"
                      : ratio >= 0.5
                      ? "border-emerald-500/30 bg-emerald-500/6"
                      : "border-base-300 bg-base-200/35"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-extrabold text-base-content">{d.day_label}</span>
                    {isPeakDay && (
                      <span className="px-1.5 py-0.5 rounded bg-primary text-primary-content text-[9px] font-bold">
                        PEAK
                      </span>
                    )}
                  </div>
                  <div className="text-sm font-black text-base-content tabular-nums mt-1">
                    {formatCurrency(val, false)}
                  </div>
                  <div className="text-[10.5px] text-base-content/55 tabular-nums mt-0.5">
                    {formatQty(d.invoice_count)} bills
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
