import { Link } from "react-router-dom";
import { ShieldAlert, Fingerprint } from "lucide-react";
import { EmployeeEmptyState } from "../../shared/components/EmployeeSharedUI.jsx";
import {
  ATTENDANCE_SOURCE_META,
  formatDate,
  formatTimeBoth,
} from "../../shared/utils/employeeHelper.js";

export default function PunchExceptionsReportTable({
  sourceBreakdown = [],
  missingCheckouts = [],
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
    <div className="space-y-4">
      {/* Punch Source Audit Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        {sourceBreakdown.length === 0 ? (
          <div className="sm:col-span-2 lg:col-span-5 p-4 rounded-2xl border border-base-200 bg-base-100 text-xs text-base-content/55 text-center">
            No punch log sources captured in selected date range.
          </div>
        ) : (
          sourceBreakdown.map((src) => {
            const meta = ATTENDANCE_SOURCE_META[src.attendance_source] || {};
            return (
              <div
                key={src.attendance_source}
                className="p-4 rounded-2xl border border-base-200 bg-base-100 shadow-2xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`px-2 py-0.5 rounded-md text-[10.5px] font-bold border ${
                      meta.badge || "bg-base-200 border-base-300 text-base-content"
                    }`}
                  >
                    {meta.label || src.attendance_source}
                  </span>
                  <Fingerprint className="w-4 h-4 text-base-content/35" />
                </div>
                <div className="mt-2.5 text-xl font-black font-mono text-base-content">
                  {src.total_logs} logs
                </div>
                <p className="text-[11px] text-base-content/55 mt-0.5 font-mono">
                  In: {src.check_in_logs} · Out: {src.check_out_logs}
                </p>
              </div>
            );
          })
        )}
      </div>

      {/* Open / Missing Check-Out Register */}
      <div className="bg-base-100 rounded-2xl border border-base-200 overflow-hidden shadow-xs">
        <div className="px-4 py-3 border-b border-base-200 bg-base-200/35 flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs font-bold text-base-content">
            <ShieldAlert className="w-4 h-4 text-amber-600" />
            <span>Missing / Pending Check-Outs</span>
          </div>
          <span className="text-[11px] font-semibold text-base-content/55">
            {missingCheckouts.length} pending
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-base-200 bg-base-200/50 text-[11px] font-bold uppercase tracking-wider text-base-content/60">
                <th className="py-3 px-4 whitespace-nowrap">Date</th>
                <th className="py-3 px-3 min-w-[180px]">Employee</th>
                <th className="py-3 px-3 hidden md:table-cell">Branch &amp; Shift</th>
                <th className="py-3 px-3 whitespace-nowrap">Checked In At (12h / 24h)</th>
                <th className="py-3 px-3 whitespace-nowrap">Late Mins</th>
                <th className="py-3 px-3">Remarks</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-base-200/80 text-xs">
              {missingCheckouts.length === 0 ? (
                <tr>
                  <td colSpan={6}>
                    <EmployeeEmptyState
                      icon={ShieldAlert}
                      title="No missing check-outs found"
                      description="All employees who checked in during this period also recorded a check-out."
                    />
                  </td>
                </tr>
              ) : (
                missingCheckouts.map((row) => (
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
                        {row.employee_code}
                        {row.department_name ? ` · ${row.department_name}` : ""}
                      </span>
                    </td>
                    <td className="py-3 px-3 hidden md:table-cell">
                      <div className="font-medium text-base-content/85">
                        {row.branch_name || "—"}
                      </div>
                      <div className="text-[11px] text-base-content/50">
                        {row.shift_name || "—"}
                      </div>
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap font-mono font-bold text-emerald-700">
                      {formatTimeBoth(row.check_in_time)}
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap font-mono">
                      {row.late_minutes > 0 ? (
                        <span className="px-2 py-0.5 rounded-md bg-amber-500/12 text-amber-700 font-bold">
                          +{row.late_minutes}m
                        </span>
                      ) : (
                        <span className="text-base-content/40">On time</span>
                      )}
                    </td>
                    <td className="py-3 px-3 text-base-content/65 max-w-xs truncate">
                      {row.remarks || "Pending check-out punch"}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
