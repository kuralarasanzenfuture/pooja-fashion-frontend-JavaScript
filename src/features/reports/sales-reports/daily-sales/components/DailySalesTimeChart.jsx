import { useId, useMemo, useState } from "react";
import { Activity, BarChart3, Clock } from "lucide-react";
import { computeNiceAxisMax } from "../../../../dashboard/utils/chartMath.js";
import { buildDailySalesTimeSeries } from "../utils/dailySalesTimeSeries.js";
import {
  formatCompactCurrency,
  formatCurrency,
  formatQty,
} from "../../../shared/utils/reportFormatters.js";

const SVG_WIDTH = 860;
const SVG_HEIGHT = 300;
const PAD = { top: 74, right: 34, bottom: 34, left: 64 };

const TIMEFRAMES = [
  { id: "1H", label: "1H" },
  { id: "1D", label: "1D" },
  { id: "1W", label: "1W" },
  { id: "1M", label: "1M" },
  { id: "1Y", label: "1Y" },
  { id: "All", label: "All" },
];

const METRICS = [
  { id: "net_sales", label: "Net" },
  { id: "gross_sales", label: "Gross" },
  { id: "invoice_count", label: "Bills" },
];

function computePlotGeometry(pointsInput, isCountMetric) {
  const plotW = SVG_WIDTH - PAD.left - PAD.right;
  const plotH = SVG_HEIGHT - PAD.top - PAD.bottom;
  const baselineY = PAD.top + plotH;

  const rawMax = Math.max(0, ...pointsInput.map((d) => Number(d.value || 0)));
  const niceMax = isCountMetric
    ? Math.max(4, Math.ceil((rawMax || 4) * 1.25 / 4) * 4)
    : computeNiceAxisMax(rawMax || 1000);

  const count = pointsInput.length;
  const stepX = count > 1 ? plotW / (count - 1) : 0;
  const colW = count > 0 ? plotW / count : plotW;

  const points = pointsInput.map((item, idx) => {
    const val = Math.max(0, Number(item.value || 0));
    const ratio = niceMax > 0 ? val / niceMax : 0;
    const x = count === 1 ? PAD.left + plotW / 2 : PAD.left + idx * stepX;
    const y = baselineY - ratio * plotH;
    const barCx = PAD.left + idx * colW + colW / 2;
    const barH = Math.max(val > 0 ? 10 : 3, ratio * plotH);
    const barTopY = baselineY - barH;
    return {
      ...item,
      idx,
      x,
      y,
      barCx,
      barH,
      barTopY,
    };
  });

  const yTicks = [0, 0.25, 0.5, 0.75, 1].map((t) => ({
    ratio: t,
    y: baselineY - t * plotH,
    label:
      t === 0
        ? "0"
        : isCountMetric
        ? formatQty(Math.round(niceMax * t))
        : formatCompactCurrency(niceMax * t),
  }));

  return { plotH, baselineY, colW, points, yTicks };
}

function buildLinearPaths(points, baselineY) {
  if (!points.length) return { linePath: "", areaPath: "" };
  if (points.length === 1) {
    const p = points[0];
    return {
      linePath: `M ${PAD.left} ${p.y.toFixed(2)} L ${(SVG_WIDTH - PAD.right).toFixed(2)} ${p.y.toFixed(2)}`,
      areaPath: `M ${PAD.left} ${p.y.toFixed(2)} L ${(SVG_WIDTH - PAD.right).toFixed(2)} ${p.y.toFixed(2)} L ${(SVG_WIDTH - PAD.right).toFixed(2)} ${baselineY.toFixed(2)} L ${PAD.left} ${baselineY.toFixed(2)} Z`,
    };
  }
  const cmds = points.map((p, i) => `${i === 0 ? "M" : "L"} ${p.x.toFixed(2)} ${p.y.toFixed(2)}`);
  const linePath = cmds.join(" ");
  const first = points[0];
  const last = points[points.length - 1];
  const areaPath = `${linePath} L ${last.x.toFixed(2)} ${baselineY.toFixed(2)} L ${first.x.toFixed(
    2
  )} ${baselineY.toFixed(2)} Z`;
  return { linePath, areaPath };
}

/**
 * Interactive time-based sales analytics chart supporting 1H, 1D (hourly 12 AM - 11 PM),
 * 1W, 1M, 1Y, and All timelines in the application's native DaisyUI theme.
 */
export default function DailySalesTimeChart({
  hourlySeries = [],
  intradayEvents = [],
  dailySeries = [],
  monthlySeries = [],
  targetDate,
  targetYear,
  fromDate,
  toDate,
  isFetching = false,
}) {
  const uid = useId().replace(/:/g, "");
  const [timeframe, setTimeframe] = useState("1D");
  const [metric, setMetric] = useState("net_sales");
  const [cumulative, setCumulative] = useState(false);
  const [chartMode, setChartMode] = useState("area");
  const [hoveredIdx, setHoveredIdx] = useState(null);

  const isCountMetric = metric === "invoice_count";

  const { points: rawPoints, tickIndices, caption } = useMemo(
    () =>
      buildDailySalesTimeSeries({
        timeframe,
        metric,
        cumulative,
        hourlySeries,
        intradayEvents,
        dailySeries,
        monthlySeries,
        targetDate,
        targetYear,
        fromDate,
        toDate,
      }),
    [
      timeframe,
      metric,
      cumulative,
      hourlySeries,
      intradayEvents,
      dailySeries,
      monthlySeries,
      targetDate,
      targetYear,
      fromDate,
      toDate,
    ]
  );

  const { plotH, baselineY, colW, points, yTicks } = useMemo(
    () => computePlotGeometry(rawPoints, isCountMetric),
    [rawPoints, isCountMetric]
  );

  const { linePath, areaPath } = useMemo(
    () => buildLinearPaths(points, baselineY),
    [points, baselineY]
  );

  const defaultFocusIdx = useMemo(() => {
    if (!points.length) return null;
    let bestIdx = points.length - 1;
    let bestVal = -Infinity;
    for (let i = 0; i < points.length; i += 1) {
      if (points[i].value > 0 && points[i].value >= bestVal) {
        bestVal = points[i].value;
        bestIdx = i;
      }
    }
    if (bestVal > 0) return bestIdx;
    return timeframe === "1D" && points.length > 12 ? 12 : Math.floor(points.length / 2);
  }, [points, timeframe]);

  const activeIdx =
    hoveredIdx !== null && hoveredIdx >= 0 && hoveredIdx < points.length
      ? hoveredIdx
      : defaultFocusIdx;
  const activePoint = activeIdx !== null ? points[activeIdx] : null;

  const handleSvgPointerMove = (e) => {
    if (!points.length) return;
    const rect = e.currentTarget.getBoundingClientRect();
    if (!rect.width) return;
    const svgX = ((e.clientX - rect.left) / rect.width) * SVG_WIDTH;
    const clampedX = Math.max(PAD.left, Math.min(SVG_WIDTH - PAD.right, svgX));
    let bestIdx = 0;
    let bestDist = Infinity;
    for (let i = 0; i < points.length; i += 1) {
      const targetX = chartMode === "bars" ? points[i].barCx : points[i].x;
      const dist = Math.abs(targetX - clampedX);
      if (dist < bestDist) {
        bestDist = dist;
        bestIdx = i;
      }
    }
    if (hoveredIdx !== bestIdx) setHoveredIdx(bestIdx);
  };

  const metricText =
    metric === "gross_sales"
      ? "Gross sales"
      : metric === "invoice_count"
      ? "Bills"
      : "Net sales";

  const activeSvgX = activePoint ? (chartMode === "bars" ? activePoint.barCx : activePoint.x) : 0;
  const activeSvgY = activePoint ? (chartMode === "bars" ? activePoint.barTopY : activePoint.y) : 0;
  const pointXPct = activePoint ? (activeSvgX / SVG_WIDTH) * 100 : 50;
  const pointYPct = activePoint ? (activeSvgY / SVG_HEIGHT) * 100 : 25;

  const isNearLeft = pointXPct < 14;
  const isNearRight = pointXPct > 84;
  const tooltipStyle = isNearLeft
    ? { left: `${Math.max(1.5, pointXPct - 2.5)}%`, top: `${pointYPct}%` }
    : isNearRight
    ? { right: `${Math.max(1, 100 - pointXPct - 2.5)}%`, top: `${pointYPct}%` }
    : { left: `${pointXPct}%`, top: `${pointYPct}%` };

  const tooltipTransformClass =
    isNearLeft || isNearRight ? "-translate-y-full" : "-translate-x-1/2 -translate-y-full";

  const formatPointValue = (val) =>
    isCountMetric ? `${formatQty(val)} bills` : formatCurrency(val, false);

  return (
    <div className="rounded-3xl border border-base-300/90 bg-base-100 p-4 sm:p-5 shadow-2xs space-y-2.5">
      {/* Header Controls matching application theme + timeframe pills */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
            <Clock className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-sm sm:text-base font-bold text-base-content truncate">
                Sales Value Over Time
              </h3>
              <span className="px-2 py-0.5 rounded-lg bg-primary/10 text-primary text-[11px] font-bold">
                {timeframe}
              </span>
              {isFetching && (
                <span className="text-[11px] font-semibold text-base-content/45">Syncing…</span>
              )}
            </div>
            {caption && (
              <p className="text-[11px] font-medium text-base-content/55 truncate mt-0.5">
                {caption}
              </p>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Metric Selector */}
          <div className="inline-flex items-center gap-0.5 rounded-xl bg-base-200/75 border border-base-300/70 p-0.5">
            {METRICS.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setMetric(m.id)}
                className={`px-2.5 py-1 rounded-[10px] text-[11px] font-bold transition-all cursor-pointer ${
                  metric === m.id
                    ? "bg-base-100 text-primary shadow-xs"
                    : "text-base-content/55 hover:text-base-content"
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>

          {/* 1H / 1D / 1W / 1M / 1Y / All Selector */}
          <div className="inline-flex items-center gap-0.5 rounded-xl bg-base-200/75 border border-base-300/70 p-0.5">
            {TIMEFRAMES.map((tf) => {
              const active = timeframe === tf.id;
              return (
                <button
                  key={tf.id}
                  type="button"
                  onClick={() => {
                    setHoveredIdx(null);
                    setTimeframe(tf.id);
                  }}
                  className={`px-2.5 py-1 rounded-[10px] text-[11px] font-bold transition-all cursor-pointer tabular-nums ${
                    active
                      ? "bg-primary text-primary-content shadow-xs"
                      : "text-base-content/60 hover:text-base-content hover:bg-base-100/70"
                  }`}
                >
                  {tf.label}
                </button>
              );
            })}
          </div>

          {/* Cumulative vs Interval & Area vs Bars */}
          <button
            type="button"
            onClick={() => setCumulative((v) => !v)}
            className={`px-2.5 py-1.5 rounded-xl border text-[11px] font-bold transition-all cursor-pointer ${
              cumulative
                ? "bg-emerald-500/12 border-emerald-500/35 text-emerald-700"
                : "bg-base-100 border-base-300 text-base-content/60 hover:text-base-content"
            }`}
            title="Toggle interval values vs cumulative running total"
          >
            {cumulative ? "Cumulative" : "Interval"}
          </button>

          <div className="inline-flex items-center gap-0.5 rounded-xl bg-base-200/75 border border-base-300/70 p-0.5">
            <button
              type="button"
              onClick={() => setChartMode("area")}
              className={`p-1.5 rounded-[9px] transition-all cursor-pointer ${
                chartMode === "area"
                  ? "bg-base-100 text-primary shadow-xs"
                  : "text-base-content/50 hover:text-base-content"
              }`}
              title="Area curve"
            >
              <Activity className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setChartMode("bars")}
              className={`p-1.5 rounded-[9px] transition-all cursor-pointer ${
                chartMode === "bars"
                  ? "bg-base-100 text-primary shadow-xs"
                  : "text-base-content/50 hover:text-base-content"
              }`}
              title="Bar columns"
            >
              <BarChart3 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Main Chart Canvas */}
      <div className="overflow-x-auto">
        <div className="relative min-w-[560px]">
          {/* Floating Caret Tooltip Pill */}
          {activePoint && (
            <div
              style={tooltipStyle}
              className={`pointer-events-none absolute ${tooltipTransformClass} -mt-3.5 z-20 transition-all duration-100 ease-out`}
            >
              <div className="relative rounded-xl bg-neutral text-neutral-content px-3 py-1.5 shadow-lg border border-neutral-content/10 whitespace-nowrap">
                <div className="flex items-center gap-1.5 text-xs font-semibold tabular-nums">
                  <span className="text-neutral-content/75">
                    {cumulative ? `Cumulative ${metricText.toLowerCase()}` : metricText}:
                  </span>
                  <span className="font-extrabold text-neutral-content">
                    {formatPointValue(activePoint.value)}
                  </span>
                </div>
                <div className="flex items-center gap-2 text-[10px] font-medium text-neutral-content/65 tabular-nums mt-0.5">
                  <span>{activePoint.fullLabel}</span>
                  {!isCountMetric && activePoint.bills > 0 && (
                    <span>• {formatQty(activePoint.bills)} bills</span>
                  )}
                </div>
                <span
                  className={`absolute -bottom-1 w-2.5 h-2.5 rotate-45 bg-neutral border-r border-b border-neutral-content/10 ${
                    isNearLeft
                      ? "left-4"
                      : isNearRight
                      ? "right-4"
                      : "left-1/2 -translate-x-1/2"
                  }`}
                />
              </div>
            </div>
          )}

          <svg
            viewBox={`0 0 ${SVG_WIDTH} ${SVG_HEIGHT}`}
            className="w-full h-64 sm:h-72 select-none overflow-visible"
            onMouseMove={handleSvgPointerMove}
            onMouseLeave={() => setHoveredIdx(null)}
          >
            <defs>
              <linearGradient id={`ds-area-grad-${uid}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--color-primary, #4f46e5)" stopOpacity="0.28" />
                <stop offset="75%" stopColor="var(--color-primary, #4f46e5)" stopOpacity="0.06" />
                <stop offset="100%" stopColor="var(--color-primary, #4f46e5)" stopOpacity="0.0" />
              </linearGradient>

              <pattern
                id={`ds-hatch-idle-${uid}`}
                width="7"
                height="7"
                patternTransform="rotate(45 0 0)"
                patternUnits="userSpaceOnUse"
              >
                <rect width="7" height="7" fill="currentColor" fillOpacity="0.035" />
                <line
                  x1="0"
                  y1="0"
                  x2="0"
                  y2="7"
                  stroke="currentColor"
                  strokeOpacity="0.09"
                  strokeWidth="2.5"
                />
              </pattern>
              <pattern
                id={`ds-hatch-active-${uid}`}
                width="7"
                height="7"
                patternTransform="rotate(45 0 0)"
                patternUnits="userSpaceOnUse"
              >
                <rect
                  width="7"
                  height="7"
                  fill="var(--color-primary, #4f46e5)"
                  fillOpacity="0.92"
                />
                <line
                  x1="0"
                  y1="0"
                  x2="0"
                  y2="7"
                  stroke="#ffffff"
                  strokeOpacity="0.2"
                  strokeWidth="2.5"
                />
              </pattern>
            </defs>

            {/* Horizontal Gridlines & Y Labels */}
            {yTicks.map((t, i) => (
              <g key={i}>
                <line
                  x1={PAD.left}
                  y1={t.y}
                  x2={SVG_WIDTH - PAD.right}
                  y2={t.y}
                  stroke="currentColor"
                  strokeOpacity={t.ratio === 0 ? 0.14 : 0.08}
                  strokeWidth="1"
                  strokeDasharray={t.ratio === 0 ? undefined : "3 4"}
                />
                <text
                  x={PAD.left - 12}
                  y={t.y + 4}
                  textAnchor="end"
                  className="fill-base-content/50 text-[11px] font-semibold tabular-nums"
                >
                  {t.label}
                </text>
              </g>
            ))}

            {chartMode === "area" ? (
              <>
                {areaPath && <path d={areaPath} fill={`url(#ds-area-grad-${uid})`} />}
                {linePath && (
                  <path
                    d={linePath}
                    fill="none"
                    stroke="var(--color-primary, #4f46e5)"
                    strokeWidth="2.25"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                )}

                {activePoint && (
                  <g>
                    <line
                      x1={PAD.left}
                      y1={activePoint.y}
                      x2={SVG_WIDTH - PAD.right}
                      y2={activePoint.y}
                      stroke="var(--color-primary, #4f46e5)"
                      strokeOpacity="0.38"
                      strokeWidth="1.2"
                      strokeDasharray="4 4"
                    />
                    <line
                      x1={activePoint.x}
                      y1={PAD.top - 4}
                      x2={activePoint.x}
                      y2={baselineY}
                      stroke="var(--color-primary, #4f46e5)"
                      strokeOpacity="0.45"
                      strokeWidth="1.2"
                      strokeDasharray="4 4"
                    />
                    <circle
                      cx={activePoint.x}
                      cy={activePoint.y}
                      r="11"
                      fill="var(--color-primary, #4f46e5)"
                      fillOpacity="0.18"
                      stroke="var(--color-primary, #4f46e5)"
                      strokeOpacity="0.38"
                      strokeWidth="1.25"
                    />
                    <circle
                      cx={activePoint.x}
                      cy={activePoint.y}
                      r="5.2"
                      fill="var(--color-primary, #4f46e5)"
                      stroke="var(--color-base-100, #ffffff)"
                      strokeWidth="2.5"
                    />
                    <circle
                      cx={activePoint.x}
                      cy={activePoint.y}
                      r="2"
                      fill="var(--color-primary-content, #ffffff)"
                    />
                  </g>
                )}

                {tickIndices.map((idx) => {
                  const p = points[idx];
                  if (!p) return null;
                  const isActive = idx === activeIdx;
                  return (
                    <text
                      key={`xt-${p.key}`}
                      x={p.x}
                      y={SVG_HEIGHT - 8}
                      textAnchor="middle"
                      className={`text-[11px] transition-colors ${
                        isActive
                          ? "fill-base-content font-extrabold"
                          : "fill-base-content/50 font-medium"
                      }`}
                    >
                      {p.shortLabel}
                    </text>
                  );
                })}
              </>
            ) : (
              <>
                {points.map((p) => {
                  const barW = Math.min(30, Math.max(8, colW * 0.56));
                  const x = p.barCx - barW / 2;
                  const isHover = activeIdx === p.idx;
                  return (
                    <g key={p.key} className="cursor-pointer">
                      <rect
                        x={x}
                        y={PAD.top}
                        width={barW}
                        height={plotH}
                        rx={Math.min(10, barW / 2)}
                        fill={`url(#ds-hatch-idle-${uid})`}
                      />
                      <rect
                        x={x}
                        y={p.barTopY}
                        width={barW}
                        height={p.barH}
                        rx={Math.min(10, barW / 2)}
                        fill={
                          isHover
                            ? `url(#ds-hatch-active-${uid})`
                            : "var(--color-primary, #4f46e5)"
                        }
                        fillOpacity={isHover ? 1 : 0.25}
                        className="transition-all duration-150"
                      />
                    </g>
                  );
                })}

                {tickIndices.map((idx) => {
                  const p = points[idx];
                  if (!p) return null;
                  const isActive = idx === activeIdx;
                  return (
                    <text
                      key={`xb-${p.key}`}
                      x={p.barCx}
                      y={SVG_HEIGHT - 8}
                      textAnchor="middle"
                      className={`text-[11px] transition-colors ${
                        isActive
                          ? "fill-base-content font-extrabold"
                          : "fill-base-content/50 font-medium"
                      }`}
                    >
                      {p.shortLabel}
                    </text>
                  );
                })}
              </>
            )}
          </svg>
        </div>
      </div>
    </div>
  );
}
