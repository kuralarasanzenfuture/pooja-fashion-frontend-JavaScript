import { useMemo, useState } from "react";
import { BarChart2 } from "lucide-react";
import { computeNiceAxisMax } from "../../../../dashboard/utils/chartMath.js";
import { formatCompactCurrency, formatCurrency, formatPercent } from "../../utils/analyticsFormatters.js";

const SVG_W = 840;
const SVG_H = 290;
const PAD = { top: 56, right: 54, bottom: 40, left: 62 };

const CLASS_FILL = {
  A: "var(--color-primary, #4f46e5)",
  B: "#f59e0b",
  C: "#64748b",
};

/**
 * Dual-axis Pareto Combination Chart pairing ABC revenue bars with an overlaid cumulative % S-curve.
 */
export default function ParetoComboChart({ items = [], title = "Pareto 80/20 Revenue Curve" }) {
  const [hoveredIdx, setHoveredIdx] = useState(null);

  const slice = useMemo(() => (Array.isArray(items) ? items : []).slice(0, 12), [items]);

  const geometry = useMemo(() => {
    const plotW = SVG_W - PAD.left - PAD.right;
    const plotH = SVG_H - PAD.top - PAD.bottom;
    const baseY = PAD.top + plotH;
    const peak = Math.max(0, ...slice.map((i) => Math.max(0, Number(i.net_revenue || 0))));
    const niceMax = computeNiceAxisMax(peak || 1000);
    const colW = slice.length > 0 ? plotW / slice.length : plotW;

    const points = slice.map((item, idx) => {
      const rev = Math.max(0, Number(item.net_revenue || 0));
      const cum = Math.max(0, Math.min(100, Number(item.cumulative_share_pct || 0)));
      const cx = PAD.left + idx * colW + colW / 2;
      const barH = Math.max(rev > 0 ? 8 : 2, (rev / niceMax) * plotH);
      const barY = baseY - barH;
      const lineY = baseY - (cum / 100) * plotH;
      return {
        ...item,
        idx,
        cx,
        barY,
        barH,
        lineY,
        cum,
        rev,
      };
    });

    const linePath =
      points.length > 1
        ? points.map((p, i) => `${i === 0 ? "M" : "L"} ${p.cx.toFixed(2)} ${p.lineY.toFixed(2)}`).join(" ")
        : "";

    const y80 = baseY - 0.8 * plotH;
    const y95 = baseY - 0.95 * plotH;

    return { plotW, plotH, baseY, niceMax, colW, points, linePath, y80, y95 };
  }, [slice]);

  const active = hoveredIdx !== null ? geometry.points[hoveredIdx] : null;

  return (
    <div className="rounded-3xl border border-base-300/90 bg-base-100 p-5 shadow-2xs space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
            <BarChart2 className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-base-content">{title}</h3>
            <p className="text-[11px] text-base-content/55">
              Bars = Net Revenue by SKU • Curve = Cumulative % (80% A / 95% B cutoff)
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-[11px] font-bold">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-primary" /> Class A
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-amber-500" /> Class B
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-slate-500" /> Class C
          </span>
          <span className="inline-flex items-center gap-1.5 text-emerald-600">
            <span className="w-3 border-t-2 border-emerald-500" /> Cum %
          </span>
        </div>
      </div>

      {geometry.points.length === 0 ? (
        <div className="h-52 flex items-center justify-center text-xs text-base-content/50 border border-dashed border-base-300 rounded-2xl">
          No ABC revenue items recorded in this window.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <div className="relative min-w-[540px]">
            {active && (
              <div className="mb-2 px-3 py-1.5 rounded-xl bg-neutral text-neutral-content text-xs font-bold inline-flex items-center gap-3 tabular-nums">
                <span className="truncate max-w-[200px]">{active.product_name}</span>
                <span className="text-primary-content">{formatCurrency(active.rev, false)}</span>
                <span className="text-emerald-300">Cum {formatPercent(active.cum)}</span>
                <span className="px-1.5 py-0.5 rounded bg-white/15 text-[10px]">
                  Class {active.abc_class}
                </span>
              </div>
            )}

            <svg viewBox={`0 0 ${SVG_W} ${SVG_H}`} className="w-full h-60 sm:h-68 select-none overflow-visible">
              {/* Left Y grid */}
              {[0, 0.5, 1].map((t) => {
                const y = geometry.baseY - t * geometry.plotH;
                return (
                  <g key={t}>
                    <line
                      x1={PAD.left}
                      y1={y}
                      x2={SVG_W - PAD.right}
                      y2={y}
                      stroke="currentColor"
                      strokeOpacity={t === 0 ? 0.14 : 0.08}
                      strokeDasharray={t === 0 ? undefined : "3 4"}
                    />
                    <text
                      x={PAD.left - 8}
                      y={y + 4}
                      textAnchor="end"
                      className="fill-base-content/50 text-[10.5px] font-semibold tabular-nums"
                    >
                      {t === 0 ? "0" : formatCompactCurrency(geometry.niceMax * t)}
                    </text>
                  </g>
                );
              })}

              {/* 80% / 95% Reference Cutoffs */}
              <line
                x1={PAD.left}
                y1={geometry.y80}
                x2={SVG_W - PAD.right}
                y2={geometry.y80}
                stroke="#10b981"
                strokeOpacity="0.45"
                strokeDasharray="4 4"
              />
              <text x={SVG_W - PAD.right + 6} y={geometry.y80 + 3} className="fill-emerald-600 text-[10px] font-bold">
                80%
              </text>
              <text x={SVG_W - PAD.right + 6} y={PAD.top + 4} className="fill-base-content/50 text-[10px] font-bold">
                100%
              </text>

              {/* Class-Colored Bars */}
              {geometry.points.map((p) => {
                const barW = Math.min(34, Math.max(10, geometry.colW * 0.54));
                const isHover = hoveredIdx === p.idx;
                const fill = CLASS_FILL[p.abc_class] || CLASS_FILL.C;
                const shortName =
                  String(p.product_code || p.product_name || "").slice(0, 9);
                return (
                  <g
                    key={p.product_id || p.idx}
                    className="cursor-pointer"
                    onMouseEnter={() => setHoveredIdx(p.idx)}
                    onMouseLeave={() => setHoveredIdx(null)}
                  >
                    <rect
                      x={p.cx - barW / 2}
                      y={p.barY}
                      width={barW}
                      height={p.barH}
                      rx={Math.min(7, barW / 2)}
                      fill={fill}
                      fillOpacity={isHover ? 0.98 : 0.72}
                    />
                    <text
                      x={p.cx}
                      y={SVG_H - 12}
                      textAnchor="middle"
                      className="fill-base-content/60 text-[10px] font-mono font-semibold"
                    >
                      {shortName}
                    </text>
                  </g>
                );
              })}

              {/* Cumulative Curve Overlay */}
              {geometry.linePath && (
                <path
                  d={geometry.linePath}
                  fill="none"
                  stroke="#10b981"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              )}

              {geometry.points.map((p) => (
                <circle
                  key={`c-${p.idx}`}
                  cx={p.cx}
                  cy={p.lineY}
                  r={hoveredIdx === p.idx ? 5.5 : 3.5}
                  fill="#10b981"
                  stroke="var(--color-base-100, #fff)"
                  strokeWidth="2"
                  className="pointer-events-none"
                />
              ))}
            </svg>
          </div>
        </div>
      )}
    </div>
  );
}
