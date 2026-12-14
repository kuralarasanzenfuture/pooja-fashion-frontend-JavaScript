import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Maximize2, Calendar, Loader2 } from "lucide-react";
import { ROUTES } from "../../../constants/routes.js";
import { SlidingTabs } from "../../../common/components/tabs/index.js";
import {
  formatCompactCurrency,
  formatCurrency,
  formatQty,
} from "../../pos/utils/posHelper.js";
import {
  buildSmoothLinePath,
  buildSmoothAreaPath,
  computeNiceAxisMax,
} from "../utils/chartMath.js";

const DAY_PRESETS = [
  { days: 7, label: "7D" },
  { days: 14, label: "14D" },
  { days: 30, label: "30D" },
  { days: 90, label: "90D" },
];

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

export default function DailySalesTrendChart({
  data = [],
  days = 30,
  onDaysChange,
  periodGrowthPct = null,
  loading = false,
}) {
  const navigate = useNavigate();
  const [hoveredIdx, setHoveredIdx] = useState(null);
  const [metric, setMetric] = useState("net_sales"); // "net_sales" | "gross_sales"

  const series = useMemo(() => (Array.isArray(data) ? data : []), [data]);

  const summary = useMemo(() => {
    let gross = 0;
    let returns = 0;
    let net = 0;
    let invoices = 0;
    for (const row of series) {
      gross += Number(row.gross_sales || 0);
      returns += Number(row.returns_amount || 0);
      net += Number(row.net_sales || 0);
      invoices += Number(row.invoice_count || 0);
    }
    return { gross, returns, net, invoices };
  }, [series]);

  const width = 920;
  const height = 270;
  const pad = { top: 22, right: 20, bottom: 32, left: 58 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  const maxVal = useMemo(() => {
    let peak = 0;
    for (const r of series) {
      peak = Math.max(peak, Number(r.gross_sales || 0), Number(r.net_sales || 0));
    }
    return computeNiceAxisMax(peak);
  }, [series]);

  const points = useMemo(() => {
    const n = series.length;
    if (n === 0) return [];
    return series.map((r, i) => {
      const val = Math.max(0, Number(r[metric] || 0));
      const x = n === 1 ? pad.left + plotW / 2 : pad.left + (i / (n - 1)) * plotW;
      const y = pad.top + plotH - (val / maxVal) * plotH;
      return {
        ...r,
        idx: i,
        x,
        y,
        val,
        shortLabel: formatShortDay(r.date),
      };
    });
  }, [series, metric, maxVal, pad.left, pad.top, plotW, plotH]);

  const baselineY = pad.top + plotH;
  const linePath = useMemo(
    () => buildSmoothLinePath(points, pad.top, baselineY),
    [points, pad.top, baselineY]
  );
  const areaPath = useMemo(
    () => buildSmoothAreaPath(points, baselineY, pad.top),
    [points, baselineY, pad.top]
  );

  const yTicks = useMemo(
    () =>
      [0, 0.25, 0.5, 0.75, 1].map((t) => ({
        ratio: t,
        y: pad.top + plotH - t * plotH,
        label: t === 0 ? "₹0" : formatCompactCurrency(maxVal * t),
      })),
    [maxVal, pad.top, plotH]
  );

  const xTickIndices = useMemo(() => {
    const n = points.length;
    if (n <= 1) return n === 1 ? [0] : [];
    const targetTicks = n <= 8 ? n : 8;
    const idxs = new Set();
    for (let k = 0; k < targetTicks; k += 1) {
      idxs.add(Math.round((k / (targetTicks - 1)) * (n - 1)));
    }
    return Array.from(idxs);
  }, [points.length]);

  const activePoint = hoveredIdx !== null ? points[hoveredIdx] || null : null;
  const colWidth = points.length > 1 ? plotW / points.length : plotW;
  const headlineTotal = metric === "net_sales" ? summary.net : summary.gross;
  const isPositiveGrowth = Number(periodGrowthPct || 0) >= 0;

  return (
    <div className="bg-base-100 rounded-3xl border border-base-300/80 shadow-[0_1px_3px_rgba(15,23,42,0.03),0_12px_32px_-16px_rgba(15,23,42,0.08)] p-6">
      {/* Header matching crisp minimalist hero revenue card */}
      <div className="flex flex-wrap items-start justify-between gap-4 mb-5">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-medium text-base-content/60">
            <span>{metric === "net_sales" ? "Total Net Revenue" : "Total Gross Revenue"}</span>
            {loading && <Loader2 className="w-3.5 h-3.5 animate-spin text-emerald-600" />}
          </div>
          <div className="text-3xl sm:text-4xl font-bold tracking-tight text-base-content font-display tabular-nums">
            {formatCurrency(headlineTotal)}
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs font-semibold pt-0.5">
            {periodGrowthPct !== null && periodGrowthPct !== undefined && (
              <span className={isPositiveGrowth ? "text-emerald-600" : "text-rose-600"}>
                {Number(periodGrowthPct) > 0 ? `+${periodGrowthPct}%` : `${periodGrowthPct}%`}
              </span>
            )}
            <span className="text-base-content/50">•</span>
            <span className="text-base-content/60 tabular-nums">
              {formatQty(summary.invoices)} invoices
            </span>
            {summary.returns > 0 && (
              <>
                <span className="text-base-content/50">•</span>
                <span className="text-rose-600 tabular-nums">
                  -{formatCompactCurrency(summary.returns)} returns
                </span>
              </>
            )}
            <span className="text-base-content/50">•</span>
            <span className="text-base-content/55">last {days} days</span>
          </div>
        </div>

        {/* Sleek Top-Right Filter Pills & Link Button */}
        <div className="flex flex-wrap items-center gap-2">
          <SlidingTabs
            variant="pill"
            size="xs"
            activeTab={metric}
            onChange={setMetric}
            pillClassName="bg-emerald-600 text-white shadow-sm rounded-full"
            tabs={[
              { id: "net_sales", label: "Net" },
              { id: "gross_sales", label: "Gross" },
            ]}
          />

          {onDaysChange && (
            <div className="inline-flex items-center gap-1 rounded-full border border-base-300 bg-base-100 px-1.5 py-0.5 shadow-2xs">
              <Calendar className="w-3.5 h-3.5 text-base-content/45 ml-1.5" />
              <SlidingTabs
                variant="ghost"
                size="xs"
                activeTab={String(days)}
                onChange={(val) => onDaysChange(Number(val))}
                pillClassName="bg-base-200 text-base-content shadow-2xs rounded-full"
                tabs={DAY_PRESETS.map((p) => ({
                  id: String(p.days),
                  label: p.label,
                }))}
              />
            </div>
          )}

          <button
            type="button"
            onClick={() => navigate(ROUTES.SALES_ALL)}
            title="Inspect all sales invoices"
            className="w-8 h-8 rounded-xl border border-base-300 bg-base-100 hover:bg-base-200/70 text-base-content/60 flex items-center justify-center cursor-pointer shadow-2xs transition-colors"
          >
            <Maximize2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Interactive SVG Area Chart */}
      <div className="relative">
        {points.length === 0 ? (
          <div className="h-60 flex items-center justify-center text-xs text-base-content/50 border border-dashed border-base-300 rounded-2xl">
            No daily revenue records available for this window.
          </div>
        ) : (
          <div className="relative w-full">
            <svg
              viewBox={`0 0 ${width} ${height}`}
              className="w-full h-60 sm:h-68 overflow-visible select-none"
              onMouseLeave={() => setHoveredIdx(null)}
            >
              <defs>
                <linearGradient id="emeraldHeroArea" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#10b981" stopOpacity="0.22" />
                  <stop offset="85%" stopColor="#10b981" stopOpacity="0.03" />
                  <stop offset="100%" stopColor="#10b981" stopOpacity="0" />
                </linearGradient>
                <linearGradient id="emeraldGuideGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#10b981" stopOpacity="0.05" />
                  <stop offset="50%" stopColor="#10b981" stopOpacity="0.55" />
                  <stop offset="100%" stopColor="#10b981" stopOpacity="0.05" />
                </linearGradient>
              </defs>

              {/* Dotted horizontal gridlines */}
              {yTicks.map((t, i) => (
                <g key={i}>
                  <line
                    x1={pad.left}
                    y1={t.y}
                    x2={width - pad.right}
                    y2={t.y}
                    stroke="currentColor"
                    strokeOpacity={t.ratio === 0 ? 0.14 : 0.12}
                    strokeWidth="1"
                    strokeDasharray={t.ratio === 0 ? undefined : "1 6"}
                    strokeLinecap="round"
                  />
                  <text
                    x={pad.left - 12}
                    y={t.y + 3.5}
                    textAnchor="end"
                    className="fill-base-content/45 text-[11px] font-medium tabular-nums"
                  >
                    {t.label}
                  </text>
                </g>
              ))}

              {/* Smooth Area & Mint Line */}
              {areaPath && <path d={areaPath} fill="url(#emeraldHeroArea)" />}
              <path
                d={linePath}
                fill="none"
                stroke="#10b981"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />

              {/* X-Axis Labels */}
              {xTickIndices.map((idx) => {
                const p = points[idx];
                if (!p) return null;
                return (
                  <text
                    key={`xt-${idx}`}
                    x={p.x}
                    y={height - 8}
                    textAnchor="middle"
                    className="fill-base-content/50 text-[11px] font-medium"
                  >
                    {p.shortLabel}
                  </text>
                );
              })}

              {/* Hover Vertical Glow Line + Concentric Halo Dot */}
              {activePoint && (
                <g>
                  <line
                    x1={activePoint.x}
                    y1={pad.top - 6}
                    x2={activePoint.x}
                    y2={baselineY}
                    stroke="url(#emeraldGuideGrad)"
                    strokeWidth="2"
                  />
                  <circle
                    cx={activePoint.x}
                    cy={activePoint.y}
                    r="11"
                    fill="#10b981"
                    fillOpacity="0.14"
                    stroke="#10b981"
                    strokeOpacity="0.45"
                    strokeWidth="1.25"
                  />
                  <circle
                    cx={activePoint.x}
                    cy={activePoint.y}
                    r="4"
                    fill="#ffffff"
                    stroke="#10b981"
                    strokeWidth="2"
                  />
                </g>
              )}

              {/* Hover Hit Strips */}
              {points.map((p) => (
                <rect
                  key={`hit-${p.idx}`}
                  x={Math.max(pad.left, p.x - colWidth / 2)}
                  y={pad.top}
                  width={Math.max(8, colWidth)}
                  height={plotH}
                  fill="transparent"
                  className="cursor-crosshair"
                  onMouseEnter={() => setHoveredIdx(p.idx)}
                />
              ))}
            </svg>

            {/* Sleek Dark Charcoal Tooltip matching Image 1 */}
            {activePoint && (
              <div
                style={{
                  left: `${Math.min(Math.max((activePoint.x / width) * 100, 15), 85)}%`,
                  top: `${Math.max(4, ((activePoint.y / height) * 100) - 24)}%`,
                }}
                className="pointer-events-none absolute -translate-x-1/2 z-20 min-w-[175px] rounded-xl bg-zinc-900 text-white shadow-2xl px-3.5 py-2.5 text-[11px] space-y-1 border border-white/10"
              >
                <div className="text-zinc-400 font-medium flex items-center justify-between gap-3">
                  <span>{activePoint.shortLabel}</span>
                  <span className="text-emerald-400 font-semibold">
                    {activePoint.invoice_count} bills
                  </span>
                </div>
                <div className="text-xs font-bold tabular-nums">
                  {metric === "net_sales" ? "Net" : "Gross"}:{" "}
                  {formatCurrency(activePoint.val)}
                </div>
                {Number(activePoint.returns_amount || 0) > 0 && (
                  <div className="text-[10px] text-rose-400 tabular-nums">
                    Returns: -{formatCurrency(activePoint.returns_amount)}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
