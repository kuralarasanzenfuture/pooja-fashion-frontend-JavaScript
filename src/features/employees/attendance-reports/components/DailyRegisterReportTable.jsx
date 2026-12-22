import { Link } from "react-router-dom";
import { CalendarDays } from "lucide-react";
import { EmployeeEmptyState } from "../../shared/components/EmployeeSharedUI.jsx";
import {
  ATTENDANCE_SOURCE_META,
  ATTENDANCE_STATUS_META,
  formatDate,
  formatDurationMinutes,
  formatTime12h,
  formatTime24h,
  formatTimeRangeBoth,
} from "../../shared/utils/employeeHelper.js";

export default function DailyRegisterReportTable({ rows = [], loading = false }) {
  if (loading) {
    return (
      <div className="p-12 rounded-2xl border border-base-200 bg-base-100 flex items-center justify-center">
        <span className="loading loading-spinner loading-md text-primary" />
      </div>
    );
  }

  return (
    <div className="bg-base-100 rounded-2xl border border-base-200 overflow-hidden shadow-xs">
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-base-200 bg-base-200/50 text-[11px] font-bold uppercase tracking-wider text-base-content/60 select-none">
              <th className="py-3 px-4 whitespace-nowrap">Date</th>
              <th className="py-3 px-3 min-w-[180px]">Employee</th>
              <th className="py-3 px-3 hidden md:table-cell">Branch &amp; Shift</th>
              <th className="py-3 px-3 whitespace-nowrap">Check-In (12h / 24h)</th>
              <th className="py-3 px-3 whitespace-nowrap">Check-Out (12h / 24h)</th>
              <th className="py-3 px-3 whitespace-nowrap">Work / Late / OT</th>
              <th className="py-3 px-3 whitespace-nowrap">Status &amp; Source</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-base-200/80 text-xs">
            {rows.length === 0 ? (
              <tr>
                <td colSpan={7}>
                  <EmployeeEmptyState
                    icon={CalendarDays}
                    title="No daily register entries"
                    description="Adjust the date window, status, or search term to load records."
                  />
                </td>
              </tr>
            ) : (
              rows.map((row) => {
                const stMeta = ATTENDANCE_STATUS_META[row.attendance_status] || {};
                const srcMeta = ATTENDANCE_SOURCE_META[row.attendance_source] || {};
                return (
                  <tr key={row.id} className="hover:bg-base-200/45 transition-colors">
                    <td className="py-3 px-4 whitespace-nowrap font-semibold text-base-content">
                      {formatDate(row.attendance_date)}
                    </td>
                    <td className="py-3 px-3">
                      <Link
                        to={`/employees/${row.employee_id}`}
                        className="font-bold text-base-content hover:text-primary block"
                      >
                        {row.employee_name || row.employee_code}
                      </Link>
                      <span className="font-mono text-[10.5px] text-base-content/55">
                        {row.employee_code}
                        {row.department_name ? ` · ${row.department_name}` : ""}
                      </span>
                    </td>
                    <td className="py-3 px-3 hidden md:table-cell">
                      <div className="font-medium text-base-content/85">
                        {row.branch_name || "—"}
                      </div>
                      <div className="font-mono text-[10.5px] text-base-content/55">
                        {row.shift_name || "General"}
                        {row.shift_start_time
                          ? ` (${formatTimeRangeBoth(row.shift_start_time, row.shift_end_time)})`
                          : ""}
                      </div>
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap font-mono">
                      {row.check_in_time ? (
                        <div className="leading-tight">
                          <span className="font-bold text-base-content">
                            {formatTime12h(row.check_in_time)}
                          </span>
                          <span className="block text-[10.5px] text-base-content/55">
                            24h: {formatTime24h(row.check_in_time)}
                          </span>
                        </div>
                      ) : (
                        <span className="text-base-content/40">—</span>
                      )}
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap font-mono">
                      {row.check_out_time ? (
                        <div className="leading-tight">
                          <span className="font-bold text-base-content">
                            {formatTime12h(row.check_out_time)}
                          </span>
                          <span className="block text-[10.5px] text-base-content/55">
                            24h: {formatTime24h(row.check_out_time)}
                          </span>
                        </div>
                      ) : (
                        <span className="text-base-content/40">—</span>
                      )}
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap font-mono text-[11px]">
                      <div className="font-bold text-base-content">
                        {formatDurationMinutes(row.total_work_minutes, "0m")}
                      </div>
                      <div className="flex items-center gap-2 text-[10.5px]">
                        {row.late_minutes > 0 && (
                          <span className="text-amber-600">+{row.late_minutes}m late</span>
                        )}
                        {row.overtime_minutes > 0 && (
                          <span className="text-primary">+{row.overtime_minutes}m OT</span>
                        )}
                      </div>
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10.5px] font-bold border ${
                            stMeta.badge || "bg-base-200 border-base-300 text-base-content"
                          }`}
                        >
                          {stMeta.label || row.attendance_status}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-md text-[10px] font-semibold border ${
                            srcMeta.badge || "bg-base-200 border-base-300 text-base-content/70"
                          }`}
                        >
                          {srcMeta.label || row.attendance_source || "Manual"}
                        </span>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
