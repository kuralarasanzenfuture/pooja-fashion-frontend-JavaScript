import { Link } from "react-router-dom";
import { Users } from "lucide-react";
import EmployeeAvatar from "../../staff/components/EmployeeAvatar.jsx";
import { EmployeeEmptyState } from "../../shared/components/EmployeeSharedUI.jsx";
import { formatDurationMinutes } from "../../shared/utils/employeeHelper.js";

export default function EmployeeSummaryReportTable({ rows = [], loading = false }) {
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
              <th className="py-3 px-4 min-w-[210px]">Employee</th>
              <th className="py-3 px-3 hidden lg:table-cell">Dept / Branch</th>
              <th className="py-3 px-2.5 text-center">Present</th>
              <th className="py-3 px-2.5 text-center">Late</th>
              <th className="py-3 px-2.5 text-center">Half Day</th>
              <th className="py-3 px-2.5 text-center">Absent</th>
              <th className="py-3 px-2.5 text-center">Leave</th>
              <th className="py-3 px-3 whitespace-nowrap">Work Hrs</th>
              <th className="py-3 px-3 whitespace-nowrap">OT / Late</th>
              <th className="py-3 px-3 text-right whitespace-nowrap">Att %</th>
              <th className="py-3 px-3 text-right whitespace-nowrap">On-Time %</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-base-200/80 text-xs">
            {rows.length === 0 ? (
              <tr>
                <td colSpan={11}>
                  <EmployeeEmptyState
                    icon={Users}
                    title="No matching employee attendance summary"
                    description="Try clearing department, branch, or date filters."
                  />
                </td>
              </tr>
            ) : (
              rows.map((row) => (
                <tr key={row.employee_id} className="hover:bg-base-200/45 transition-colors">
                  <td className="py-3 px-4">
                    <Link
                      to={`/employees/${row.employee_id}`}
                      className="flex items-center gap-2.5 group"
                    >
                      <EmployeeAvatar
                        employee={{
                          full_name: row.employee_name,
                          profile_image_url: row.profile_image_url,
                          employment_status: row.employment_status,
                        }}
                        size="sm"
                      />
                      <div className="min-w-0">
                        <div className="font-bold text-base-content group-hover:text-primary truncate">
                          {row.employee_name || row.employee_code}
                        </div>
                        <div className="font-mono text-[10.5px] text-base-content/55">
                          {row.employee_code}
                          {row.designation_name ? ` · ${row.designation_name}` : ""}
                        </div>
                      </div>
                    </Link>
                  </td>
                  <td className="py-3 px-3 hidden lg:table-cell">
                    <div className="font-medium text-base-content/85">
                      {row.department_name || "—"}
                    </div>
                    <div className="text-[11px] text-base-content/50">
                      {row.branch_name || "—"} {row.shift_name ? `· ${row.shift_name}` : ""}
                    </div>
                  </td>
                  <td className="py-3 px-2.5 text-center font-mono font-bold text-emerald-600">
                    {row.present_days}
                  </td>
                  <td className="py-3 px-2.5 text-center font-mono font-bold text-amber-600">
                    {row.late_days}
                  </td>
                  <td className="py-3 px-2.5 text-center font-mono font-bold text-violet-600">
                    {row.half_days}
                  </td>
                  <td className="py-3 px-2.5 text-center font-mono font-bold text-rose-600">
                    {row.absent_days}
                  </td>
                  <td className="py-3 px-2.5 text-center font-mono font-bold text-indigo-600">
                    {row.leave_days}
                  </td>
                  <td className="py-3 px-3 whitespace-nowrap font-mono">
                    <div className="font-bold text-base-content">
                      {formatDurationMinutes(row.total_work_minutes, "0m")}
                    </div>
                    <div className="text-[10.5px] text-base-content/50">
                      Avg {formatDurationMinutes(row.avg_work_minutes_per_day, "0m")}/d
                    </div>
                  </td>
                  <td className="py-3 px-3 whitespace-nowrap font-mono text-[11px]">
                    <div className="text-primary font-semibold">
                      +{formatDurationMinutes(row.overtime_minutes, "0m")} OT
                    </div>
                    {row.late_minutes > 0 && (
                      <div className="text-amber-600">
                        {formatDurationMinutes(row.late_minutes)} late
                      </div>
                    )}
                  </td>
                  <td className="py-3 px-3 text-right whitespace-nowrap">
                    <span
                      className={`px-2 py-0.5 rounded-lg font-mono font-bold text-[11px] ${
                        row.attendance_rate_pct >= 90
                          ? "bg-emerald-500/12 text-emerald-700"
                          : row.attendance_rate_pct >= 75
                          ? "bg-amber-500/12 text-amber-700"
                          : "bg-rose-500/12 text-rose-700"
                      }`}
                    >
                      {row.attendance_rate_pct}%
                    </span>
                  </td>
                  <td className="py-3 px-3 text-right whitespace-nowrap font-mono font-bold text-base-content/80">
                    {row.punctuality_rate_pct}%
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
