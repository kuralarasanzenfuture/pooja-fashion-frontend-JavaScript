import { Clock, Building, Users, Eye, Edit2, Trash2, Coffee, Timer } from "lucide-react";
import {
  getShiftTheme,
  formatTime12h,
  formatTime24h,
  calculateShiftNetMinutes,
  formatDurationMinutes,
} from "../../shared/utils/employeeHelper.js";
import {
  EmployeeCodeCopyBadge,
  EmployeeStatusToggle,
  EmployeeEmptyState,
} from "../../shared/components/EmployeeSharedUI.jsx";

export default function ShiftsTable({
  shifts = [],
  copiedKey = null,
  statusUpdatingId = null,
  onCopyText,
  onView,
  onEdit,
  onDelete,
  onToggleStatus,
  onViewAssignments,
  onSeedDefaults,
  onCreate,
}) {
  return (
    <div className="bg-base-100 rounded-2xl border border-base-200 overflow-hidden shadow-xs">
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-base-200 bg-base-200/50 text-[11px] font-bold uppercase tracking-wider text-base-content/60 select-none">
              <th className="py-3.5 px-4 text-center w-16 whitespace-nowrap">ID</th>
              <th className="py-3.5 px-4 whitespace-nowrap">Code</th>
              <th className="py-3.5 px-4 min-w-[200px]">Shift Name</th>
              <th className="py-3.5 px-4 whitespace-nowrap">Timings & Duration</th>
              <th className="py-3.5 px-4 whitespace-nowrap hidden md:table-cell">Break / Grace</th>
              <th className="py-3.5 px-4 text-center whitespace-nowrap">Assigned Staff</th>
              <th className="py-3.5 px-4 hidden lg:table-cell">Company</th>
              <th className="py-3.5 px-4 w-36 whitespace-nowrap">Status</th>
              <th className="py-3.5 px-4 text-right w-28 whitespace-nowrap">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-base-200/80 text-xs sm:text-sm">
            {shifts.length === 0 ? (
              <tr>
                <td colSpan={9}>
                  <EmployeeEmptyState
                    icon={Clock}
                    title="No work shifts found"
                    description="Seed the standard store shifts (MORNING, EVENING, GENERAL) or create a custom shift."
                    onSeedDefaults={onSeedDefaults}
                    onCreate={onCreate}
                    createLabel="New Shift"
                  />
                </td>
              </tr>
            ) : (
              shifts.map((shift, idx) => {
                const isActive = Boolean(shift.is_active);
                const theme = getShiftTheme(shift.shift_name, shift.shift_code);
                const netMinutes = calculateShiftNetMinutes(
                  shift.start_time,
                  shift.end_time,
                  shift.break_minutes
                );

                return (
                  <tr
                    key={shift.id}
                    onClick={() => onView?.(shift)}
                    className="hover:bg-base-200/50 transition-colors cursor-pointer group animate-in fade-in-50 duration-150"
                    style={{ animationDelay: `${Math.min(idx * 20, 150)}ms` }}
                  >
                    <td className="py-3.5 px-4 text-center">
                      <span className="font-mono text-xs font-semibold text-base-content/60 bg-base-200 px-2 py-0.5 rounded-md tabular-nums">
                        #{shift.id}
                      </span>
                    </td>

                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <EmployeeCodeCopyBadge
                        code={shift.shift_code}
                        badgeClass={theme.badge}
                        copyKey={`shift-${shift.id}`}
                        copiedKey={copiedKey}
                        onCopyText={onCopyText}
                        tooltipLabel="Copy shift code"
                      />
                    </td>

                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-3">
                        <div
                          className={`w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 ${theme.iconBox}`}
                        >
                          <Clock className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <div className="font-bold text-base-content group-hover:text-primary transition-colors">
                            {shift.shift_name}
                          </div>
                          <p
                            className="text-xs text-base-content/60 line-clamp-1 max-w-xs mt-0.5"
                            title={shift.description || ""}
                          >
                            {shift.description || "Store shift schedule"}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <div className="font-mono text-xs font-bold text-base-content">
                        {formatTime12h(shift.start_time)} – {formatTime12h(shift.end_time)}
                      </div>
                      <div className="font-mono text-[10.5px] font-medium text-base-content/55 mt-0.5">
                        24h: {formatTime24h(shift.start_time)} – {formatTime24h(shift.end_time)}
                      </div>
                      <span className="inline-flex items-center gap-1 mt-0.5 text-[11px] font-semibold text-primary">
                        Net {formatDurationMinutes(netMinutes)}
                      </span>
                    </td>

                    <td className="py-3.5 px-4 whitespace-nowrap hidden md:table-cell">
                      <div className="flex items-center gap-1.5 text-[11px] font-semibold">
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-base-200 text-base-content/75">
                          <Coffee className="w-3 h-3 text-amber-600" />
                          {shift.break_label || `${shift.break_minutes ?? 0} min`}
                        </span>
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-base-200 text-base-content/75">
                          <Timer className="w-3 h-3 text-indigo-600" />
                          {shift.grace_label || `${shift.grace_minutes ?? 0} min`}
                        </span>
                      </div>
                    </td>

                    <td
                      className="py-3.5 px-4 text-center"
                      onClick={(e) => {
                        e.stopPropagation();
                        onViewAssignments?.(shift);
                      }}
                    >
                      <button
                        type="button"
                        className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-primary/10 text-primary border border-primary/20 hover:bg-primary hover:text-primary-content transition-colors cursor-pointer tabular-nums"
                        title="View assigned staff for this shift"
                      >
                        <Users className="w-3 h-3" />
                        {shift.active_assignments_count ?? 0}
                      </button>
                    </td>

                    <td className="py-3.5 px-4 hidden lg:table-cell">
                      {shift.company_name ? (
                        <span className="inline-flex items-center gap-1.5 text-xs text-base-content/80 font-medium">
                          <Building className="w-3.5 h-3.5 text-base-content/40 shrink-0" />
                          <span className="truncate max-w-[140px]">{shift.company_name}</span>
                        </span>
                      ) : (
                        <span className="text-xs text-base-content/40">—</span>
                      )}
                    </td>

                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <EmployeeStatusToggle
                        isActive={isActive}
                        disabled={statusUpdatingId === shift.id}
                        onToggle={() => onToggleStatus?.(shift)}
                        ariaLabel={`Toggle status for ${shift.shift_name}`}
                      />
                    </td>

                    <td
                      className="py-3.5 px-4 text-right whitespace-nowrap"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="flex items-center justify-end gap-1">
                        <div className="tooltip tooltip-left" data-tip="View Details">
                          <button
                            type="button"
                            onClick={() => onView?.(shift)}
                            className="p-1.5 rounded-xl hover:bg-base-200 text-base-content/60 hover:text-base-content transition-colors cursor-pointer"
                            aria-label="View Shift"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                        </div>
                        <div className="tooltip tooltip-left" data-tip="Edit Shift">
                          <button
                            type="button"
                            onClick={() => onEdit?.(shift)}
                            className="p-1.5 rounded-xl hover:bg-primary/10 text-base-content/60 hover:text-primary transition-colors cursor-pointer"
                            aria-label="Edit Shift"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                        </div>
                        <div className="tooltip tooltip-left tooltip-error" data-tip="Delete Shift">
                          <button
                            type="button"
                            onClick={() => onDelete?.(shift)}
                            className="p-1.5 rounded-xl hover:bg-rose-500/10 text-base-content/60 hover:text-rose-600 transition-colors cursor-pointer"
                            aria-label="Delete Shift"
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
