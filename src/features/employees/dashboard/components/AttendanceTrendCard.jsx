import { useId, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Calendar, BarChart3, Loader2, Maximize2 } from "lucide-react";
import { ROUTES } from "../../../../constants/routes.js";
import { SlidingTabs } from "../../../../common/components/tabs/index.js";
import { formatDurationMinutes } from "../../shared/utils/employeeHelper.js";
import {
  buildSmoothAreaPath,
  buildSmoothLinePath,
  computeNiceAxisMax,
} from "../../../dashboard/utils/chartMath.js";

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

export default function AttendanceTrendCard({
  data = [],
  days = 30,
  onDaysChange,
  periodSummary = {},
  loading = false,
}) {
  const navigate = useNavigate();
  const gradId = useId();
  const [hoveredIdx, setHoveredIdx] = useState(null);
  const [metric, setMetric] = useState("working_count"); // "working_count" | "attendance_rate_pct" | "total_work_hours"

  const series = useMemo(() => (Array.isArray(data) ? data : []), [data]);

  const enrichedSeries = useMemo(
    () =>
      series.map((r) => ({
        ...r,
        total_work_hours: Number((Number(r.total_work_minutes || 0) / 60).toFixed(1)),
      })),
    [series]
  );

  const width = 920;
  const height = 260;
  const pad = { top: 22, right: 20, bottom: 32, left: 48 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  const maxVal = useMemo(() => {
    if (metric === "attendance_rate_pct") return 100;
    let peak = 0;
    for (const r of enrichedSeries) {
      peak = Math.max(peak, Number(r[metric] || 0));
    }
    if (peak <= 0) return metric === "total_work_hours" ? 10 : 10;
    return Math.max(4, computeNiceAxisMax(peak));
  }, [enrichedSeries, metric]);

  const points = useMemo(() => {
    const n = enrichedSeries.length;
    if (n === 0) return [];
    return enrichedSeries.map((r, i) => {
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
  }, [enrichedSeries, metric, maxVal, pad.left, pad.top, plotW, plotH]);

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
      [0, 0.25, 0.5, 0.75, 1].map((t) => {
        const raw = maxVal * t;
        const label =
          metric === "attendance_rate_pct"
            ? `${Math.round(raw)}%`
            : metric === "total_work_hours"
            ? `${Math.round(raw)}h`
            : `${Math.round(raw)}`;
        return {
          ratio: t,
          y: pad.top + plotH - t * plotH,
          label,
        };
      }),
    [maxVal, metric, pad.top, plotH]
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
  const colW = points.length > 1 ? plotW / (points.length - 1) : plotW;

  const headlineValue =
    metric === "attendance_rate_pct"
      ? `${periodSummary.attendance_rate_pct ?? 0}%`
      : metric === "total_work_hours"
      ? formatDurationMinutes(periodSummary.total_work_minutes ?? 0)
      : `${periodSummary.worked_days ?? 0} days`;

  return (
    <div className="bg-base-100 rounded-3xl border border-base-300/80 shadow-[0_1px_3px_rgba(15,23,42,0.03),0_12px_32px_-16px_rgba(15,23,42,0.08)] p-6 flex flex-col justify-between h-full">
      <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-base-content/75">
            <Calendar className="w-4 h-4 text-primary" />
            <span>Attendance Trend</span>
            {loading && <Loader2 className="w-3.5 h-3.5 animate-spin text-primary" />}
          </div>
          <div className="mt-1.5 flex flex-wrap items-baseline gap-2.5">
            <span className="text-2xl font-black tracking-tight text-base-content tabular-nums">
              {headlineValue}
            </span>
            <span className="text-xs font-medium text-base-content/55">
              Punctuality{" "}
              <strong className="text-emerald-600">
                {periodSummary.punctuality_rate_pct ?? 0}%
              </strong>{" "}
              · OT{" "}
              <strong className="text-primary">
                {formatDurationMinutes(periodSummary.total_overtime_minutes ?? 0)}
              </strong>
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <SlidingTabs
            variant="pill"
            size="xs"
            activeTab={metric}
            onChange={setMetric}
            tabs={[
              { id: "working_count", label: "Headcount" },
              { id: "attendance_rate_pct", label: "Rate %" },
              { id: "total_work_hours", label: "Work Hrs" },
            ]}
          />

          {onDaysChange && (
            <div className="inline-flex items-center rounded-xl border border-base-300 bg-base-200/40 p-0.5 text-[11px] font-bold">
              {DAY_PRESETS.map((p) => (
                <button
                  key={p.days}
                  type="button"
                  onClick={() => onDaysChange(p.days)}
                  className={`px-2 py-1 rounded-lg transition-all cursor-pointer ${
                    days === p.days
                      ? "bg-primary text-white shadow-2xs"
                      : "text-base-content/65 hover:text-base-content"
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
          )}

          <button
            type="button"
            onClick={() => navigate(ROUTES.EMPLOYEE_ATTENDANCE_REPORTS)}
            className="p-1.5 rounded-xl border border-base-300 hover:bg-base-200 text-base-content/60 hover:text-primary cursor-pointer"
            title="Open Full Attendance Reports"
          >
            <Maximize2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {points.length === 0 ? (
        <div className="py-14 flex flex-col items-center justify-center text-center border border-dashed border-base-300 rounded-2xl text-xs text-base-content/50">
          <BarChart3 className="w-7 h-7 mb-2 opacity-30" />
          No attendance records found for the selected window.
        </div>
      ) : (
        <div className="relative">
          {activePoint && (
            <div className="mb-2 px-3 py-1.5 rounded-xl bg-base-200/70 border border-base-300 flex flex-wrap items-center justify-between gap-2 text-[11px]">
              <span className="font-bold text-base-content">{activePoint.shortLabel}</span>
              <div className="flex flex-wrap items-center gap-3 font-mono">
                <span className="text-emerald-600 font-bold">
                  Present: {activePoint.present_count}
                </span>
                <span className="text-amber-600 font-bold">
                  Late: {activePoint.late_count}
                </span>
                <span className="text-rose-600 font-bold">
                  Absent: {activePoint.absent_count}
                </span>
                <span className="text-indigo-600 font-bold">
                  Leave: {activePoint.leave_count}
                </span>
                <span className="text-primary font-bold">
                  Work: {formatDurationMinutes(activePoint.total_work_minutes)}
                </span>
              </div>
            </div>
          )}

          <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-56 overflow-visible">
            <defs>
              <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="currentColor" stopOpacity="0.22" />
                <stop offset="100%" stopColor="currentColor" stopOpacity="0.01" />
              </linearGradient>
            </defs>

            {yTicks.map((t) => (
              <g key={t.ratio}>
                <line
                  x1={pad.left}
                  y1={t.y}
                  x2={width - pad.right}
                  y2={t.y}
                  stroke="currentColor"
                  strokeOpacity="0.08"
                  strokeDasharray="3 3"
                />
                <text
                  x={pad.left - 8}
                  y={t.y + 3}
                  textAnchor="end"
                  className="fill-base-content/50 text-[10px] font-mono"
                >
                  {t.label}
                </text>
              </g>
            ))}

            <g className="text-primary">
              {areaPath && <path d={areaPath} fill={`url(#${gradId})`} />}
              {linePath && (
                <path
                  d={linePath}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                />
              )}
            </g>

            {xTickIndices.map((idx) => {
              const p = points[idx];
              if (!p) return null;
              return (
                <text
                  key={idx}
                  x={p.x}
                  y={height - 8}
                  textAnchor="middle"
                  className="fill-base-content/50 text-[10px] font-mono"
                >
                  {p.shortLabel}
                </text>
              );
            })}

            {activePoint && (
              <g>
                <line
                  x1={activePoint.x}
                  y1={pad.top}
                  x2={activePoint.x}
                  y2={baselineY}
                  stroke="currentColor"
                  className="text-primary"
                  strokeOpacity="0.35"
                  strokeDasharray="3 3"
                />
                <circle
                  cx={activePoint.x}
                  cy={activePoint.y}
                  r="5"
                  className="fill-primary stroke-base-100"
                  strokeWidth="2"
                />
              </g>
            )}

            {points.map((p, i) => (
              <rect
                key={p.date || i}
                x={Math.max(pad.left, p.x - colW / 2)}
                y={pad.top}
                width={colW}
                height={plotH}
                fill="transparent"
                className="cursor-pointer"
                onMouseEnter={() => setHoveredIdx(i)}
                onMouseLeave={() => setHoveredIdx(null)}
              />
            ))}
          </svg>
        </div>
      )}
    </div>
  );
}
