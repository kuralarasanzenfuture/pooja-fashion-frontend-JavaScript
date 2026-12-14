import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  TrendingUp,
  ChevronLeft,
  ChevronRight,
  ArrowUp,
  ArrowDown,
  Loader2,
} from "lucide-react";
import { ROUTES } from "../../../constants/routes.js";
import {
  formatCompactCurrency,
  formatCurrency,
  formatQty,
} from "../../pos/utils/posHelper.js";
import { buildSmoothLinePath, computeNiceAxisMax } from "../utils/chartMath.js";

export default function MonthlyComparisonChart({
  comparison = {},
  year,
  onYearChange,
  loading = false,
}) {
  const navigate = useNavigate();
  const [hoveredIdx, setHoveredIdx] = useState(null);

  const selectedYear = Number(comparison?.year || year || new Date().getFullYear());
  const prevYear = Number(comparison?.previous_year || selectedYear - 1);
  const series = useMemo(
    () => (Array.isArray(comparison?.series) ? comparison.series : []),
    [comparison]
  );

  const totalCurrent = Number(comparison?.total_current_year ?? 0);
  const growthPct = Number(comparison?.yearly_growth_percentage || 0);
  const isUp = growthPct >= 0;

  const width = 560;
  const height = 220;
  const pad = { top: 18, right: 54, bottom: 28, left: 14 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;
  const baselineY = pad.top + plotH;

  const maxVal = useMemo(() => {
    let peak = 0;
    for (const m of series) {
      peak = Math.max(peak, Number(m.current_year_sales || 0), Number(m.previous_year_sales || 0));
    }
    return computeNiceAxisMax(peak);
  }, [series]);

  const { currPts, prevPts } = useMemo(() => {
    const n = series.length;
    if (n === 0) return { currPts: [], prevPts: [] };
    const curr = [];
    const prev = [];
    series.forEach((m, i) => {
      const x = n === 1 ? pad.left + plotW / 2 : pad.left + (i / (n - 1)) * plotW;
      const cy = pad.top + plotH - (Math.max(0, Number(m.current_year_sales || 0)) / maxVal) * plotH;
      const py = pad.top + plotH - (Math.max(0, Number(m.previous_year_sales || 0)) / maxVal) * plotH;
      curr.push({ x, y: cy, ...m, idx: i });
      prev.push({ x, y: py, ...m, idx: i });
    });
    return { currPts: curr, prevPts: prev };
  }, [series, maxVal, pad.left, pad.top, plotW, plotH]);

  const currPath = useMemo(
    () => buildSmoothLinePath(currPts, pad.top, baselineY),
    [currPts, pad.top, baselineY]
  );
  const prevPath = useMemo(
    () => buildSmoothLinePath(prevPts, pad.top, baselineY),
    [prevPts, pad.top, baselineY]
  );

  const yTicks = useMemo(
    () =>
      [0, 0.33, 0.66, 1].map((t) => ({
        ratio: t,
        y: pad.top + plotH - t * plotH,
        label: t === 0 ? "0" : formatCompactCurrency(maxVal * t),
      })),
    [maxVal, pad.top, plotH]
  );

  const activePoint = hoveredIdx !== null ? currPts[hoveredIdx] || null : null;
  const colW = currPts.length > 1 ? plotW / currPts.length : plotW;

  return (
    <div className="bg-base-100 rounded-3xl border border-base-300/80 shadow-[0_1px_3px_rgba(15,23,42,0.03),0_12px_32px_-16px_rgba(15,23,42,0.08)] p-6 flex flex-col justify-between h-full">
      <div>
        {/* Card Header matching Image 2 Total Sales comparison card */}
        <div className="flex items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-base-content/75">
            <TrendingUp className="w-4 h-4 text-base-content/55" />
            <span>Annual Sales Comparison</span>
            {loading && <Loader2 className="w-3.5 h-3.5 animate-spin text-violet-600" />}
          </div>

          <div className="flex items-center gap-1.5">
            {onYearChange && (
              <div className="inline-flex items-center gap-0.5 rounded-lg border border-base-300 bg-base-100 px-1 py-0.5 text-xs">
                <button
                  type="button"
                  onClick={() => onYearChange(selectedYear - 1)}
                  className="p-0.5 rounded hover:bg-base-200 text-base-content/60 cursor-pointer"
                  title="Previous Year"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                </button>
                <span className="px-1.5 font-bold tabular-nums">{selectedYear}</span>
                <button
                  type="button"
                  onClick={() => onYearChange(selectedYear + 1)}
                  className="p-0.5 rounded hover:bg-base-200 text-base-content/60 cursor-pointer"
                  title="Next Year"
                >
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
            <button
              type="button"
              onClick={() => navigate(ROUTES.SALES_ALL)}
              className="p-1 rounded-lg hover:bg-base-200 text-base-content/55 cursor-pointer"
              title="View Sales History"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Big Headline + Right Growth */}
        <div className="flex items-baseline justify-between gap-3">
          <div className="text-3xl font-bold tracking-tight text-base-content font-display tabular-nums">
            {formatCurrency(totalCurrent, false)}
          </div>
          <span
            className={`inline-flex items-center gap-0.5 text-base font-bold tabular-nums ${
              isUp ? "text-emerald-600" : "text-rose-500"
            }`}
          >
            {isUp ? <ArrowUp className="w-4 h-4" /> : <ArrowDown className="w-4 h-4" />}
            {Math.abs(growthPct)}%
          </span>
        </div>

        <div className="mt-2.5">
          <span className="text-xs font-semibold text-base-content border-b border-dotted border-base-content/35 pb-0.5">
            Sales Over Time
          </span>
        </div>
      </div>

      {/* Smooth Purple vs Dashed Comparison Curve */}
      <div className="relative mt-4">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-52 overflow-visible select-none"
          onMouseLeave={() => setHoveredIdx(null)}
        >
          {/* Dotted Gridlines + Right-Aligned Y-Axis */}
          {yTicks.map((t, i) => (
            <g key={i}>
              <line
                x1={pad.left}
                y1={t.y}
                x2={width - pad.right}
                y2={t.y}
                stroke="currentColor"
                strokeOpacity={t.ratio === 0 ? 0.14 : 0.12}
                strokeDasharray={t.ratio === 0 ? undefined : "1 6"}
                strokeLinecap="round"
              />
              <text
                x={width - pad.right + 10}
                y={t.y + 3.5}
                textAnchor="start"
                className="fill-base-content/45 text-[10px] font-medium tabular-nums"
              >
                {t.label}
              </text>
            </g>
          ))}

          {/* Previous Year Dashed Curve */}
          <path
            d={prevPath}
            fill="none"
            stroke="#a78bfa"
            strokeOpacity="0.65"
            strokeWidth="1.75"
            strokeDasharray="3 4"
            strokeLinecap="round"
          />

          {/* Current Year Solid Violet Curve */}
          <path
            d={currPath}
            fill="none"
            stroke="#6d28d9"
            strokeWidth="2.25"
            strokeLinecap="round"
          />

          {/* Month Labels */}
          {currPts.map((p) => (
            <text
              key={`ml-${p.month}`}
              x={p.x}
              y={height - 6}
              textAnchor="middle"
              className={`text-[10px] font-medium ${
                hoveredIdx === p.idx ? "fill-violet-700 font-bold" : "fill-base-content/50"
              }`}
            >
              {p.month_label}
            </text>
          ))}

          {/* Hover Marker */}
          {activePoint && (
            <g>
              <line
                x1={activePoint.x}
                y1={pad.top}
                x2={activePoint.x}
                y2={baselineY}
                stroke="#6d28d9"
                strokeOpacity="0.25"
                strokeWidth="1.25"
              />
              <circle
                cx={activePoint.x}
                cy={activePoint.y}
                r="8"
                fill="#6d28d9"
                fillOpacity="0.16"
              />
              <circle
                cx={activePoint.x}
                cy={activePoint.y}
                r="3.5"
                fill="#ffffff"
                stroke="#6d28d9"
                strokeWidth="2"
              />
            </g>
          )}

          {/* Hit Columns */}
          {currPts.map((p) => (
            <rect
              key={`hc-${p.idx}`}
              x={Math.max(pad.left, p.x - colW / 2)}
              y={pad.top}
              width={Math.max(10, colW)}
              height={plotH + 14}
              fill="transparent"
              className="cursor-crosshair"
              onMouseEnter={() => setHoveredIdx(p.idx)}
            />
          ))}
        </svg>

        {activePoint && (
          <div
            style={{
              left: `${Math.min(Math.max((activePoint.x / width) * 100, 18), 80)}%`,
            }}
            className="pointer-events-none absolute top-0 -translate-x-1/2 z-20 min-w-[175px] rounded-xl bg-zinc-900 text-white shadow-xl px-3 py-2 text-[11px] space-y-0.5"
          >
            <div className="flex justify-between text-zinc-400 border-b border-white/10 pb-1">
              <span className="font-semibold text-white">{activePoint.month_label}</span>
              <span>{formatQty(activePoint.invoice_count)} bills</span>
            </div>
            <div className="flex justify-between gap-3 pt-0.5 tabular-nums font-bold text-violet-300">
              <span>{selectedYear}:</span>
              <span>{formatCurrency(activePoint.current_year_sales)}</span>
            </div>
            <div className="flex justify-between gap-3 tabular-nums text-zinc-300">
              <span>{prevYear}:</span>
              <span>{formatCurrency(activePoint.previous_year_sales)}</span>
            </div>
          </div>
        )}

        {/* Centered Minimal Legend */}
        <div className="mt-2 flex items-center justify-center gap-6 text-[11px] font-medium text-base-content/60">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3.5 h-0.5 bg-violet-700 inline-block rounded-full" />
            Jan – Dec {selectedYear}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3.5 border-t-2 border-dotted border-violet-400 inline-block" />
            Jan – Dec {prevYear}
          </span>
        </div>
      </div>
    </div>
  );
}
