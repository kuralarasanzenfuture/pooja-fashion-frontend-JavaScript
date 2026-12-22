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

export default function ShiftCardsView({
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
  if (shifts.length === 0) {
    return (
      <div className="bg-base-100 rounded-2xl border border-base-200 p-6 shadow-xs">
        <EmployeeEmptyState
          icon={Clock}
          title="No work shifts found"
          description="Try adjusting your filters or seed the standard store shifts."
          onSeedDefaults={onSeedDefaults}
          onCreate={onCreate}
          createLabel="New Shift"
        />
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
      {shifts.map((shift, idx) => {
        const isActive = Boolean(shift.is_active);
        const theme = getShiftTheme(shift.shift_name, shift.shift_code);
        const netMinutes = calculateShiftNetMinutes(
          shift.start_time,
          shift.end_time,
          shift.break_minutes
        );

        return (
          <div
            key={shift.id}
            onClick={() => onView?.(shift)}
            className="p-5 rounded-3xl border border-base-200 bg-base-100 hover:border-primary/40 hover:shadow-md transition-all duration-200 flex flex-col justify-between cursor-pointer animate-in fade-in-50"
            style={{ animationDelay: `${Math.min(idx * 25, 200)}ms` }}
          >
            <div>
              <div className="flex items-center justify-between gap-2 mb-3">
                <div className="flex items-center gap-1.5 min-w-0">
                  <span className="font-mono text-xs font-bold text-base-content/60 bg-base-200 px-2 py-0.5 rounded-md tabular-nums">
                    #{shift.id}
                  </span>
                  {shift.company_name && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[10px] font-semibold bg-base-200 text-base-content/70 border border-base-300 truncate max-w-[130px]">
                      <Building className="w-2.5 h-2.5 text-primary shrink-0" />
                      <span className="truncate">{shift.company_name}</span>
                    </span>
                  )}
                </div>

                <EmployeeStatusToggle
                  isActive={isActive}
                  disabled={statusUpdatingId === shift.id}
                  onToggle={() => onToggleStatus?.(shift)}
                  ariaLabel={`Toggle status for ${shift.shift_name}`}
                  compact
                />
              </div>

              <div className="flex items-start gap-3 mb-3">
                <div
                  className={`w-10 h-10 rounded-2xl border flex items-center justify-center shrink-0 ${theme.iconBox}`}
                >
                  <Clock className="w-5 h-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <h3 className="font-bold text-base-content truncate">{shift.shift_name}</h3>
                  <div className="mt-1">
                    <EmployeeCodeCopyBadge
                      code={shift.shift_code}
                      badgeClass={theme.badge}
                      copyKey={`shift-${shift.id}`}
                      copiedKey={copiedKey}
                      onCopyText={onCopyText}
                      tooltipLabel="Copy shift code"
                    />
                  </div>
                </div>
              </div>

              <p className="text-xs text-base-content/65 line-clamp-2 mb-3 min-h-[2rem]">
                {shift.description || "Store work shift schedule"}
              </p>

              <div className="grid grid-cols-2 gap-2 p-3 rounded-2xl bg-base-200/50 border border-base-300/70 mb-3 text-xs">
                <div>
                  <span className="text-[10px] uppercase tracking-wider text-base-content/50 font-bold block">
                    Timings ({formatDurationMinutes(netMinutes)})
                  </span>
                  <span className="font-mono font-bold text-base-content mt-0.5 block">
                    {formatTime12h(shift.start_time)} – {formatTime12h(shift.end_time)}
                  </span>
                  <span className="font-mono text-[10.5px] font-medium text-base-content/55 block">
                    24h: {formatTime24h(shift.start_time)} – {formatTime24h(shift.end_time)}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onViewAssignments?.(shift);
                  }}
                  className="text-left hover:text-primary transition-colors cursor-pointer"
                >
                  <span className="text-[10px] uppercase tracking-wider text-base-content/50 font-bold block">
                    Assigned Staff
                  </span>
                  <span className="font-bold text-base-content flex items-center gap-1 mt-0.5 tabular-nums">
                    <Users className="w-3 h-3 text-emerald-600" />
                    {shift.active_assignments_count ?? 0} active
                  </span>
                </button>
              </div>
            </div>

            <div
              className="pt-3 border-t border-base-200 flex items-center justify-between gap-2"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center gap-2 text-[11px] font-semibold text-base-content/60">
                <span className="inline-flex items-center gap-1">
                  <Coffee className="w-3 h-3 text-amber-600" />
                  {shift.break_minutes ?? 0}m
                </span>
                <span className="inline-flex items-center gap-1">
                  <Timer className="w-3 h-3 text-indigo-600" />
                  {shift.grace_minutes ?? 0}m grace
                </span>
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => onView?.(shift)}
                  className="p-1.5 rounded-xl hover:bg-base-200 text-base-content/60 hover:text-base-content cursor-pointer"
                  title="View Details"
                >
                  <Eye className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onEdit?.(shift)}
                  className="p-1.5 rounded-xl hover:bg-primary/10 text-base-content/60 hover:text-primary cursor-pointer"
                  title="Edit"
                >
                  <Edit2 className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onDelete?.(shift)}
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
