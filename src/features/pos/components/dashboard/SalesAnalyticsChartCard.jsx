import { useMemo, useState, useId } from "react";
import { BarChart3, ChevronLeft, ChevronRight, TrendingUp, TrendingDown, Loader2 } from "lucide-react";
import { SlidingTabs } from "../../../../common/components/tabs/index.js";
import {
  formatCompactCurrency,
  formatCurrency,
  formatQty,
} from "../../utils/posHelper.js";

const formatShortDay = (isoDate) => {
  if (!isoDate) return "";
  try {
    const [y, m, d] = String(isoDate).slice(0, 10).split("-").map(Number);
    const dt = new Date(Date.UTC(y, (m || 1) - 1, d || 1));
    return dt.toLocaleDateString("en-IN", { day: "2-digit", month: "short", timeZone: "UTC" });
  } catch {
    return String(isoDate);
  }
};

/**
 * Diagonal-striped capsule revenue bar chart + daily/monthly switcher with hover popover,
 * synthesizing the clean capsule/stripe visual language of the dashboard references.
 */
export default function SalesAnalyticsChartCard({
  monthlyComparison = {},
  dailyTrend = [],
  year,
  onYearChange,
  loading = false,
}) {
  const uid = useId().replace(/:/g, "");
  const [mode, setMode] = useState("monthly"); // "monthly" | "daily"
  const [activeIdx, setActiveIdx] = useState(null);

  const selectedYear = Number(monthlyComparison?.year || year || new Date().getFullYear());
  const monthlySeries = useMemo(
    () => (Array.isArray(monthlyComparison?.series) ? monthlyComparison.series : []),
    [monthlyComparison]
  );
  const dailySlice = useMemo(
    () => (Array.isArray(dailyTrend) ? dailyTrend.slice(-14) : []),
    [dailyTrend]
  );

  const bars = useMemo(() => {
    if (mode === "monthly") {
      return monthlySeries.map((m) => ({
        key: String(m.month_label || m.month),
        label: String(m.month_label || ""),
        fullLabel: `${m.month_label} ${selectedYear}`,
        value: Number(m.current_year_sales || 0),
        secondary: Number(m.previous_year_sales || 0),
        invoices: Number(m.invoice_count || 0),
        delta: Number(m.growth_percentage || 0),
      }));
    }
    return dailySlice.map((d) => ({
      key: String(d.date),
      label: formatShortDay(d.date),
      fullLabel: formatShortDay(d.date),
      value: Number(d.net_sales || 0),
      secondary: Number(d.gross_sales || 0),
      returns: Number(d.returns_amount || 0),
      invoices: Number(d.invoice_count || 0),
      delta: null,
    }));
  }, [mode, monthlySeries, dailySlice, selectedYear]);

  const { maxVal, peakIdx, lowIdx, headlineTotal } = useMemo(() => {
    let peak = 0;
    let pIdx = -1;
    let minPositive = Infinity;
    let lIdx = -1;
    let sum = 0;
    bars.forEach((b, idx) => {
      sum += b.value;
      if (b.value > peak) {
        peak = b.value;
        pIdx = idx;
      }
      if (b.value > 0 && b.value < minPositive) {
        minPositive = b.value;
        lIdx = idx;
      }
    });
    return {
      maxVal: peak > 0 ? peak * 1.15 : 1000,
      peakIdx: pIdx,
      lowIdx: lIdx,
      headlineTotal: sum,
    };
  }, [bars]);

  const highlightedIdx = activeIdx !== null ? activeIdx : peakIdx >= 0 ? peakIdx : null;
  const activeBar = highlightedIdx !== null ? bars[highlightedIdx] || null : null;
  const growthPct = Number(monthlyComparison?.yearly_growth_percentage || 0);

  return (
    <div className="bg-base-100 rounded-3xl border border-base-300/90 shadow-[0_1px_2px_rgba(15,23,42,0.03),0_10px_28px_-16px_rgba(15,23,42,0.07)] p-5 sm:p-6 flex flex-col justify-between h-full">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-base-content/65">
            <span className="p-1.5 rounded-xl bg-base-200/80 text-primary">
              <BarChart3 className="w-3.5 h-3.5" />
            </span>
            <span>Sales Revenue Overview</span>
            {loading && <Loader2 className="w-3.5 h-3.5 animate-spin text-primary" />}
          </div>

          <div className="mt-2.5 flex flex-wrap items-baseline gap-2.5">
            <h3 className="text-2xl sm:text-3xl font-black tracking-tight text-base-content font-display tabular-nums">
              {formatCurrency(headlineTotal, false)}
            </h3>
            {mode === "monthly" && (
              <span
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold border tabular-nums ${
                  growthPct >= 0
                    ? "bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-500/20"
                    : "bg-rose-500/12 text-rose-600 dark:text-rose-300 border-rose-500/20"
                }`}
              >
                {growthPct >= 0 ? (
                  <TrendingUp className="w-3 h-3" />
                ) : (
                  <TrendingDown className="w-3 h-3" />
                )}
                {growthPct >= 0 ? `+${growthPct}%` : `${growthPct}%`} YoY
              </span>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <SlidingTabs
            variant="pill"
            size="xs"
            activeTab={mode}
            onChange={(val) => {
              setMode(val);
              setActiveIdx(null);
            }}
            tabs={[
              { id: "monthly", label: "Monthly" },
              { id: "daily", label: "Daily (14D)" },
            ]}
          />

          {mode === "monthly" && onYearChange && (
            <div className="inline-flex items-center gap-0.5 rounded-xl border border-base-300 bg-base-100 px-1 py-0.5 text-xs">
              <button
                type="button"
                onClick={() => onYearChange(selectedYear - 1)}
                className="p-1 rounded-lg hover:bg-base-200 text-base-content/60 cursor-pointer"
                title="Previous Year"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
              <span className="px-1.5 font-bold tabular-nums">{selectedYear}</span>
              <button
                type="button"
                onClick={() => onYearChange(selectedYear + 1)}
                className="p-1 rounded-lg hover:bg-base-200 text-base-content/60 cursor-pointer"
                title="Next Year"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Legend Callouts */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex flex-wrap items-center gap-4">
          <span className="inline-flex items-center gap-1.5 text-base-content/70 font-medium">
            <span className="w-2 h-2 rounded-full bg-emerald-500" />
            Highest:
            <strong className="text-base-content tabular-nums">
              {peakIdx >= 0 && bars[peakIdx]?.value > 0
                ? `${bars[peakIdx].label} (${formatCompactCurrency(bars[peakIdx].value)})`
                : "—"}
            </strong>
          </span>
          <span className="inline-flex items-center gap-1.5 text-base-content/70 font-medium">
            <span className="w-2 h-2 rounded-full bg-amber-500" />
            Lowest Active:
            <strong className="text-base-content tabular-nums">
              {lowIdx >= 0 && bars[lowIdx]
                ? `${bars[lowIdx].label} (${formatCompactCurrency(bars[lowIdx].value)})`
                : "—"}
            </strong>
          </span>
        </div>

        {activeBar && (
          <div className="px-3 py-1 rounded-xl bg-neutral text-neutral-content text-[11px] font-semibold flex items-center gap-3 shadow-sm tabular-nums">
            <span className="font-bold">{activeBar.fullLabel}</span>
            <span className="text-emerald-400 font-extrabold">
              {formatCurrency(activeBar.value, false)}
            </span>
            <span className="opacity-75">{formatQty(activeBar.invoices)} bills</span>
          </div>
        )}
      </div>

      {/* Diagonal-Hatched Capsule Bar Chart */}
      <div className="mt-5 relative">
        {bars.length === 0 || headlineTotal === 0 ? (
          <div className="h-52 flex items-center justify-center rounded-2xl border border-dashed border-base-300 text-xs text-base-content/50">
            No sales data recorded in this view.
          </div>
        ) : (
          <div className="overflow-x-auto pb-1">
            <div className="min-w-[480px]">
              <svg viewBox="0 0 680 215" className="w-full h-52 select-none overflow-visible">
                <defs>
                  <pattern
                    id={`hatch-idle-${uid}`}
                    width="7"
                    height="7"
                    patternTransform="rotate(45 0 0)"
                    patternUnits="userSpaceOnUse"
                  >
                    <rect width="7" height="7" fill="currentColor" fillOpacity="0.04" />
                    <line
                      x1="0"
                      y1="0"
                      x2="0"
                      y2="7"
                      stroke="currentColor"
                      strokeOpacity="0.11"
                      strokeWidth="2.5"
                    />
                  </pattern>
                  <pattern
                    id={`hatch-active-${uid}`}
                    width="7"
                    height="7"
                    patternTransform="rotate(45 0 0)"
                    patternUnits="userSpaceOnUse"
                  >
                    <rect width="7" height="7" className="fill-primary" fillOpacity="0.92" />
                    <line
                      x1="0"
                      y1="0"
                      x2="0"
                      y2="7"
                      stroke="#ffffff"
                      strokeOpacity="0.18"
                      strokeWidth="2.5"
                    />
                  </pattern>
                </defs>

                {/* Horizontal faint grid lines + Y-axis labels */}
                {[0, 0.33, 0.66, 1].map((t) => {
                  const y = 175 - t * 150;
                  return (
                    <g key={t}>
                      <line
                        x1="48"
                        y1={y}
                        x2="672"
                        y2={y}
                        stroke="currentColor"
                        strokeOpacity="0.08"
                        strokeDasharray={t === 0 ? undefined : "3 4"}
                      />
                      <text
                        x="42"
                        y={y + 4}
                        textAnchor="end"
                        className="fill-base-content/45 text-[10px] font-semibold tabular-nums"
                      >
                        {t === 0 ? "0" : formatCompactCurrency(maxVal * t)}
                      </text>
                    </g>
                  );
                })}

                {bars.map((b, i) => {
                  const colW = 620 / bars.length;
                  const barW = Math.min(34, Math.max(16, colW * 0.64));
                  const cx = 52 + i * colW + colW / 2;
                  const x = cx - barW / 2;
                  const isHighlighted = highlightedIdx === i;
                  const fillH = Math.max(b.value > 0 ? 16 : 6, (b.value / maxVal) * 150);
                  const y = 175 - fillH;

                  return (
                    <g
                      key={b.key}
                      className="cursor-pointer"
                      onMouseEnter={() => setActiveIdx(i)}
                      onMouseLeave={() => setActiveIdx(null)}
                      onClick={() => setActiveIdx(i === activeIdx ? null : i)}
                    >
                      {/* Full Capsule Ghost Track (inspired by Ref 3) */}
                      <rect
                        x={x}
                        y="25"
                        width={barW}
                        height="150"
                        rx={Math.min(12, barW / 2)}
                        fill={`url(#hatch-idle-${uid})`}
                      />
                      {/* Actual Proportional Value Capsule */}
                      <rect
                        x={x}
                        y={y}
                        width={barW}
                        height={fillH}
                        rx={Math.min(12, barW / 2)}
                        fill={
                          isHighlighted
                            ? `url(#hatch-active-${uid})`
                            : "currentColor"
                        }
                        fillOpacity={isHighlighted ? 1 : b.value > 0 ? 0.16 : 0.05}
                        className="transition-all duration-200"
                      />

                      {/* Peak/Hover Delta Pill inside bar */}
                      {b.delta !== null && b.delta !== 0 && isHighlighted && (
                        <g transform={`translate(${cx}, ${Math.max(38, y + fillH / 2)})`}>
                          <rect
                            x="-17"
                            y="-9"
                            width="34"
                            height="18"
                            rx="9"
                            className={b.delta >= 0 ? "fill-emerald-500" : "fill-rose-500"}
                          />
                          <text
                            x="0"
                            y="3"
                            textAnchor="middle"
                            className="fill-white text-[9px] font-extrabold tabular-nums"
                          >
                            {b.delta > 0 ? `+${Math.round(b.delta)}%` : `${Math.round(b.delta)}%`}
                          </text>
                        </g>
                      )}

                      <text
                        x={cx}
                        y="196"
                        textAnchor="middle"
                        className={`text-[10.5px] font-semibold transition-colors ${
                          isHighlighted ? "fill-base-content font-bold" : "fill-base-content/55"
                        }`}
                      >
                        {b.label}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
