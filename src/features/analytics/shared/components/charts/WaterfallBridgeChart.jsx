import { useMemo, useState } from "react";
import { TrendingUp } from "lucide-react";
import { computeNiceAxisMax } from "../../../../dashboard/utils/chartMath.js";
import { formatCompactCurrency, formatCurrency } from "../../utils/analyticsFormatters.js";

const SVG_W = 840;
const SVG_H = 270;
const PAD = { top: 44, right: 24, bottom: 42, left: 62 };

/**
 * Floating-step financial waterfall chart visualizing revenue deductions down to net profit.
 */
export default function WaterfallBridgeChart({
  title = "Profitability Bridge Waterfall",
  subtitle = "",
  steps = [],
}) {
  const [hovered, setHovered] = useState(null);

  const { plotH, baseY, niceMax, colW, bars } = useMemo(() => {
    const safeSteps = Array.isArray(steps) ? steps : [];
    const pw = SVG_W - PAD.left - PAD.right;
    const ph = SVG_H - PAD.top - PAD.bottom;
    const by = PAD.top + ph;

    const { items: computed } = safeSteps.reduce(
      (acc, s, idx) => {
        const val = Number(s.value || 0);
        const start = s.type === "total" ? 0 : acc.running;
        const end = s.type === "total" ? val : acc.running + val;
        return {
          running: end,
          items: [
            ...acc.items,
            {
              ...s,
              idx,
              val,
              low: Math.min(start, end),
              high: Math.max(start, end),
              runningEnd: end,
            },
          ],
        };
      },
      { running: 0, items: [] }
    );

    const peak = Math.max(100, ...computed.map((c) => c.high));
    const nm = computeNiceAxisMax(peak);
    const cw = computed.length ? pw / computed.length : pw;

    const positioned = computed.map((c) => {
      const cx = PAD.left + c.idx * cw + cw / 2;
      const topY = by - (Math.max(0, c.high) / nm) * ph;
      const bottomY = by - (Math.max(0, c.low) / nm) * ph;
      return {
        ...c,
        cx,
        topY,
        bottomY,
        height: Math.max(4, bottomY - topY),
      };
    });

    return { plotH: ph, baseY: by, niceMax: nm, colW: cw, bars: positioned };
  }, [steps]);

  const active = hovered !== null ? bars[hovered] : null;

  return (
    <div className="rounded-3xl border border-base-300/90 bg-base-100 p-5 shadow-2xs space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-emerald-500/12 text-emerald-600 flex items-center justify-center">
            <TrendingUp className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-base-content">{title}</h3>
            {subtitle && <p className="text-[11px] text-base-content/55">{subtitle}</p>}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-[11px] font-bold">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-primary" /> Totals
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-rose-500" /> Deductions
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500" /> Net Profit
          </span>
        </div>
      </div>

      {bars.length === 0 ? (
        <div className="h-44 flex items-center justify-center text-xs text-base-content/50 border border-dashed border-base-300 rounded-2xl">
          No profitability figures in this period.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <div className="min-w-[560px]">
            {active && (
              <div className="mb-2 px-3 py-1.5 rounded-xl bg-neutral text-neutral-content text-xs font-bold inline-flex items-center gap-2.5 tabular-nums">
                <span>{active.label}:</span>
                <span className={active.val < 0 ? "text-rose-300" : "text-emerald-300"}>
                  {active.val < 0
                    ? `-${formatCurrency(Math.abs(active.val), false)}`
                    : formatCurrency(active.val, false)}
                </span>
              </div>
            )}

            <svg viewBox={`0 0 ${SVG_W} ${SVG_H}`} className="w-full h-56 sm:h-64 select-none overflow-visible">
              {[0, 0.5, 1].map((t) => {
                const y = baseY - t * plotH;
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
                      {t === 0 ? "0" : formatCompactCurrency(niceMax * t)}
                    </text>
                  </g>
                );
              })}

              {bars.map((b, idx) => {
                const barW = Math.min(44, Math.max(16, colW * 0.54));
                const fill =
                  b.tone === "emerald"
                    ? "#10b981"
                    : b.val < 0
                    ? "#f43f5e"
                    : "var(--color-primary, #4f46e5)";
                const isHover = hovered === idx;

                return (
                  <g
                    key={b.key || idx}
                    className="cursor-pointer"
                    onMouseEnter={() => setHovered(idx)}
                    onMouseLeave={() => setHovered(null)}
                  >
                    <rect
                      x={b.cx - barW / 2}
                      y={b.topY}
                      width={barW}
                      height={b.height}
                      rx={6}
                      fill={fill}
                      fillOpacity={isHover ? 1 : 0.85}
                    />
                    <text
                      x={b.cx}
                      y={b.topY - 6}
                      textAnchor="middle"
                      className="fill-base-content/80 text-[10px] font-extrabold tabular-nums"
                    >
                      {b.val < 0
                        ? `-${formatCompactCurrency(Math.abs(b.val))}`
                        : formatCompactCurrency(b.val)}
                    </text>
                    <text
                      x={b.cx}
                      y={SVG_H - 12}
                      textAnchor="middle"
                      className="fill-base-content/60 text-[10px] font-semibold"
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
  );
}
