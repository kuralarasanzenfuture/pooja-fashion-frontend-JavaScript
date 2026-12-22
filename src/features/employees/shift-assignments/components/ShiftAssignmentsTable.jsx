import { Link } from "react-router-dom";
import {
  CalendarClock,
  MapPin,
  Clock,
  Calendar,
  Edit2,
  Trash2,
} from "lucide-react";
import {
  EMPLOYEE_CODE_BADGE_CLASS,
  formatDate,
  formatTime12h,
  formatTime24h,
  getShiftTheme,
} from "../../shared/utils/employeeHelper.js";
import {
  EmployeeStatusToggle,
  EmployeeEmptyState,
} from "../../shared/components/EmployeeSharedUI.jsx";

export default function ShiftAssignmentsTable({
  assignments = [],
  statusUpdatingId = null,
  onEdit,
  onDelete,
  onToggleStatus,
  onCreate,
}) {
  return (
    <div className="bg-base-100 rounded-2xl border border-base-200 overflow-hidden shadow-xs">
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-base-200 bg-base-200/50 text-[11px] font-bold uppercase tracking-wider text-base-content/60 select-none">
              <th className="py-3.5 px-4 text-center w-16 whitespace-nowrap">ID</th>
              <th className="py-3.5 px-4 min-w-[200px]">Employee</th>
              <th className="py-3.5 px-4 whitespace-nowrap">Branch</th>
              <th className="py-3.5 px-4 whitespace-nowrap">Assigned Shift & Timings</th>
              <th className="py-3.5 px-4 whitespace-nowrap hidden md:table-cell">Effective Period</th>
              <th className="py-3.5 px-4 w-36 whitespace-nowrap">Status</th>
              <th className="py-3.5 px-4 text-right w-24 whitespace-nowrap">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-base-200/80 text-xs sm:text-sm">
            {assignments.length === 0 ? (
              <tr>
                <td colSpan={7}>
                  <EmployeeEmptyState
                    icon={CalendarClock}
                    title="No shift assignments found"
                    description="Assign employees to store shifts at a specific branch with effective start dates."
                    onCreate={onCreate}
                    createLabel="Assign Shift"
                  />
                </td>
              </tr>
            ) : (
              assignments.map((row, idx) => {
                const isActive = row.assignment_status === "active";
                const shiftTheme = getShiftTheme(row.shift_name, row.shift_code);

                return (
                  <tr
                    key={row.id}
                    className="hover:bg-base-200/50 transition-colors animate-in fade-in-50 duration-150"
                    style={{ animationDelay: `${Math.min(idx * 20, 150)}ms` }}
                  >
                    <td className="py-3.5 px-4 text-center">
                      <span className="font-mono text-xs font-semibold text-base-content/60 bg-base-200 px-2 py-0.5 rounded-md tabular-nums">
                        #{row.id}
                      </span>
                    </td>

                    <td className="py-3.5 px-4">
                      <Link
                        to={`/employees/${row.employee_id}`}
                        className="group block min-w-0"
                      >
                        <div className="font-bold text-base-content group-hover:text-primary transition-colors truncate">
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

                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5 font-semibold text-xs text-base-content">
                        <MapPin className="w-3.5 h-3.5 text-primary shrink-0" />
                        <span>{row.branch_name || `Branch #${row.branch_id}`}</span>
                      </div>
                      {row.branch_code && (
                        <span className="block font-mono text-[10px] text-base-content/50 mt-0.5 pl-5">
                          {row.branch_code}
                        </span>
                      )}
                    </td>

                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        <span
                          className={`px-2.5 py-0.5 rounded-lg text-[11px] font-bold border inline-flex items-center gap-1.5 ${shiftTheme.badge}`}
                        >
                          <Clock className="w-3 h-3" />
                          {row.shift_name || row.shift_code}
                        </span>
                      </div>
                      {(row.start_time || row.end_time) && (
                        <div className="font-mono text-[11px] text-base-content/70 mt-1 leading-tight">
                          <span>
                            {formatTime12h(row.start_time)} – {formatTime12h(row.end_time)}
                          </span>
                          <span className="block text-[10px] text-base-content/50 mt-0.5">
                            24h: {formatTime24h(row.start_time)} – {formatTime24h(row.end_time)}
                          </span>
                        </div>
                      )}
                    </td>

                    <td className="py-3.5 px-4 whitespace-nowrap hidden md:table-cell">
                      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-base-content/80">
                        <Calendar className="w-3.5 h-3.5 text-base-content/45" />
                        {formatDate(row.effective_from)} →{" "}
                        {row.effective_to ? formatDate(row.effective_to) : "Present"}
                      </span>
                    </td>

                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <EmployeeStatusToggle
                        isActive={isActive}
                        disabled={statusUpdatingId === row.id}
                        onToggle={() => onToggleStatus?.(row)}
                        ariaLabel={`Toggle assignment status for ${row.employee_name || row.id}`}
                      />
                    </td>

                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <div className="flex items-center justify-end gap-1">
                        <div className="tooltip tooltip-left" data-tip="Edit Assignment">
                          <button
                            type="button"
                            onClick={() => onEdit?.(row)}
                            className="p-1.5 rounded-xl hover:bg-primary/10 text-base-content/60 hover:text-primary transition-colors cursor-pointer"
                            aria-label="Edit Shift Assignment"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                        </div>
                        <div className="tooltip tooltip-left tooltip-error" data-tip="Delete Assignment">
                          <button
                            type="button"
                            onClick={() => onDelete?.(row)}
                            className="p-1.5 rounded-xl hover:bg-rose-500/10 text-base-content/60 hover:text-rose-600 transition-colors cursor-pointer"
                            aria-label="Delete Shift Assignment"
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
