import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Receipt, ChevronRight, Loader2 } from "lucide-react";
import { ROUTES } from "../../../constants/routes.js";
import { formatCurrency, formatQty } from "../../pos/utils/posHelper.js";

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

export default function InvoiceVolumeChart({
  data = [],
  averageBillValue = 0,
  totalInvoices = 0,
  days = 30,
  loading = false,
}) {
  const navigate = useNavigate();
  const [hoveredIdx, setHoveredIdx] = useState(null);

  const series = useMemo(() => (Array.isArray(data) ? data : []), [data]);
  const periodInvoices = useMemo(
    () => series.reduce((sum, r) => sum + Number(r.invoice_count || 0), 0),
    [series]
  );

  const maxBills = useMemo(() => {
    let peak = 0;
    for (const r of series) peak = Math.max(peak, Number(r.invoice_count || 0));
    return Math.max(4, Math.ceil(peak * 1.15));
  }, [series]);

  const width = 520;
  const height = 195;
  const pad = { top: 14, right: 12, bottom: 26, left: 12 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  const stepW = series.length > 0 ? plotW / series.length : plotW;
  const barW = Math.max(4, Math.min(12, stepW * 0.56));
  const activeBar = hoveredIdx !== null ? series[hoveredIdx] || null : null;

  const xTickIndices = useMemo(() => {
    const n = series.length;
    if (n <= 1) return n === 1 ? [0] : [];
    const target = n <= 7 ? n : 6;
    const idxs = new Set();
    for (let k = 0; k < target; k += 1) {
      idxs.add(Math.round((k / (target - 1)) * (n - 1)));
    }
    return Array.from(idxs);
  }, [series.length]);

  return (
    <div className="bg-base-100 rounded-3xl border border-base-300/80 shadow-[0_1px_3px_rgba(15,23,42,0.03),0_12px_32px_-16px_rgba(15,23,42,0.08)] p-6 flex flex-col justify-between h-full">
      <div>
        <div className="flex items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-base-content/75">
            <Receipt className="w-4 h-4 text-base-content/55" />
            <span>Invoices Volume</span>
            {loading && <Loader2 className="w-3.5 h-3.5 animate-spin text-emerald-600" />}
          </div>
          <button
            type="button"
            onClick={() => navigate(ROUTES.SALES_ALL)}
            className="p-1 rounded-lg hover:bg-base-200 text-base-content/55 cursor-pointer"
            title="Open Sales Bills"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        <div className="flex items-baseline justify-between gap-3">
          <div className="text-3xl font-bold tracking-tight text-base-content font-display tabular-nums">
            {formatQty(periodInvoices || totalInvoices)}
          </div>
          <span className="text-xs font-semibold text-emerald-600 tabular-nums">
            Avg {formatCurrency(averageBillValue, false)}/bill
          </span>
        </div>

        <div className="mt-2">
          <span className="text-xs font-medium text-base-content/60">
            Invoices per day (last {days} days)
          </span>
        </div>
      </div>

      {/* Rounded Emerald Pill-Bars matching Image 2 "Sessions" chart */}
      <div className="relative mt-4">
        {series.length === 0 ? (
          <div className="h-44 flex items-center justify-center text-xs text-base-content/50 border border-dashed border-base-300 rounded-2xl">
            No invoices recorded in this period.
          </div>
        ) : (
          <div className="relative w-full">
            <svg
              viewBox={`0 0 ${width} ${height}`}
              className="w-full h-44 sm:h-48 overflow-visible select-none"
              onMouseLeave={() => setHoveredIdx(null)}
            >
              <line
                x1={pad.left}
                y1={pad.top + plotH}
                x2={width - pad.right}
                y2={pad.top + plotH}
                stroke="currentColor"
                strokeOpacity="0.12"
              />

              {series.map((r, i) => {
                const count = Math.max(0, Number(r.invoice_count || 0));
                const cx = pad.left + i * stepW + stepW / 2;
                const h = count > 0 ? Math.max(6, (count / maxBills) * plotH) : 3;
                const y = pad.top + plotH - h;
                const isHovered = hoveredIdx === i;

                return (
                  <g key={r.date || i}>
                    <rect
                      x={cx - barW / 2}
                      y={y}
                      width={barW}
                      height={h}
                      rx={Math.min(4, barW / 2)}
                      fill={count > 0 ? "#16a34a" : "#cbd5e1"}
                      fillOpacity={count > 0 ? (isHovered ? "1" : "0.86") : "0.45"}
                      className="transition-opacity cursor-pointer"
                    />
                    <rect
                      x={pad.left + i * stepW}
                      y={pad.top}
                      width={stepW}
                      height={plotH + 16}
                      fill="transparent"
                      className="cursor-pointer"
                      onMouseEnter={() => setHoveredIdx(i)}
                    />
                  </g>
                );
              })}

              {xTickIndices.map((idx) => {
                const r = series[idx];
                if (!r) return null;
                const cx = pad.left + idx * stepW + stepW / 2;
                return (
                  <text
                    key={`ix-${idx}`}
                    x={cx}
                    y={height - 6}
                    textAnchor="middle"
                    className="fill-base-content/50 text-[10px] font-medium"
                  >
                    {formatShortDay(r.date)}
                  </text>
                );
              })}
            </svg>

            {activeBar && (
              <div
                style={{
                  left: `${Math.min(
                    Math.max(((pad.left + hoveredIdx * stepW + stepW / 2) / width) * 100, 18),
                    82
                  )}%`,
                }}
                className="pointer-events-none absolute top-0 -translate-x-1/2 z-20 min-w-[155px] rounded-xl bg-zinc-900 text-white shadow-xl px-3 py-2 text-[11px] space-y-0.5"
              >
                <div className="text-zinc-400 font-medium">{formatShortDay(activeBar.date)}</div>
                <div className="font-bold text-emerald-400 tabular-nums">
                  {formatQty(activeBar.invoice_count)} invoices
                </div>
                <div className="tabular-nums text-white">
                  {formatCurrency(activeBar.net_sales)} net
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
