import {
  X,
  Building2,
  Building,
  Users,
  Briefcase,
  Edit2,
  ArrowRight,
  Clock,
} from "lucide-react";
import { Button } from "../../../../common/components/ui/buttons/index.js";
import { useModalAnimation } from "../../../../common/hooks/useModalAnimation.js";
import { useDesignationsByDepartment } from "../../designations/hooks/useDesignations.js";
import {
  extractList,
  formatDateTime,
  getDepartmentTheme,
  EMPLOYEE_CODE_BADGE_CLASS,
} from "../../shared/utils/employeeHelper.js";

export default function DepartmentDetailsModal({
  isOpen = false,
  department = null,
  onClose,
  onEdit,
  onViewDesignations,
}) {
  const { isRendered, handleClose, backdropClasses, cardClasses } = useModalAnimation(
    isOpen && Boolean(department),
    onClose
  );

  const { data: desigResp, isLoading: loadingDesigs } = useDesignationsByDepartment(
    department?.id,
    { enabled: Boolean(isOpen && department?.id) }
  );
  const linkedDesignations = extractList(desigResp, ["designations"]);

  if (!isRendered || !department) return null;

  const isActive = Boolean(department.is_active);
  const theme = getDepartmentTheme(department.department_name, department.department_code);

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
              <Building2 className="w-6 h-6" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-lg font-black text-base-content truncate">
                  {department.department_name}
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
                  ID #{department.id}
                </span>
                <span
                  className={`px-2 py-0.5 rounded-md text-[11px] font-mono font-bold border ${theme.badge}`}
                >
                  {department.department_code}
                </span>
                {department.company_name && (
                  <span className="inline-flex items-center gap-1 text-xs text-base-content/60">
                    <Building className="w-3 h-3" /> {department.company_name}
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
          <div className="grid grid-cols-2 gap-3">
            <div className="p-4 rounded-2xl bg-base-200/50 border border-base-300">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-base-content/55">
                <Briefcase className="w-3.5 h-3.5 text-primary" />
                <span>Designations</span>
              </div>
              <p className="mt-2 text-2xl font-black text-base-content tabular-nums">
                {department.designations_count ?? linkedDesignations.length}
              </p>
            </div>
            <div className="p-4 rounded-2xl bg-base-200/50 border border-base-300">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-base-content/55">
                <Users className="w-3.5 h-3.5 text-emerald-600" />
                <span>Assigned Staff</span>
              </div>
              <p className="mt-2 text-2xl font-black text-base-content tabular-nums">
                {department.employees_count ?? 0}
              </p>
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-base-200/40 border border-base-200">
            <span className="text-[11px] font-bold uppercase tracking-wider text-base-content/55 block mb-1">
              Department Scope & Notes
            </span>
            <p className="text-xs sm:text-sm text-base-content/80 leading-relaxed">
              {department.description || "No description provided for this department."}
            </p>
          </div>

          {/* Linked Designations */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-base-content/60">
                Linked Designations ({linkedDesignations.length})
              </span>
              {onViewDesignations && (
                <button
                  type="button"
                  onClick={() => {
                    handleClose();
                    onViewDesignations(department);
                  }}
                  className="inline-flex items-center gap-1 text-xs font-bold text-primary hover:underline cursor-pointer"
                >
                  <span>Open in Designations</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {loadingDesigs ? (
              <div className="p-6 rounded-2xl border border-base-200 flex items-center justify-center">
                <span className="loading loading-spinner loading-sm text-primary" />
              </div>
            ) : linkedDesignations.length === 0 ? (
              <div className="p-4 rounded-2xl border border-dashed border-base-300 text-xs text-base-content/55 text-center">
                No designations linked to this department yet.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {linkedDesignations.map((d) => (
                  <div
                    key={d.id}
                    className="p-3 rounded-2xl bg-base-200/45 border border-base-300/80 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-base-content truncate">
                        {d.designation_name}
                      </p>
                      <span
                        className={`inline-block mt-1 px-2 py-0.5 rounded-md text-[10px] font-mono font-bold border ${EMPLOYEE_CODE_BADGE_CLASS}`}
                      >
                        {d.designation_code}
                      </span>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border shrink-0 ${
                        d.is_active
                          ? "bg-emerald-50 text-emerald-700 border-emerald-200/80 dark:bg-emerald-950/40 dark:text-emerald-300"
                          : "bg-rose-50 text-rose-700 border-rose-200/80 dark:bg-rose-950/40 dark:text-rose-300"
                      }`}
                    >
                      {d.is_active ? "Active" : "Inactive"}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-base-content/50 pt-2 border-t border-base-200">
            <span className="inline-flex items-center gap-1">
              <Clock className="w-3 h-3" /> Created: {formatDateTime(department.created_at)}
            </span>
            <span className="inline-flex items-center gap-1">
              Updated: {formatDateTime(department.updated_at)}
            </span>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-base-200 bg-base-200/40 flex items-center justify-end gap-2.5 shrink-0">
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
                onEdit(department);
              }}
            >
              Edit Department
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
