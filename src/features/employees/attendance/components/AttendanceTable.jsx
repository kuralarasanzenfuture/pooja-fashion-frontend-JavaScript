import { Link } from "react-router-dom";
import { UserCheck, MapPin, Clock, Eye, Edit2, Trash2 } from "lucide-react";
import {
  ATTENDANCE_STATUS_META,
  EMPLOYEE_CODE_BADGE_CLASS,
  formatDate,
  formatDurationMinutes,
  formatTime12h,
  formatTime24h,
  getShiftTheme,
} from "../../shared/utils/employeeHelper.js";
import { EmployeeEmptyState } from "../../shared/components/EmployeeSharedUI.jsx";

export default function AttendanceTable({
  records = [],
  onView,
  onEdit,
  onDelete,
  onCreate,
}) {
  return (
    <div className="bg-base-100 rounded-2xl border border-base-200 overflow-hidden shadow-xs">
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-base-200 bg-base-200/50 text-[11px] font-bold uppercase tracking-wider text-base-content/60 select-none">
              <th className="py-3.5 px-4 text-center w-16 whitespace-nowrap">ID</th>
              <th className="py-3.5 px-4 whitespace-nowrap">Date</th>
              <th className="py-3.5 px-4 min-w-[190px]">Employee</th>
              <th className="py-3.5 px-4 hidden md:table-cell whitespace-nowrap">Branch</th>
              <th className="py-3.5 px-4 hidden lg:table-cell whitespace-nowrap">Shift</th>
              <th className="py-3.5 px-4 whitespace-nowrap">Check-In / Out</th>
              <th className="py-3.5 px-4 whitespace-nowrap">Work / Late / OT</th>
              <th className="py-3.5 px-4 whitespace-nowrap">Status</th>
              <th className="py-3.5 px-4 text-right w-28 whitespace-nowrap">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-base-200/80 text-xs sm:text-sm">
            {records.length === 0 ? (
              <tr>
                <td colSpan={9}>
                  <EmployeeEmptyState
                    icon={UserCheck}
                    title="No attendance records found"
                    description="Mark daily attendance, record punch logs, or apply bulk register entries to populate attendance records."
                    onCreate={onCreate}
                    createLabel="Mark Attendance"
                  />
                </td>
              </tr>
            ) : (
              records.map((row, idx) => {
                const statusMeta =
                  ATTENDANCE_STATUS_META[row.attendance_status] ||
                  ATTENDANCE_STATUS_META.present;
                const shiftTheme = row.shift_name
                  ? getShiftTheme(row.shift_name, row.shift_code)
                  : null;

                return (
                  <tr
                    key={row.id}
                    onClick={() => onView?.(row)}
                    className="hover:bg-base-200/50 transition-colors cursor-pointer group animate-in fade-in-50 duration-150"
                    style={{ animationDelay: `${Math.min(idx * 20, 150)}ms` }}
                  >
                    <td className="py-3.5 px-4 text-center">
                      <span className="font-mono text-xs font-semibold text-base-content/60 bg-base-200 px-2 py-0.5 rounded-md tabular-nums">
                        #{row.id}
                      </span>
                    </td>

                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span className="font-bold text-xs text-base-content">
                        {formatDate(row.attendance_date)}
                      </span>
                    </td>

                    <td className="py-3.5 px-4" onClick={(e) => e.stopPropagation()}>
                      <Link
                        to={`/employees/${row.employee_id}`}
                        className="group/link block min-w-0"
                      >
                        <div className="font-bold text-base-content group-hover/link:text-primary transition-colors truncate">
                          {row.employee_name || `Employee #${row.employee_id}`}
                        </div>
                        {row.employee_code && (
                          <span
                            className={`inline-block mt-0.5 px-2 py-0.5 rounded-md text-[10px] font-mono font-bold ${EMPLOYEE_CODE_BADGE_CLASS}`}
                          >
                            {row.employee_code}
                          </span>
                        )}
                      </Link>
                    </td>

                    <td className="py-3.5 px-4 hidden md:table-cell whitespace-nowrap">
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-base-content/80">
                        <MapPin className="w-3.5 h-3.5 text-primary shrink-0" />
                        {row.branch_name || `Branch #${row.branch_id}`}
                      </span>
                    </td>

                    <td className="py-3.5 px-4 hidden lg:table-cell whitespace-nowrap">
                      {row.shift_name ? (
                        <span
                          className={`px-2.5 py-0.5 rounded-lg text-[11px] font-bold border ${shiftTheme?.badge}`}
                        >
                          {row.shift_name}
                        </span>
                      ) : (
                        <span className="text-xs text-base-content/40">—</span>
                      )}
                    </td>

                    <td className="py-3.5 px-4 whitespace-nowrap">
                      {row.check_in_time || row.check_out_time ? (
                        <div className="font-mono text-xs font-semibold text-base-content inline-flex items-center gap-1.5">
                          <Clock className="w-3.5 h-3.5 text-primary shrink-0" />
                          <div className="leading-tight">
                            <span>
                              {row.check_in_time ? formatTime12h(row.check_in_time) : "—"} →{" "}
                              {row.check_out_time ? formatTime12h(row.check_out_time) : "—"}
                            </span>
                            {(row.check_in_time || row.check_out_time) && (
                              <span className="block text-[10.5px] font-medium text-base-content/55 mt-0.5">
                                24h: {row.check_in_time ? formatTime24h(row.check_in_time) : "—"} →{" "}
                                {row.check_out_time ? formatTime24h(row.check_out_time) : "—"}
                              </span>
                            )}
                          </div>
                        </div>
                      ) : (
                        <span className="text-xs text-base-content/40">—</span>
                      )}
                    </td>

                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <div className="flex items-center gap-1.5 font-mono text-[11px] font-bold">
                        <span className="px-2 py-0.5 rounded-md bg-base-200 text-base-content">
                          {formatDurationMinutes(row.total_work_minutes)}
                        </span>
                        {Number(row.late_minutes) > 0 && (
                          <span className="px-2 py-0.5 rounded-md bg-amber-500/12 text-amber-700 dark:text-amber-300">
                            +{row.late_minutes}m late
                          </span>
                        )}
                        {Number(row.overtime_minutes) > 0 && (
                          <span className="px-2 py-0.5 rounded-md bg-emerald-500/12 text-emerald-700 dark:text-emerald-300">
                            +{row.overtime_minutes}m OT
                          </span>
                        )}
                      </div>
                    </td>

                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${statusMeta.badge}`}
                      >
                        <span className={`w-1.5 h-1.5 rounded-full ${statusMeta.dot}`} />
                        {statusMeta.label}
                      </span>
                    </td>

                    <td
                      className="py-3.5 px-4 text-right whitespace-nowrap"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="flex items-center justify-end gap-1">
                        <div className="tooltip tooltip-left" data-tip="View Breakdown">
                          <button
                            type="button"
                            onClick={() => onView?.(row)}
                            className="p-1.5 rounded-xl hover:bg-base-200 text-base-content/60 hover:text-base-content transition-colors cursor-pointer"
                            aria-label="View Attendance"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                        </div>
                        <div className="tooltip tooltip-left" data-tip="Edit Record">
                          <button
                            type="button"
                            onClick={() => onEdit?.(row)}
                            className="p-1.5 rounded-xl hover:bg-primary/10 text-base-content/60 hover:text-primary transition-colors cursor-pointer"
                            aria-label="Edit Attendance"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                        </div>
                        <div className="tooltip tooltip-left tooltip-error" data-tip="Delete Record">
                          <button
                            type="button"
                            onClick={() => onDelete?.(row)}
                            className="p-1.5 rounded-xl hover:bg-rose-500/10 text-base-content/60 hover:text-rose-600 transition-colors cursor-pointer"
                            aria-label="Delete Attendance"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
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
