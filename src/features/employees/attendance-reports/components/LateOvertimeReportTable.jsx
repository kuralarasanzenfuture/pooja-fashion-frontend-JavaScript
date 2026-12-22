import { Link } from "react-router-dom";
import { Timer } from "lucide-react";
import { EmployeeEmptyState } from "../../shared/components/EmployeeSharedUI.jsx";
import {
  formatDate,
  formatDurationMinutes,
  formatTime12h,
  formatTime24h,
  formatTimeRangeBoth,
} from "../../shared/utils/employeeHelper.js";

export default function LateOvertimeReportTable({ rows = [], loading = false }) {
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
              <th className="py-3 px-3 hidden md:table-cell">Shift Schedule</th>
              <th className="py-3 px-3 whitespace-nowrap">Check-In / Out</th>
              <th className="py-3 px-3 whitespace-nowrap text-right">Late Mins</th>
              <th className="py-3 px-3 whitespace-nowrap text-right">Early Leave</th>
              <th className="py-3 px-3 whitespace-nowrap text-right">Overtime</th>
              <th className="py-3 px-3 whitespace-nowrap text-right">Net Work</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-base-200/80 text-xs">
            {rows.length === 0 ? (
              <tr>
                <td colSpan={8}>
                  <EmployeeEmptyState
                    icon={Timer}
                    title="No late, early departure, or overtime exceptions"
                    description="No attendance exceptions matched the selected period and filter type."
                  />
                </td>
              </tr>
            ) : (
              rows.map((row) => (
                <tr key={row.id} className="hover:bg-base-200/45 transition-colors">
                  <td className="py-3 px-4 whitespace-nowrap font-semibold">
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
                      {row.employee_code} · {row.department_name || row.branch_name || "Staff"}
                    </span>
                  </td>
                  <td className="py-3 px-3 hidden md:table-cell">
                    <div className="font-medium text-base-content/85">
                      {row.shift_name || "—"}
                    </div>
                    {row.shift_start_time && (
                      <div className="font-mono text-[10.5px] text-base-content/55">
                        {formatTimeRangeBoth(row.shift_start_time, row.shift_end_time)}
                      </div>
                    )}
                  </td>
                  <td className="py-3 px-3 whitespace-nowrap font-mono leading-tight">
                    <div>
                      {row.check_in_time ? formatTime12h(row.check_in_time) : "—"} →{" "}
                      {row.check_out_time ? formatTime12h(row.check_out_time) : "—"}
                    </div>
                    {(row.check_in_time || row.check_out_time) && (
                      <span className="block text-[10.5px] text-base-content/55">
                        24h: {row.check_in_time ? formatTime24h(row.check_in_time) : "—"} →{" "}
                        {row.check_out_time ? formatTime24h(row.check_out_time) : "—"}
                      </span>
                    )}
                  </td>
                  <td className="py-3 px-3 text-right whitespace-nowrap font-mono">
                    {row.late_minutes > 0 ? (
                      <span className="px-2 py-0.5 rounded-md bg-amber-500/12 text-amber-700 font-bold">
                        +{formatDurationMinutes(row.late_minutes)}
                      </span>
                    ) : (
                      <span className="text-base-content/35">—</span>
                    )}
                  </td>
                  <td className="py-3 px-3 text-right whitespace-nowrap font-mono">
                    {row.early_departure_minutes > 0 ? (
                      <span className="px-2 py-0.5 rounded-md bg-rose-500/12 text-rose-700 font-bold">
                        -{formatDurationMinutes(row.early_departure_minutes)}
                      </span>
                    ) : (
                      <span className="text-base-content/35">—</span>
                    )}
                  </td>
                  <td className="py-3 px-3 text-right whitespace-nowrap font-mono">
                    {row.overtime_minutes > 0 ? (
                      <span className="px-2 py-0.5 rounded-md bg-emerald-500/12 text-emerald-700 font-bold">
                        +{formatDurationMinutes(row.overtime_minutes)}
                      </span>
                    ) : (
                      <span className="text-base-content/35">—</span>
                    )}
                  </td>
                  <td className="py-3 px-3 text-right whitespace-nowrap font-mono font-bold text-base-content">
                    {formatDurationMinutes(row.total_work_minutes, "0m")}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
