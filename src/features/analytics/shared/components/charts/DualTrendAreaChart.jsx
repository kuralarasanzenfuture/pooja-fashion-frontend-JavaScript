import { useId, useMemo, useState } from "react";
import { Activity } from "lucide-react";
import { computeNiceAxisMax } from "../../../../dashboard/utils/chartMath.js";
import {
  formatCompactCurrency,
  formatCurrency,
  formatQty,
  formatShortAnalyticsDate,
  pickXAxisIndices,
} from "../../utils/analyticsFormatters.js";

const SVG_W = 840;
const SVG_H = 290;
const PAD = { top: 68, right: 28, bottom: 34, left: 62 };

/**
 * Dual-series theme-adaptive Area & Dashed Overlay Trend Chart with crosshairs & caret tooltip.
 */
export default function DualTrendAreaChart({
  title,
  subtitle = "",
  data = [],
  labelKey = "period_start",
  primaryKey = "net_sales",
  primaryLabel = "Net Sales",
  secondaryKey = "gross_sales",
  secondaryLabel = "Gross Sales",
  secondaryColor = "#10b981",
  isCount = false,
  headerRight = null,
}) {
  const uid = useId().replace(/:/g, "");
  const [hoveredIdx, setHoveredIdx] = useState(null);

  const normalized = useMemo(
    () =>
      (Array.isArray(data) ? data : []).map((row, idx) => ({
        key: `${row?.[labelKey] ?? idx}-${idx}`,
        shortLabel: formatShortAnalyticsDate(row?.[labelKey]),
        fullLabel: formatShortAnalyticsDate(row?.[labelKey]),
        primaryVal: Math.max(0, Number(row?.[primaryKey] || 0)),
        secondaryVal: secondaryKey ? Math.max(0, Number(row?.[secondaryKey] || 0)) : null,
        metaCount: Number(row?.invoice_count || row?.active_buyers || 0),
      })),
    [data, labelKey, primaryKey, secondaryKey]
  );

  const { baselineY, points, yTicks, primaryLine, primaryArea, secondaryLine } = useMemo(() => {
    const plotW = SVG_W - PAD.left - PAD.right;
    const plotH = SVG_H - PAD.top - PAD.bottom;
    const baseY = PAD.top + plotH;

    const allVals = normalized.flatMap((d) =>
      d.secondaryVal !== null ? [d.primaryVal, d.secondaryVal] : [d.primaryVal]
    );
    const peak = Math.max(0, ...allVals);
    const niceMax = isCount ? Math.max(4, Math.ceil((peak || 4) * 1.2)) : computeNiceAxisMax(peak || 1000);
    const count = normalized.length;
    const stepX = count > 1 ? plotW / (count - 1) : 0;

    const pts = normalized.map((item, idx) => {
      const x = count === 1 ? PAD.left + plotW / 2 : PAD.left + idx * stepX;
      const y1 = baseY - (item.primaryVal / niceMax) * plotH;
      const y2 = item.secondaryVal !== null ? baseY - (item.secondaryVal / niceMax) * plotH : null;
      return { ...item, idx, x, y1, y2 };
    });

    const pLine =
      pts.length > 1
        ? pts.map((p, i) => `${i === 0 ? "M" : "L"} ${p.x.toFixed(2)} ${p.y1.toFixed(2)}`).join(" ")
        : pts.length === 1
        ? `M ${PAD.left} ${pts[0].y1.toFixed(2)} L ${(SVG_W - PAD.right).toFixed(2)} ${pts[0].y1.toFixed(2)}`
        : "";

    const pArea =
      pts.length > 1
        ? `${pLine} L ${pts[pts.length - 1].x.toFixed(2)} ${baseY.toFixed(2)} L ${pts[0].x.toFixed(
            2
          )} ${baseY.toFixed(2)} Z`
        : pts.length === 1
        ? `M ${PAD.left} ${pts[0].y1.toFixed(2)} L ${(SVG_W - PAD.right).toFixed(
            2
          )} ${pts[0].y1.toFixed(2)} L ${(SVG_W - PAD.right).toFixed(2)} ${baseY.toFixed(
            2
          )} L ${PAD.left} ${baseY.toFixed(2)} Z`
        : "";

    const sLine =
      secondaryKey && pts.length > 1
        ? pts.map((p, i) => `${i === 0 ? "M" : "L"} ${p.x.toFixed(2)} ${p.y2.toFixed(2)}`).join(" ")
        : "";

    const ticks = [0, 0.25, 0.5, 0.75, 1].map((t) => ({
      ratio: t,
      y: baseY - t * plotH,
      label:
        t === 0
          ? "0"
          : isCount
          ? formatQty(Math.round(niceMax * t))
          : formatCompactCurrency(niceMax * t),
    }));

    return { baselineY: baseY, points: pts, yTicks: ticks, primaryLine: pLine, primaryArea: pArea, secondaryLine: sLine };
  }, [normalized, secondaryKey, isCount]);

  const activeIdx =
    hoveredIdx !== null && hoveredIdx >= 0 && hoveredIdx < points.length
      ? hoveredIdx
      : points.length
      ? points.length - 1
      : null;
  const activePoint = activeIdx !== null ? points[activeIdx] : null;
  const tickIndices = useMemo(() => pickXAxisIndices(points.length, 7), [points.length]);

  const handleMouseMove = (e) => {
    if (!points.length) return;
    const rect = e.currentTarget.getBoundingClientRect();
    if (!rect.width) return;
    const svgX = ((e.clientX - rect.left) / rect.width) * SVG_W;
    let best = 0;
    let minDist = Infinity;
    for (let i = 0; i < points.length; i += 1) {
      const dist = Math.abs(points[i].x - svgX);
      if (dist < minDist) {
        minDist = dist;
        best = i;
      }
    }
    if (hoveredIdx !== best) setHoveredIdx(best);
  };

  const formatVal = (v) => (isCount ? formatQty(v) : formatCurrency(v, false));
  const xPct = activePoint ? (activePoint.x / SVG_W) * 100 : 50;
  const yPct = activePoint ? (activePoint.y1 / SVG_H) * 100 : 30;
  const isNearLeft = xPct < 15;
  const isNearRight = xPct > 84;
  const tipPos = isNearLeft
    ? { left: `${Math.max(1.5, xPct - 2)}%`, top: `${yPct}%` }
    : isNearRight
    ? { right: `${Math.max(1, 100 - xPct - 2)}%`, top: `${yPct}%` }
    : { left: `${xPct}%`, top: `${yPct}%` };

  return (
    <div className="rounded-3xl border border-base-300/90 bg-base-100 p-4 sm:p-5 shadow-2xs space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
            <Activity className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <h3 className="text-sm font-bold text-base-content truncate">{title}</h3>
            {subtitle && <p className="text-[11px] text-base-content/55 truncate">{subtitle}</p>}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-3 text-[11px] font-bold">
            <span className="inline-flex items-center gap-1.5 text-base-content">
              <span className="w-2.5 h-2.5 rounded-full bg-primary" />
              {primaryLabel}
            </span>
            {secondaryKey && (
              <span className="inline-flex items-center gap-1.5 text-base-content/70">
                <span className="w-3 border-t-2 border-dashed" style={{ borderColor: secondaryColor }} />
                {secondaryLabel}
              </span>
            )}
          </div>
          {headerRight}
        </div>
      </div>

      {points.length === 0 ? (
        <div className="h-52 flex items-center justify-center text-xs text-base-content/50 border border-dashed border-base-300 rounded-2xl">
          No trend data recorded in this period.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <div className="relative min-w-[520px]">
            {activePoint && (
              <div
                style={tipPos}
                className={`pointer-events-none absolute ${
                  isNearLeft || isNearRight ? "-translate-y-full" : "-translate-x-1/2 -translate-y-full"
                } -mt-3 z-20 transition-all duration-100`}
              >
                <div className="rounded-xl bg-neutral text-neutral-content px-3 py-1.5 shadow-lg text-[11px] whitespace-nowrap space-y-0.5 border border-neutral-content/10">
                  <div className="font-semibold text-neutral-content/70">{activePoint.fullLabel}</div>
                  <div className="font-extrabold tabular-nums">
                    {primaryLabel}: {formatVal(activePoint.primaryVal)}
                  </div>
                  {activePoint.secondaryVal !== null && (
                    <div className="text-[10px] text-emerald-300 tabular-nums">
                      {secondaryLabel}: {formatVal(activePoint.secondaryVal)}
                    </div>
                  )}
                </div>
              </div>
            )}

            <svg
              viewBox={`0 0 ${SVG_W} ${SVG_H}`}
              className="w-full h-60 sm:h-68 select-none overflow-visible"
              onMouseMove={handleMouseMove}
              onMouseLeave={() => setHoveredIdx(null)}
            >
              <defs>
                <linearGradient id={`dual-grad-${uid}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="var(--color-primary, #4f46e5)" stopOpacity="0.24" />
                  <stop offset="80%" stopColor="var(--color-primary, #4f46e5)" stopOpacity="0.04" />
                  <stop offset="100%" stopColor="var(--color-primary, #4f46e5)" stopOpacity="0" />
                </linearGradient>
              </defs>

              {yTicks.map((t, i) => (
                <g key={i}>
                  <line
                    x1={PAD.left}
                    y1={t.y}
                    x2={SVG_W - PAD.right}
                    y2={t.y}
                    stroke="currentColor"
                    strokeOpacity={t.ratio === 0 ? 0.14 : 0.08}
                    strokeDasharray={t.ratio === 0 ? undefined : "3 4"}
                  />
                  <text
                    x={PAD.left - 10}
                    y={t.y + 4}
                    textAnchor="end"
                    className="fill-base-content/50 text-[10.5px] font-semibold tabular-nums"
                  >
                    {t.label}
                  </text>
                </g>
              ))}

              {primaryArea && <path d={primaryArea} fill={`url(#dual-grad-${uid})`} />}
              {secondaryLine && (
                <path
                  d={secondaryLine}
                  fill="none"
                  stroke={secondaryColor}
                  strokeWidth="1.8"
                  strokeDasharray="5 4"
                  strokeLinecap="round"
                />
              )}
              {primaryLine && (
                <path
                  d={primaryLine}
                  fill="none"
                  stroke="var(--color-primary, #4f46e5)"
                  strokeWidth="2.3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              )}

              {activePoint && (
                <g>
                  <line
                    x1={activePoint.x}
                    y1={PAD.top - 4}
                    x2={activePoint.x}
                    y2={baselineY}
                    stroke="var(--color-primary, #4f46e5)"
                    strokeOpacity="0.4"
                    strokeDasharray="4 4"
                  />
                  {activePoint.y2 !== null && (
                    <circle
                      cx={activePoint.x}
                      cy={activePoint.y2}
                      r="4"
                      fill={secondaryColor}
                      stroke="var(--color-base-100, #fff)"
                      strokeWidth="2"
                    />
                  )}
                  <circle
                    cx={activePoint.x}
                    cy={activePoint.y1}
                    r="10"
                    fill="var(--color-primary, #4f46e5)"
                    fillOpacity="0.16"
                  />
                  <circle
                    cx={activePoint.x}
                    cy={activePoint.y1}
                    r="5"
                    fill="var(--color-primary, #4f46e5)"
                    stroke="var(--color-base-100, #fff)"
                    strokeWidth="2.3"
                  />
                </g>
              )}

              {tickIndices.map((idx) => {
                const p = points[idx];
                if (!p) return null;
                return (
                  <text
                    key={p.key}
                    x={p.x}
                    y={SVG_H - 8}
                    textAnchor="middle"
                    className={`text-[10.5px] ${
                      idx === activeIdx ? "fill-base-content font-extrabold" : "fill-base-content/50 font-medium"
                    }`}
                  >
                    {p.shortLabel}
                  </text>
                );
              })}
            </svg>
          </div>
        </div>
      )}
    </div>
  );
}
