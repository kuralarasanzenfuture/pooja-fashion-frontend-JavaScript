import { ChevronLeft, ChevronRight, CalendarRange } from "lucide-react";
import {
  ATTENDANCE_MATRIX_LEGEND,
  ATTENDANCE_MATRIX_STATUS_CONFIG,
  formatDurationMinutes,
} from "../../shared/utils/employeeHelper.js";

const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

export default function MonthlyMusterRollView({
  sheet = {},
  month,
  year,
  onPrevMonth,
  onNextMonth,
  loading = false,
}) {
  const days = Array.isArray(sheet.days) ? sheet.days : [];
  const rows = Array.isArray(sheet.rows) ? sheet.rows : [];
  const activeMonth = Number(sheet.month || month || 1);
  const activeYear = Number(sheet.year || year || new Date().getFullYear());

  return (
    <div className="bg-base-100 rounded-2xl border border-base-200 overflow-hidden shadow-xs">
      <div className="px-4 py-3 border-b border-base-200 bg-base-200/35 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <CalendarRange className="w-4 h-4 text-primary" />
          <span className="text-xs font-bold text-base-content">
            Monthly Muster Roll — {MONTH_NAMES[activeMonth - 1] || activeMonth} {activeYear}
          </span>
          <span className="text-[11px] text-base-content/55">
            ({rows.length} staff · {days.length} days)
          </span>
        </div>

        <div className="flex items-center gap-3 flex-wrap">
          <div className="hidden lg:flex items-center gap-1.5 flex-wrap">
            {ATTENDANCE_MATRIX_LEGEND.map((code) => {
              const cfg = ATTENDANCE_MATRIX_STATUS_CONFIG[code];
              return (
                <span
                  key={code}
                  className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md border text-[10px] font-bold ${cfg.legendPill}`}
                >
                  <span className={`px-1 rounded text-[9px] font-black ${cfg.legendBg}`}>
                    {cfg.code}
                  </span>
                  <span>{cfg.label}</span>
                </span>
              );
            })}
          </div>

          <div className="inline-flex items-center gap-1 rounded-xl border border-base-300 bg-base-100 px-1 py-0.5">
            <button
              type="button"
              onClick={onPrevMonth}
              className="p-1 rounded-lg hover:bg-base-200 text-base-content/70 cursor-pointer"
              title="Previous Month"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="px-2 text-xs font-bold tabular-nums">
              {MONTH_NAMES[activeMonth - 1]?.slice(0, 3)} {activeYear}
            </span>
            <button
              type="button"
              onClick={onNextMonth}
              className="p-1 rounded-lg hover:bg-base-200 text-base-content/70 cursor-pointer"
              title="Next Month"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="p-12 flex items-center justify-center">
          <span className="loading loading-spinner loading-md text-primary" />
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-[11px]">
            <thead>
              <tr className="border-b border-base-200 bg-base-200/50 font-bold text-base-content/65">
                <th className="py-2.5 px-3 sticky left-0 bg-base-200/95 z-10 min-w-[180px] border-r border-base-200">
                  Employee
                </th>
                {days.map((d) => (
                  <th
                    key={d.date}
                    className={`py-1.5 px-1 text-center min-w-[28px] ${
                      d.is_weekend ? "bg-rose-500/[0.06] text-rose-600" : ""
                    }`}
                  >
                    <div className="text-[9px] opacity-70">{d.weekday}</div>
                    <div className="font-mono">{String(d.day).padStart(2, "0")}</div>
                  </th>
                ))}
                <th className="py-2 px-2 text-center bg-base-200/70 border-l border-base-200 text-emerald-700">
                  P
                </th>
                <th className="py-2 px-2 text-center bg-base-200/70 text-amber-700">L</th>
                <th className="py-2 px-2 text-center bg-base-200/70 text-rose-700">A</th>
                <th className="py-2 px-2 text-right bg-base-200/70">Work</th>
                <th className="py-2 px-2 text-right bg-base-200/70">Rate</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-base-200/75">
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={days.length + 6} className="py-10 text-center text-base-content/50">
                    No active employees matched this filter scope.
                  </td>
                </tr>
              ) : (
                rows.map((emp) => (
                  <tr key={emp.employee_id} className="hover:bg-base-200/40 transition-colors">
                    <td className="py-2 px-3 sticky left-0 bg-base-100 z-10 border-r border-base-200">
                      <div className="font-bold text-base-content truncate max-w-[170px]">
                        {emp.employee_name || emp.employee_code}
                      </div>
                      <div className="font-mono text-[9.5px] text-base-content/50 truncate">
                        {emp.employee_code}
                        {emp.department_name ? ` · ${emp.department_name}` : ""}
                      </div>
                    </td>
                    {days.map((d) => {
                      const code = emp.daily?.[d.date] || "-";
                      const cfg =
                        ATTENDANCE_MATRIX_STATUS_CONFIG[code] ||
                        ATTENDANCE_MATRIX_STATUS_CONFIG["-"];
                      return (
                        <td
                          key={d.date}
                          className={`p-0.5 text-center ${
                            d.is_weekend ? "bg-rose-500/[0.03]" : ""
                          }`}
                        >
                          <span
                            title={`${emp.employee_name || emp.employee_code} • ${d.date}: ${cfg.label}`}
                            className={`inline-flex items-center justify-center w-6 h-6 rounded-md border text-[10px] font-extrabold ${cfg.cellBg}`}
                          >
                            {cfg.code}
                          </span>
                        </td>
                      );
                    })}
                    <td className="py-2 px-2 text-center font-mono font-extrabold text-emerald-600 border-l border-base-200">
                      {emp.totals?.present ?? 0}
                    </td>
                    <td className="py-2 px-2 text-center font-mono font-extrabold text-amber-600">
                      {emp.totals?.late ?? 0}
                    </td>
                    <td className="py-2 px-2 text-center font-mono font-extrabold text-rose-600">
                      {emp.totals?.absent ?? 0}
                    </td>
                    <td className="py-2 px-2 text-right font-mono font-semibold whitespace-nowrap">
                      {formatDurationMinutes(emp.totals?.total_work_minutes ?? 0, "0m")}
                    </td>
                    <td className="py-2 px-2 text-right font-mono font-bold text-primary whitespace-nowrap">
                      {emp.totals?.attendance_rate_pct ?? 0}%
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
