import { Link } from "react-router-dom";
import { CalendarClock, MapPin, Clock, Calendar, Edit2, Trash2 } from "lucide-react";
import {
  EMPLOYEE_CODE_BADGE_CLASS,
  formatDate,
  formatTime12h,
  getShiftTheme,
} from "../../shared/utils/employeeHelper.js";
import {
  EmployeeStatusToggle,
  EmployeeEmptyState,
} from "../../shared/components/EmployeeSharedUI.jsx";

export default function ShiftAssignmentCardsView({
  assignments = [],
  statusUpdatingId = null,
  onEdit,
  onDelete,
  onToggleStatus,
  onCreate,
}) {
  if (assignments.length === 0) {
    return (
      <div className="bg-base-100 rounded-2xl border border-base-200 p-6 shadow-xs">
        <EmployeeEmptyState
          icon={CalendarClock}
          title="No shift assignments found"
          description="Assign employees to shifts across branches to build your roster."
          onCreate={onCreate}
          createLabel="Assign Shift"
        />
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
      {assignments.map((row, idx) => {
        const isActive = row.assignment_status === "active";
        const shiftTheme = getShiftTheme(row.shift_name, row.shift_code);

        return (
          <div
            key={row.id}
            className="p-5 rounded-3xl border border-base-200 bg-base-100 hover:border-primary/40 hover:shadow-md transition-all duration-200 flex flex-col justify-between animate-in fade-in-50"
            style={{ animationDelay: `${Math.min(idx * 25, 200)}ms` }}
          >
            <div>
              <div className="flex items-center justify-between gap-2 mb-3">
                <div className="flex items-center gap-1.5">
                  <span className="font-mono text-xs font-bold text-base-content/60 bg-base-200 px-2 py-0.5 rounded-md tabular-nums">
                    #{row.id}
                  </span>
                  {row.employee_code && (
                    <span
                      className={`px-2 py-0.5 rounded-md text-[10px] font-mono font-bold ${EMPLOYEE_CODE_BADGE_CLASS}`}
                    >
                      {row.employee_code}
                    </span>
                  )}
                </div>

                <EmployeeStatusToggle
                  isActive={isActive}
                  disabled={statusUpdatingId === row.id}
                  onToggle={() => onToggleStatus?.(row)}
                  ariaLabel={`Toggle assignment status for ${row.employee_name || row.id}`}
                  compact
                />
              </div>

              <Link
                to={`/employees/${row.employee_id}`}
                className="font-bold text-sm text-base-content hover:text-primary transition-colors block truncate mb-1"
              >
                {row.employee_name || `Employee #${row.employee_id}`}
              </Link>

              <p className="text-xs text-base-content/65 inline-flex items-center gap-1.5 mb-3">
                <MapPin className="w-3.5 h-3.5 text-primary shrink-0" />
                <span>{row.branch_name || `Branch #${row.branch_id}`}</span>
              </p>

              <div className="p-3 rounded-2xl bg-base-200/50 border border-base-300/70 space-y-1.5 mb-3">
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`px-2.5 py-0.5 rounded-lg text-[11px] font-bold border inline-flex items-center gap-1 ${shiftTheme.badge}`}
                  >
                    <Clock className="w-3 h-3" />
                    {row.shift_name || row.shift_code}
                  </span>
                  {row.shift_code && (
                    <span className="font-mono text-[10px] font-bold text-base-content/50">
                      {row.shift_code}
                    </span>
                  )}
                </div>
                {(row.start_time || row.end_time) && (
                  <p className="font-mono text-xs font-bold text-base-content">
                    {formatTime12h(row.start_time)} – {formatTime12h(row.end_time)}
                  </p>
                )}
              </div>
            </div>

            <div className="pt-3 border-t border-base-200 flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1 text-[11px] text-base-content/60 font-medium">
                <Calendar className="w-3 h-3" />
                {formatDate(row.effective_from)} →{" "}
                {row.effective_to ? formatDate(row.effective_to) : "Present"}
              </span>

              <div className="flex items-center gap-1">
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
