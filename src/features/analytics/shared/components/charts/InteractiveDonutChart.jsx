import { useMemo, useState } from "react";
import { ANALYTICS_COLORS, formatCurrency, formatPercent, formatQty } from "../../utils/analyticsFormatters.js";

/**
 * Interactive multi-segment SVG Donut Chart with live center KPI readout on hover.
 */
export default function InteractiveDonutChart({
  title,
  subtitle = "",
  segments = [],
  labelKey = "label",
  valueKey = "value",
  countKey = null,
  valueFormat = "currency",
  centerLabel = "Total",
}) {
  const [hovered, setHovered] = useState(null);

  const normalized = useMemo(() => {
    const valid = (Array.isArray(segments) ? segments : [])
      .map((item, idx) => ({
        key: `${item?.[labelKey] ?? idx}-${idx}`,
        label: String(item?.[labelKey] || `Segment ${idx + 1}`),
        value: Math.max(0, Number(item?.[valueKey] || 0)),
        count: countKey ? Number(item?.[countKey] || 0) : null,
        color: ANALYTICS_COLORS[idx % ANALYTICS_COLORS.length],
      }))
      .filter((s) => s.value > 0);

    const total = valid.reduce((s, x) => s + x.value, 0);
    const radius = 56;
    const circumference = 2 * Math.PI * radius;

    const arcs = valid.reduce(
      (acc, seg) => {
        const share = total > 0 ? seg.value / total : 0;
        const dash = share * circumference;
        const item = {
          ...seg,
          sharePct: share * 100,
          dashArray: `${Math.max(0, dash - 2.5)} ${circumference}`,
          dashOffset: -acc.offset,
        };
        return {
          offset: acc.offset + dash,
          items: [...acc.items, item],
        };
      },
      { offset: 0, items: [] }
    );

    return { arcs: arcs.items, total, radius, circumference };
  }, [segments, labelKey, valueKey, countKey]);

  const active = hovered !== null ? normalized.arcs[hovered] : null;
  const displayValue = active ? active.value : normalized.total;
  const formattedVal =
    valueFormat === "qty" ? formatQty(displayValue) : formatCurrency(displayValue, false);

  return (
    <div className="rounded-3xl border border-base-300/90 bg-base-100 p-5 shadow-2xs space-y-4">
      <div>
        <h3 className="text-sm font-bold text-base-content">{title}</h3>
        {subtitle && <p className="text-[11px] text-base-content/55 mt-0.5">{subtitle}</p>}
      </div>

      {normalized.arcs.length === 0 ? (
        <div className="h-44 flex items-center justify-center text-xs text-base-content/50 border border-dashed border-base-300 rounded-2xl">
          No breakdown data available.
        </div>
      ) : (
        <div className="flex flex-col sm:flex-row items-center gap-5">
          <div className="relative w-40 h-40 shrink-0 flex items-center justify-center">
            <svg viewBox="0 0 144 144" className="w-full h-full -rotate-90">
              <circle
                cx="72"
                cy="72"
                r={normalized.radius}
                fill="none"
                stroke="currentColor"
                strokeOpacity="0.08"
                strokeWidth="16"
              />
              {normalized.arcs.map((arc, idx) => {
                const isHover = hovered === idx;
                return (
                  <circle
                    key={arc.key}
                    cx="72"
                    cy="72"
                    r={normalized.radius}
                    fill="none"
                    stroke={arc.color.fill}
                    strokeWidth={isHover ? 20 : 16}
                    strokeDasharray={arc.dashArray}
                    strokeDashoffset={arc.dashOffset}
                    strokeLinecap="round"
                    className="cursor-pointer transition-all duration-150"
                    onMouseEnter={() => setHovered(idx)}
                    onMouseLeave={() => setHovered(null)}
                  />
                );
              })}
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-3 pointer-events-none">
              <span className="text-[10px] font-bold uppercase tracking-wider text-base-content/50 truncate max-w-[92px]">
                {active ? active.label : centerLabel}
              </span>
              <span className="text-sm font-black text-base-content tabular-nums mt-0.5">
                {formattedVal}
              </span>
              {active && (
                <span className="text-[10px] font-bold text-primary tabular-nums">
                  {formatPercent(active.sharePct)}
                </span>
              )}
            </div>
          </div>

          <div className="flex-1 w-full space-y-2">
            {normalized.arcs.map((arc, idx) => {
              const isHover = hovered === idx;
              return (
                <div
                  key={arc.key}
                  onMouseEnter={() => setHovered(idx)}
                  onMouseLeave={() => setHovered(null)}
                  className={`flex items-center justify-between gap-2 px-3 py-2 rounded-xl border text-xs cursor-pointer transition-colors ${
                    isHover
                      ? "bg-primary/6 border-primary/30"
                      : "bg-base-200/30 border-base-300/60"
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: arc.color.fill }} />
                    <span className="font-bold text-base-content truncate">{arc.label}</span>
                    {arc.count !== null && (
                      <span className="text-[10px] text-base-content/50 tabular-nums">
                        ({formatQty(arc.count)})
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2 shrink-0 tabular-nums">
                    <span className="font-extrabold text-base-content">
                      {valueFormat === "qty" ? formatQty(arc.value) : formatCurrency(arc.value, false)}
                    </span>
                    <span className="text-[11px] font-bold text-base-content/55 w-11 text-right">
                      {formatPercent(arc.sharePct)}
                    </span>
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
