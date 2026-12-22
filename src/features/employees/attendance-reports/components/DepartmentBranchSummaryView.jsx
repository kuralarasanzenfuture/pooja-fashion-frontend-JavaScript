import { Building2, MapPin } from "lucide-react";
import { formatDurationMinutes } from "../../shared/utils/employeeHelper.js";

function SummaryMatrixTable({ title, icon: Icon, rows = [], nameField, codeField, staffField, emptyText }) {
  return (
    <div className="bg-base-100 rounded-2xl border border-base-200 overflow-hidden shadow-xs">
      <div className="px-4 py-3 border-b border-base-200 bg-base-200/35 flex items-center justify-between">
        <div className="flex items-center gap-2 text-xs font-bold text-base-content">
          <Icon className="w-4 h-4 text-primary" />
          <span>{title}</span>
        </div>
        <span className="text-[11px] font-semibold text-base-content/55">
          {rows.length} groups
        </span>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-base-200 bg-base-200/50 text-[11px] font-bold uppercase tracking-wider text-base-content/60">
              <th className="py-2.5 px-4">Group</th>
              <th className="py-2.5 px-2.5 text-center">Staff</th>
              <th className="py-2.5 px-2.5 text-center">Present</th>
              <th className="py-2.5 px-2.5 text-center">Late</th>
              <th className="py-2.5 px-2.5 text-center">Absent</th>
              <th className="py-2.5 px-2.5 text-center">Leave</th>
              <th className="py-2.5 px-3 text-right">Work Hrs</th>
              <th className="py-2.5 px-3 text-right">OT</th>
              <th className="py-2.5 px-3 text-right">Att %</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-base-200/80 text-xs">
            {rows.length === 0 ? (
              <tr>
                <td colSpan={9} className="py-10 text-center text-base-content/50">
                  {emptyText}
                </td>
              </tr>
            ) : (
              rows.map((r, idx) => (
                <tr key={r[codeField] || idx} className="hover:bg-base-200/45 transition-colors">
                  <td className="py-2.5 px-4">
                    <div className="font-bold text-base-content">{r[nameField]}</div>
                    {r[codeField] && (
                      <span className="font-mono text-[10px] text-base-content/55">
                        {r[codeField]}
                      </span>
                    )}
                  </td>
                  <td className="py-2.5 px-2.5 text-center font-mono font-bold">
                    {r[staffField] ?? 0}
                  </td>
                  <td className="py-2.5 px-2.5 text-center font-mono font-bold text-emerald-600">
                    {r.present_days ?? 0}
                  </td>
                  <td className="py-2.5 px-2.5 text-center font-mono font-bold text-amber-600">
                    {r.late_days ?? 0}
                  </td>
                  <td className="py-2.5 px-2.5 text-center font-mono font-bold text-rose-600">
                    {r.absent_days ?? 0}
                  </td>
                  <td className="py-2.5 px-2.5 text-center font-mono font-bold text-indigo-600">
                    {r.leave_days ?? 0}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono font-semibold">
                    {formatDurationMinutes(r.total_work_minutes, "0m")}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono text-primary font-semibold">
                    {formatDurationMinutes(r.overtime_minutes, "0m")}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono font-bold">
                    <span
                      className={`px-2 py-0.5 rounded-md ${
                        r.attendance_rate_pct >= 90
                          ? "bg-emerald-500/12 text-emerald-700"
                          : r.attendance_rate_pct >= 75
                          ? "bg-amber-500/12 text-amber-700"
                          : "bg-rose-500/12 text-rose-700"
                      }`}
                    >
                      {r.attendance_rate_pct ?? 0}%
                    </span>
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

export default function DepartmentBranchSummaryView({
  departments = [],
  branches = [],
  loading = false,
}) {
  if (loading) {
    return (
      <div className="p-12 rounded-2xl border border-base-200 bg-base-100 flex items-center justify-center">
        <span className="loading loading-spinner loading-md text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <SummaryMatrixTable
        title="Department-Wise Attendance Report"
        icon={Building2}
        rows={departments}
        nameField="department_name"
        codeField="department_code"
        staffField="active_employees"
        emptyText="No active departments match the selected filters."
      />

      <SummaryMatrixTable
        title="Branch-Wise Attendance Report"
        icon={MapPin}
        rows={branches}
        nameField="branch_name"
        codeField="branch_code"
        staffField="assigned_staff_count"
        emptyText="No active branches match the selected filters."
      />
    </div>
  );
}
