import { Link } from "react-router-dom";
import { UserCheck, MapPin, Clock, Eye, Edit2, Trash2 } from "lucide-react";
import {
  ATTENDANCE_STATUS_META,
  EMPLOYEE_CODE_BADGE_CLASS,
  formatDate,
  formatDurationMinutes,
  formatTime12h,
  formatTime24h,
} from "../../shared/utils/employeeHelper.js";
import { EmployeeEmptyState } from "../../shared/components/EmployeeSharedUI.jsx";

export default function AttendanceCardsView({
  records = [],
  onView,
  onEdit,
  onDelete,
  onCreate,
}) {
  if (records.length === 0) {
    return (
      <div className="bg-base-100 rounded-2xl border border-base-200 p-6 shadow-xs">
        <EmployeeEmptyState
          icon={UserCheck}
          title="No attendance records found"
          description="Try adjusting your date filters or mark daily employee attendance."
          onCreate={onCreate}
          createLabel="Mark Attendance"
        />
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
      {records.map((row, idx) => {
        const statusMeta =
          ATTENDANCE_STATUS_META[row.attendance_status] ||
          ATTENDANCE_STATUS_META.present;

        return (
          <div
            key={row.id}
            onClick={() => onView?.(row)}
            className="p-5 rounded-3xl border border-base-200 bg-base-100 hover:border-primary/40 hover:shadow-md transition-all duration-200 flex flex-col justify-between cursor-pointer animate-in fade-in-50"
            style={{ animationDelay: `${Math.min(idx * 25, 200)}ms` }}
          >
            <div>
              <div className="flex items-center justify-between gap-2 mb-3">
                <span className="font-mono text-xs font-bold text-base-content/60 bg-base-200 px-2 py-0.5 rounded-md tabular-nums">
                  {formatDate(row.attendance_date)}
                </span>
                <span
                  className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${statusMeta.badge}`}
                >
                  <span className={`w-1.5 h-1.5 rounded-full ${statusMeta.dot}`} />
                  {statusMeta.label}
                </span>
              </div>

              <div className="mb-3" onClick={(e) => e.stopPropagation()}>
                <Link
                  to={`/employees/${row.employee_id}`}
                  className="font-bold text-sm text-base-content hover:text-primary transition-colors block truncate"
                >
                  {row.employee_name || `Employee #${row.employee_id}`}
                </Link>
                <div className="flex items-center gap-2 mt-1 flex-wrap text-[11px]">
                  {row.employee_code && (
                    <span
                      className={`px-2 py-0.5 rounded-md font-mono font-bold ${EMPLOYEE_CODE_BADGE_CLASS}`}
                    >
                      {row.employee_code}
                    </span>
                  )}
                  <span className="inline-flex items-center gap-1 text-base-content/60">
                    <MapPin className="w-3 h-3 text-primary" />
                    {row.branch_name || `Branch #${row.branch_id}`}
                  </span>
                </div>
              </div>

              <div className="p-3 rounded-2xl bg-base-200/50 border border-base-300/70 space-y-2 mb-3 text-xs">
                <div className="flex items-center justify-between">
                  <span className="inline-flex flex-wrap items-center gap-1 font-mono font-bold text-base-content">
                    <Clock className="w-3.5 h-3.5 text-primary shrink-0" />
                    <span>
                      {row.check_in_time ? formatTime12h(row.check_in_time) : "—"} →{" "}
                      {row.check_out_time ? formatTime12h(row.check_out_time) : "—"}
                    </span>
                    {(row.check_in_time || row.check_out_time) && (
                      <span className="text-[10.5px] font-medium text-base-content/55">
                        ({row.check_in_time ? formatTime24h(row.check_in_time) : "—"} →{" "}
                        {row.check_out_time ? formatTime24h(row.check_out_time) : "—"})
                      </span>
                    )}
                  </span>
                  <span className="font-mono font-bold text-primary">
                    {formatDurationMinutes(row.total_work_minutes)}
                  </span>
                </div>

                {(Number(row.late_minutes) > 0 || Number(row.overtime_minutes) > 0) && (
                  <div className="flex items-center gap-2 text-[11px] font-mono font-bold">
                    {Number(row.late_minutes) > 0 && (
                      <span className="text-amber-600 dark:text-amber-400">
                        Late: {row.late_minutes}m
                      </span>
                    )}
                    {Number(row.overtime_minutes) > 0 && (
                      <span className="text-emerald-600 dark:text-emerald-400">
                        OT: {row.overtime_minutes}m
                      </span>
                    )}
                  </div>
                )}
              </div>
            </div>

            <div
              className="pt-3 border-t border-base-200 flex items-center justify-between gap-2"
              onClick={(e) => e.stopPropagation()}
            >
              <span className="text-[11px] text-base-content/55 truncate">
                {row.shift_name || "No assigned shift"}
              </span>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => onView?.(row)}
                  className="p-1.5 rounded-xl hover:bg-base-200 text-base-content/60 hover:text-base-content cursor-pointer"
                  title="View"
                >
                  <Eye className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onEdit?.(row)}
                  className="p-1.5 rounded-xl hover:bg-primary/10 text-base-content/60 hover:text-primary cursor-pointer"
                  title="Edit"
                >
                  <Edit2 className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onDelete?.(row)}
                  className="p-1.5 rounded-xl hover:bg-rose-500/10 text-base-content/60 hover:text-rose-600 cursor-pointer"
                  title="Delete"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
