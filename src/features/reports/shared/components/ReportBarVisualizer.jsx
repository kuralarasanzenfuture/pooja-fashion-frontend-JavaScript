import { useId, useMemo, useState } from "react";
import { Activity, BarChart3 } from "lucide-react";
import { computeNiceAxisMax } from "../../../dashboard/utils/chartMath.js";
import { buildNormalizedChartSeries, pickAxisTickIndices } from "../utils/reportChartSeries.js";
import { formatCompactCurrency, formatCurrency, formatQty } from "../utils/reportFormatters.js";

const SVG_WIDTH = 860;
const SVG_HEIGHT = 300;
const PAD = { top: 74, right: 34, bottom: 34, left: 64 };

const MONTHLY_PRESETS = [
  { id: "6M", label: "6M" },
  { id: "1Y", label: "1Y" },
];

const DAILY_PRESETS = [
  { id: "7D", label: "7D" },
  { id: "14D", label: "14D" },
  { id: "1M", label: "1M" },
  { id: "Month", label: "Month" },
  { id: "All", label: "All" },
];

function computeChartGeometry(items) {
  const plotW = SVG_WIDTH - PAD.left - PAD.right;
  const plotH = SVG_HEIGHT - PAD.top - PAD.bottom;
  const baselineY = PAD.top + plotH;

  const rawMax = Math.max(0, ...items.map((d) => Number(d.value || 0)));
  const niceMax = computeNiceAxisMax(rawMax || 1000);

  const count = items.length;
  const stepX = count > 1 ? plotW / (count - 1) : 0;
  const colW = count > 0 ? plotW / count : plotW;

  const points = items.map((item, idx) => {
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
    label: t === 0 ? "0" : formatCompactCurrency(niceMax * t),
  }));

  return { plotW, plotH, baselineY, colW, points, yTicks };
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
  const cmds = points.map(
    (p, i) => `${i === 0 ? "M" : "L"} ${p.x.toFixed(2)} ${p.y.toFixed(2)}`
  );
  const linePath = cmds.join(" ");
  const first = points[0];
  const last = points[points.length - 1];
  const areaPath = `${linePath} L ${last.x.toFixed(2)} ${baselineY.toFixed(2)} L ${first.x.toFixed(
    2
  )} ${baselineY.toFixed(2)} Z`;
  return { linePath, areaPath };
}

/**
 * Theme-matched interactive time-series area chart & capsule bar visualizer for ERP reports.
 * Normalizes monthly (Jan-Dec) and daily timelines chronologically while keeping table rows pure.
 */
export default function ReportBarVisualizer({
  title,
  kind = "categorical",
  metricLabel = "Value",
  rows = [],
  labelKey,
  valueKey,
  year,
  fromDate,
  toDate,
}) {
  const uid = useId().replace(/:/g, "");
  const [hoveredIdx, setHoveredIdx] = useState(null);

  const hasCustomFilterDates = Boolean(fromDate || toDate);
  const scopeKey = `${kind}|${fromDate || ""}|${toDate || ""}|${year || ""}`;

  const defaultPreset =
    kind === "monthly" ? "1Y" : kind === "daily" ? (hasCustomFilterDates ? "custom" : "1M") : "";
  const [rangeSelection, setRangeSelection] = useState({ scopeKey: "", preset: "" });
  const activePreset =
    rangeSelection.scopeKey === scopeKey && rangeSelection.preset
      ? rangeSelection.preset
      : defaultPreset;

  const defaultMode = kind === "categorical" ? "bars" : "area";
  const [modeSelection, setModeSelection] = useState({ kind: "", mode: "" });
  const chartMode =
    modeSelection.kind === kind && modeSelection.mode ? modeSelection.mode : defaultMode;

  const { items, periodCaption } = useMemo(
    () =>
      buildNormalizedChartSeries({
        kind,
        rows,
        labelKey,
        valueKey,
        year,
        fromDate,
        toDate,
        preset: activePreset,
      }),
    [kind, rows, labelKey, valueKey, year, fromDate, toDate, activePreset]
  );

  const { plotH, baselineY, colW, points, yTicks } = useMemo(
    () => computeChartGeometry(items),
    [items]
  );

  const { linePath, areaPath } = useMemo(
    () => buildLinearPaths(points, baselineY),
    [points, baselineY]
  );

  // Pick a sensible idle spotlight point (latest positive data point) so the chart immediately feels alive
  const defaultFocusIdx = useMemo(() => {
    if (!points.length) return null;
    for (let i = points.length - 1; i >= 0; i -= 1) {
      if (points[i].value > 0) return i;
    }
    return points.length - 1;
  }, [points]);

  const activeIdx =
    hoveredIdx !== null && hoveredIdx >= 0 && hoveredIdx < points.length
      ? hoveredIdx
      : defaultFocusIdx;
  const activePoint = activeIdx !== null ? points[activeIdx] : null;

  const xTickIndices = useMemo(() => {
    if (kind === "monthly") return points.map((_, i) => i);
    const maxTicks = points.length <= 14 ? points.length : 7;
    return pickAxisTickIndices(points.length, maxTicks);
  }, [kind, points]);

  const presets =
    kind === "monthly"
      ? MONTHLY_PRESETS
      : kind === "daily"
      ? [
          ...(hasCustomFilterDates ? [{ id: "custom", label: "Range" }] : []),
          ...DAILY_PRESETS,
        ]
      : [];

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

  if (items.length === 0) return null;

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

  const tooltipTransformClass = isNearLeft || isNearRight ? "-translate-y-full" : "-translate-x-1/2 -translate-y-full";

  return (
    <div className="rounded-3xl border border-base-300/90 bg-base-100 p-4 sm:p-5 shadow-2xs space-y-2">
      {/* Header Row with Title, Scope Subtitle, Timeframe Pills & Area/Bar Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
            <Activity className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-sm font-bold text-base-content truncate">{title}</h3>
              {kind === "monthly" && (year || periodCaption) && (
                <span className="px-2 py-0.5 rounded-lg bg-primary/10 text-primary text-[11px] font-bold tabular-nums">
                  {year || periodCaption}
                </span>
              )}
            </div>
            {periodCaption && (
              <p className="text-[11px] font-medium text-base-content/55 truncate mt-0.5">
                {periodCaption}
              </p>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {presets.length > 0 && (
            <div className="inline-flex items-center gap-0.5 rounded-xl bg-base-200/75 border border-base-300/70 p-0.5">
              {presets.map((p) => {
                const isSelected = activePreset === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      setHoveredIdx(null);
                      setRangeSelection({ scopeKey, preset: p.id });
                    }}
                    className={`px-2.5 py-1 rounded-[10px] text-[11px] font-bold transition-all cursor-pointer tabular-nums ${
                      isSelected
                        ? "bg-primary text-primary-content shadow-xs"
                        : "text-base-content/60 hover:text-base-content hover:bg-base-100/70"
                    }`}
                  >
                    {p.label}
                  </button>
                );
              })}
            </div>
          )}

          <div className="inline-flex items-center gap-0.5 rounded-xl bg-base-200/75 border border-base-300/70 p-0.5">
            <button
              type="button"
              onClick={() => setModeSelection({ kind, mode: "area" })}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-[10px] text-[11px] font-bold transition-all cursor-pointer ${
                chartMode === "area"
                  ? "bg-base-100 text-primary shadow-xs"
                  : "text-base-content/55 hover:text-base-content"
              }`}
              title="Area curve chart"
            >
              <Activity className="w-3 h-3" />
              <span>Area</span>
            </button>
            <button
              type="button"
              onClick={() => setModeSelection({ kind, mode: "bars" })}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-[10px] text-[11px] font-bold transition-all cursor-pointer ${
                chartMode === "bars"
                  ? "bg-base-100 text-primary shadow-xs"
                  : "text-base-content/55 hover:text-base-content"
              }`}
              title="Hatched bar chart"
            >
              <BarChart3 className="w-3 h-3" />
              <span>Bars</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Chart Plot */}
      <div className="overflow-x-auto">
        <div className="relative min-w-[540px]">
          {/* Floating Tooltip Bubble with Pointer Caret */}
          {activePoint && (
            <div
              style={tooltipStyle}
              className={`pointer-events-none absolute ${tooltipTransformClass} -mt-3.5 z-20 transition-all duration-100 ease-out`}
            >
              <div className="relative rounded-xl bg-neutral text-neutral-content px-3 py-1.5 shadow-lg border border-neutral-content/10 whitespace-nowrap">
                <div className="flex items-center gap-1.5 text-xs font-semibold tabular-nums">
                  <span className="text-neutral-content/75">{metricLabel}:</span>
                  <span className="font-extrabold text-neutral-content">
                    {formatCurrency(activePoint.value, false)}
                  </span>
                </div>
                <div className="flex items-center gap-2 text-[10px] font-medium text-neutral-content/65 tabular-nums mt-0.5">
                  <span>{activePoint.fullLabel}</span>
                  {activePoint.bills !== null && activePoint.bills > 0 && (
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
              <linearGradient id={`rep-area-grad-${uid}`} x1="0" y1="0" x2="0" y2="1">
                <stop
                  offset="0%"
                  stopColor="var(--color-primary, #4f46e5)"
                  stopOpacity="0.26"
                />
                <stop
                  offset="75%"
                  stopColor="var(--color-primary, #4f46e5)"
                  stopOpacity="0.06"
                />
                <stop
                  offset="100%"
                  stopColor="var(--color-primary, #4f46e5)"
                  stopOpacity="0.0"
                />
              </linearGradient>

              <pattern
                id={`rep-hatch-idle-${uid}`}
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
                id={`rep-hatch-active-${uid}`}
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

            {/* Horizontal Gridlines & Y-Axis Ticks */}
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
                {/* Filled Primary Area & Line Curve */}
                {areaPath && <path d={areaPath} fill={`url(#rep-area-grad-${uid})`} />}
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

                {/* Subtle markers on active-value months/days when series is compact */}
                {points.length <= 14 &&
                  points.map((p) => {
                    if (p.idx === activeIdx || p.value <= 0) return null;
                    return (
                      <circle
                        key={`dot-${p.key}`}
                        cx={p.x}
                        cy={p.y}
                        r="3.2"
                        fill="var(--color-base-100, #ffffff)"
                        stroke="var(--color-primary, #4f46e5)"
                        strokeWidth="2"
                      />
                    );
                  })}

                {/* Active Crosshairs + Glowing Concentric Ring Dot */}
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
                      fillOpacity="0.16"
                      stroke="var(--color-primary, #4f46e5)"
                      strokeOpacity="0.35"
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

                {/* X-Axis Tick Labels */}
                {xTickIndices.map((idx) => {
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
                {/* Hatched Capsule Bar View */}
                {points.map((p) => {
                  const barW = Math.min(34, Math.max(8, colW * 0.56));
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
                        fill={`url(#rep-hatch-idle-${uid})`}
                      />
                      <rect
                        x={x}
                        y={p.barTopY}
                        width={barW}
                        height={p.barH}
                        rx={Math.min(10, barW / 2)}
                        fill={
                          isHover
                            ? `url(#rep-hatch-active-${uid})`
                            : "var(--color-primary, #4f46e5)"
                        }
                        fillOpacity={isHover ? 1 : 0.25}
                        className="transition-all duration-150"
                      />
                    </g>
                  );
                })}

                {/* X-Axis Labels aligned cleanly beneath bar columns */}
                {xTickIndices.map((idx) => {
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
