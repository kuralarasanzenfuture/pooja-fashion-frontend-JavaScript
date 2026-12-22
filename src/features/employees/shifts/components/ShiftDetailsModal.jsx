import { Link } from "react-router-dom";
import {
  X,
  Clock,
  Building,
  Users,
  Edit2,
  ArrowRight,
  Coffee,
  Timer,
  MapPin,
} from "lucide-react";
import { Button } from "../../../../common/components/ui/buttons/index.js";
import { useModalAnimation } from "../../../../common/hooks/useModalAnimation.js";
import { useShiftAssignmentsByShift } from "../../shift-assignments/hooks/useShiftAssignments.js";
import {
  extractList,
  formatDate,
  formatDateTime,
  formatTime12h,
  formatTime24h,
  calculateShiftNetMinutes,
  formatDurationMinutes,
  getShiftTheme,
} from "../../shared/utils/employeeHelper.js";

export default function ShiftDetailsModal({
  isOpen = false,
  shift = null,
  onClose,
  onEdit,
  onViewAssignments,
}) {
  const { isRendered, handleClose, backdropClasses, cardClasses } = useModalAnimation(
    isOpen && Boolean(shift),
    onClose
  );

  const { data: assignResp, isLoading: loadingAssignments } = useShiftAssignmentsByShift(
    shift?.id,
    { enabled: Boolean(isOpen && shift?.id) }
  );
  const assignments = extractList(assignResp, ["shift_assignments", "assignments"]);

  if (!isRendered || !shift) return null;

  const isActive = Boolean(shift.is_active);
  const theme = getShiftTheme(shift.shift_name, shift.shift_code);
  const netMinutes = calculateShiftNetMinutes(
    shift.start_time,
    shift.end_time,
    shift.break_minutes
  );

  return (
    <div
      className={backdropClasses}
      onClick={(e) => {
        if (e.target === e.currentTarget) handleClose();
      }}
      role="dialog"
      aria-modal="true"
    >
      <div
        className={`w-full max-w-2xl bg-base-100 rounded-3xl border border-base-300 shadow-2xl overflow-hidden flex flex-col max-h-[90vh] ${cardClasses}`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-5 border-b border-base-200 bg-gradient-to-r from-primary/8 via-base-200/50 to-base-100 flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3.5 min-w-0">
            <div
              className={`w-12 h-12 rounded-2xl border flex items-center justify-center shrink-0 ${theme.iconBox}`}
            >
              <Clock className="w-6 h-6" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-lg font-black text-base-content truncate">
                  {shift.shift_name}
                </h3>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-xs font-semibold border ${
                    isActive
                      ? "bg-emerald-50 text-emerald-700 border-emerald-200/80 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800/40"
                      : "bg-rose-50 text-rose-700 border-rose-200/80 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800/40"
                  }`}
                >
                  {isActive ? "Active" : "Inactive"}
                </span>
              </div>
              <div className="flex items-center gap-2 mt-1 flex-wrap">
                <span className="font-mono text-[11px] font-semibold text-base-content/60 bg-base-200 px-2 py-0.5 rounded-md">
                  ID #{shift.id}
                </span>
                <span className={`px-2 py-0.5 rounded-md text-[11px] font-mono font-bold border ${theme.badge}`}>
                  {shift.shift_code}
                </span>
                {shift.company_name && (
                  <span className="inline-flex items-center gap-1 text-xs text-base-content/60">
                    <Building className="w-3 h-3" /> {shift.company_name}
                  </span>
                )}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={handleClose}
            className="p-1.5 rounded-xl text-base-content/50 hover:text-base-content hover:bg-base-200 transition-colors cursor-pointer shrink-0"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-5 overflow-y-auto scrollbar-thin">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="p-4 rounded-2xl bg-base-200/50 border border-base-300">
              <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-base-content/55">
                <Clock className="w-3.5 h-3.5 text-primary" />
                <span>Shift Window</span>
              </div>
              <p className="mt-2 text-sm font-black text-base-content font-mono">
                {formatTime12h(shift.start_time)} – {formatTime12h(shift.end_time)}
              </p>
              <span className="font-mono text-[11px] font-semibold text-base-content/55 block mt-0.5">
                24h: {formatTime24h(shift.start_time)} – {formatTime24h(shift.end_time)}
              </span>
              <span className="text-[11px] text-primary font-semibold mt-0.5 block">
                {formatDurationMinutes(netMinutes)} net work
              </span>
            </div>

            <div className="p-4 rounded-2xl bg-base-200/50 border border-base-300">
              <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-base-content/55">
                <Coffee className="w-3.5 h-3.5 text-amber-600" />
                <span>Break & Grace</span>
              </div>
              <p className="mt-2 text-sm font-black text-base-content">
                {shift.break_label || `${shift.break_minutes ?? 0} min`} break
              </p>
              <span className="text-[11px] text-base-content/60 inline-flex items-center gap-1 mt-0.5">
                <Timer className="w-3 h-3" /> {shift.grace_label || `${shift.grace_minutes ?? 0} min`} grace
              </span>
            </div>

            <div className="p-4 rounded-2xl bg-base-200/50 border border-base-300">
              <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-base-content/55">
                <Users className="w-3.5 h-3.5 text-emerald-600" />
                <span>Active Roster</span>
              </div>
              <p className="mt-2 text-2xl font-black text-base-content tabular-nums">
                {shift.active_assignments_count ??
                  assignments.filter((a) => a.assignment_status === "active").length}
              </p>
              <span className="text-[11px] text-base-content/55 block">assigned staff</span>
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-base-200/40 border border-base-200">
            <span className="text-[11px] font-bold uppercase tracking-wider text-base-content/50 block mb-1">
              Shift Scope & Guidelines
            </span>
            <p className="text-xs sm:text-sm text-base-content/85 leading-relaxed">
              {shift.description || "No description provided for this shift."}
            </p>
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold uppercase tracking-wider text-base-content/60">
                Staff Assigned ({assignments.length})
              </span>
              {onViewAssignments && (
                <button
                  type="button"
                  onClick={() => {
                    handleClose();
                    onViewAssignments(shift);
                  }}
                  className="text-xs font-bold text-primary hover:underline inline-flex items-center gap-1 cursor-pointer"
                >
                  Open in Assignments <ArrowRight className="w-3 h-3" />
                </button>
              )}
            </div>

            {loadingAssignments ? (
              <div className="p-6 text-center">
                <span className="loading loading-spinner loading-sm text-primary" />
              </div>
            ) : assignments.length === 0 ? (
              <div className="p-5 rounded-2xl border border-dashed border-base-300 text-center text-xs text-base-content/55">
                No employees assigned to this shift yet.
              </div>
            ) : (
              <div className="space-y-2 max-h-52 overflow-y-auto scrollbar-thin pr-1">
                {assignments.map((row) => (
                  <div
                    key={row.id}
                    className="flex items-center justify-between gap-3 p-3 rounded-2xl border border-base-200 bg-base-100 text-xs"
                  >
                    <div className="min-w-0">
                      <Link
                        to={`/employees/${row.employee_id}`}
                        onClick={handleClose}
                        className="font-bold text-base-content hover:text-primary transition-colors block truncate"
                      >
                        {row.employee_name || `Employee #${row.employee_id}`}
                      </Link>
                      <div className="flex items-center gap-2 text-[11px] text-base-content/55 mt-0.5 flex-wrap">
                        {row.employee_code && (
                          <span className="font-mono font-semibold">{row.employee_code}</span>
                        )}
                        {row.branch_name && (
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="w-3 h-3" /> {row.branch_name}
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                          row.assignment_status === "active"
                            ? "bg-emerald-50 text-emerald-700 border-emerald-200/80 dark:bg-emerald-950/40 dark:text-emerald-300"
                            : "bg-base-200 text-base-content/60 border-base-300"
                        }`}
                      >
                        {row.assignment_status === "active" ? "Active" : "Inactive"}
                      </span>
                      <span className="block text-[10px] text-base-content/50 mt-1">
                        From {formatDate(row.effective_from)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-base-200 text-[11px] text-base-content/50">
            <span>Created: {formatDateTime(shift.created_at)}</span>
            <span>Updated: {formatDateTime(shift.updated_at)}</span>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-base-200 bg-base-200/35 flex items-center justify-end gap-2.5 shrink-0">
          <Button variant="outline" size="sm" onClick={handleClose}>
            Close
          </Button>
          {onEdit && (
            <Button
              variant="clip-six"
              size="sm"
              icon={Edit2}
              onClick={() => {
                handleClose();
                onEdit(shift);
              }}
            >
              Edit Shift
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
