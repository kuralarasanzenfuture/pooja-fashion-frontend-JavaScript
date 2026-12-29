import { useMemo, useState } from "react";
import { BarChart3 } from "lucide-react";
import { computeNiceAxisMax } from "../../../../dashboard/utils/chartMath.js";
import {
  formatCompactCurrency,
  formatCurrency,
  formatQty,
  formatShortAnalyticsDate,
} from "../../utils/analyticsFormatters.js";

const SVG_W = 840;
const SVG_H = 270;
const PAD = { top: 44, right: 24, bottom: 38, left: 62 };

/**
 * Side-by-side grouped vertical bar chart comparing two metrics across periods or tiers.
 */
export default function GroupedComparisonBarChart({
  title,
  subtitle = "",
  data = [],
  labelKey = "label",
  seriesA = { key: "a", label: "Series A", color: "var(--color-primary, #4f46e5)" },
  seriesB = { key: "b", label: "Series B", color: "#10b981" },
  isCount = false,
  formatLabelAsDate = false,
}) {
  const [hovered, setHovered] = useState(null);

  const items = useMemo(
    () =>
      (Array.isArray(data) ? data : []).slice(0, 12).map((row, idx) => {
        const raw = row?.[labelKey] ?? `#${idx + 1}`;
        const label = formatLabelAsDate ? formatShortAnalyticsDate(raw) : String(raw);
        return {
          key: `${raw}-${idx}`,
          label: label.length > 14 ? `${label.slice(0, 13)}…` : label,
          fullLabel: formatLabelAsDate ? formatShortAnalyticsDate(raw) : String(raw),
          valA: Math.max(0, Number(row?.[seriesA.key] || 0)),
          valB: Math.max(0, Number(row?.[seriesB.key] || 0)),
        };
      }),
    [data, labelKey, seriesA.key, seriesB.key, formatLabelAsDate]
  );

  const { plotW, plotH, baseY, niceMax, colW } = useMemo(() => {
    const pw = SVG_W - PAD.left - PAD.right;
    const ph = SVG_H - PAD.top - PAD.bottom;
    const by = PAD.top + ph;
    const peak = Math.max(0, ...items.flatMap((d) => [d.valA, d.valB]));
    const nm = isCount ? Math.max(4, Math.ceil((peak || 4) * 1.2)) : computeNiceAxisMax(peak || 1000);
    return { plotW: pw, plotH: ph, baseY: by, niceMax: nm, colW: items.length ? pw / items.length : pw };
  }, [items, isCount]);

  const active = hovered !== null ? items[hovered] : null;
  const fmt = (v) => (isCount ? formatQty(v) : formatCurrency(v, false));

  return (
    <div className="rounded-3xl border border-base-300/90 bg-base-100 p-5 shadow-2xs space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
            <BarChart3 className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-base-content">{title}</h3>
            {subtitle && <p className="text-[11px] text-base-content/55">{subtitle}</p>}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-[11px] font-bold">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm" style={{ background: seriesA.color }} />
            {seriesA.label}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm" style={{ background: seriesB.color }} />
            {seriesB.label}
          </span>
        </div>
      </div>

      {items.length === 0 ? (
        <div className="h-48 flex items-center justify-center text-xs text-base-content/50 border border-dashed border-base-300 rounded-2xl">
          No comparison data available.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <div className="min-w-[520px]">
            {active && (
              <div className="mb-2 px-3 py-1.5 rounded-xl bg-neutral text-neutral-content text-xs font-bold inline-flex items-center gap-3 tabular-nums">
                <span>{active.fullLabel}</span>
                <span>
                  {seriesA.label}: {fmt(active.valA)}
                </span>
                <span className="text-emerald-300">
                  {seriesB.label}: {fmt(active.valB)}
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
                      x2={PAD.left + plotW}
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
                      {t === 0 ? "0" : isCount ? formatQty(Math.round(niceMax * t)) : formatCompactCurrency(niceMax * t)}
                    </text>
                  </g>
                );
              })}

              {items.map((item, idx) => {
                const cx = PAD.left + idx * colW + colW / 2;
                const barW = Math.min(22, Math.max(7, colW * 0.28));
                const gap = 3;
                const hA = Math.max(item.valA > 0 ? 6 : 2, (item.valA / niceMax) * plotH);
                const hB = Math.max(item.valB > 0 ? 6 : 2, (item.valB / niceMax) * plotH);
                const isHover = hovered === idx;

                return (
                  <g
                    key={item.key}
                    className="cursor-pointer"
                    onMouseEnter={() => setHovered(idx)}
                    onMouseLeave={() => setHovered(null)}
                  >
                    <rect
                      x={cx - barW - gap / 2}
                      y={baseY - hA}
                      width={barW}
                      height={hA}
                      rx={4}
                      fill={seriesA.color}
                      fillOpacity={isHover ? 1 : 0.82}
                    />
                    <rect
                      x={cx + gap / 2}
                      y={baseY - hB}
                      width={barW}
                      height={hB}
                      rx={4}
                      fill={seriesB.color}
                      fillOpacity={isHover ? 1 : 0.82}
                    />
                    <text
                      x={cx}
                      y={SVG_H - 10}
                      textAnchor="middle"
                      className={`text-[10px] ${
                        isHover ? "fill-base-content font-extrabold" : "fill-base-content/55 font-medium"
                      }`}
                    >
                      {item.label}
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
