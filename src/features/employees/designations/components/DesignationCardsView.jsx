import { Briefcase, Building2, Building, Users, Eye, Edit2, Trash2 } from "lucide-react";
import { getDepartmentTheme, getDesignationTheme } from "../../shared/utils/employeeHelper.js";
import {
  EmployeeCodeCopyBadge,
  EmployeeStatusToggle,
  EmployeeEmptyState,
} from "../../shared/components/EmployeeSharedUI.jsx";

export default function DesignationCardsView({
  designations = [],
  copiedKey = null,
  statusUpdatingId = null,
  onCopyText,
  onView,
  onEdit,
  onDelete,
  onToggleStatus,
  onSeedDefaults,
  onCreate,
}) {
  if (designations.length === 0) {
    return (
      <div className="bg-base-100 rounded-2xl border border-base-200 p-6 shadow-xs">
        <EmployeeEmptyState
          icon={Briefcase}
          title="No designations found"
          description="Try adjusting your filters or seed the standard store designations."
          onSeedDefaults={onSeedDefaults}
          onCreate={onCreate}
          createLabel="New Designation"
        />
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
      {designations.map((desig, idx) => {
        const isActive = Boolean(desig.is_active);
        const theme = getDesignationTheme(
          desig.designation_name,
          desig.designation_code,
          desig.department_name
        );
        const deptTheme = desig.department_name
          ? getDepartmentTheme(desig.department_name, desig.department_code)
          : null;

        return (
          <div
            key={desig.id}
            onClick={() => onView?.(desig)}
            className="p-5 rounded-3xl border border-base-200 bg-base-100 hover:border-primary/40 hover:shadow-md transition-all duration-200 flex flex-col justify-between cursor-pointer animate-in fade-in-50"
            style={{ animationDelay: `${Math.min(idx * 25, 200)}ms` }}
          >
            <div>
              <div className="flex items-center justify-between gap-2 mb-3">
                <div className="flex items-center gap-1.5 min-w-0">
                  <span className="font-mono text-xs font-bold text-base-content/60 bg-base-200 px-2 py-0.5 rounded-md tabular-nums">
                    #{desig.id}
                  </span>
                  {desig.company_name && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[10px] font-semibold bg-base-200 text-base-content/70 border border-base-300 truncate max-w-[130px]">
                      <Building className="w-2.5 h-2.5 text-primary shrink-0" />
                      <span className="truncate">{desig.company_name}</span>
                    </span>
                  )}
                </div>

                <EmployeeStatusToggle
                  isActive={isActive}
                  disabled={statusUpdatingId === desig.id}
                  onToggle={() => onToggleStatus?.(desig)}
                  ariaLabel={`Toggle status for ${desig.designation_name}`}
                  compact
                />
              </div>

              <div className="flex items-start gap-3 mb-3">
                <div
                  className={`w-10 h-10 rounded-2xl border flex items-center justify-center shrink-0 ${theme.iconBox}`}
                >
                  <Briefcase className="w-5 h-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <h3 className="font-bold text-base-content truncate">
                    {desig.designation_name}
                  </h3>
                  <div className="mt-1">
                    <EmployeeCodeCopyBadge
                      code={desig.designation_code}
                      badgeClass={theme.badge}
                      copyKey={`desig-${desig.id}`}
                      copiedKey={copiedKey}
                      onCopyText={onCopyText}
                      tooltipLabel="Copy designation code"
                    />
                  </div>
                </div>
              </div>

              <p className="text-xs text-base-content/65 line-clamp-2 mb-3 min-h-[2rem]">
                {desig.description || "Employee designation configuration"}
              </p>

              <div className="p-2.5 rounded-2xl bg-base-200/50 border border-base-300/70 mb-3 flex items-center justify-between gap-2 text-xs">
                <div className="min-w-0">
                  <span className="text-[10px] uppercase tracking-wider text-base-content/50 font-bold block">
                    Department
                  </span>
                  {desig.department_name ? (
                    <span
                      className={`inline-flex items-center gap-1 mt-1 px-2 py-0.5 rounded-md text-[11px] font-bold border ${deptTheme.badge}`}
                    >
                      <Building2 className="w-3 h-3 shrink-0" />
                      <span className="truncate">{desig.department_name}</span>
                    </span>
                  ) : (
                    <span className="text-xs text-base-content/50 mt-1 block">Unassigned</span>
                  )}
                </div>

                <div className="text-right shrink-0">
                  <span className="text-[10px] uppercase tracking-wider text-base-content/50 font-bold block">
                    Staff
                  </span>
                  <span className="font-bold text-base-content inline-flex items-center gap-1 mt-1 tabular-nums">
                    <Users className="w-3 h-3 text-emerald-600" />
                    {desig.employees_count ?? 0}
                  </span>
                </div>
              </div>
            </div>

            <div
              className="pt-3 border-t border-base-200 flex items-center justify-between text-xs text-base-content/60"
              onClick={(e) => e.stopPropagation()}
            >
              <span className="text-[11px] font-medium text-base-content/50">
                Designation Master
              </span>
              <div className="flex items-center gap-1">
                <div className="tooltip tooltip-top" data-tip="View Details">
                  <button
                    type="button"
                    onClick={() => onView?.(desig)}
                    className="p-1.5 rounded-lg hover:bg-base-200 text-base-content/60 hover:text-base-content cursor-pointer"
                    aria-label="View"
                  >
                    <Eye className="w-4 h-4" />
                  </button>
                </div>
                <div className="tooltip tooltip-top" data-tip="Edit Designation">
                  <button
                    type="button"
                    onClick={() => onEdit?.(desig)}
                    className="p-1.5 rounded-lg hover:bg-primary/10 text-base-content/60 hover:text-primary cursor-pointer"
                    aria-label="Edit"
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>
                </div>
                <div className="tooltip tooltip-top tooltip-error" data-tip="Delete Designation">
                  <button
                    type="button"
                    onClick={() => onDelete?.(desig)}
                    className="p-1.5 rounded-lg hover:bg-rose-500/10 text-base-content/60 hover:text-rose-600 cursor-pointer"
                    aria-label="Delete"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
