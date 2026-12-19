import { Building2, Building, Briefcase, Users, Eye, Edit2, Trash2 } from "lucide-react";
import { getDepartmentTheme } from "../../shared/utils/employeeHelper.js";
import {
  EmployeeCodeCopyBadge,
  EmployeeStatusToggle,
  EmployeeEmptyState,
} from "../../shared/components/EmployeeSharedUI.jsx";

export default function DepartmentCardsView({
  departments = [],
  copiedKey = null,
  statusUpdatingId = null,
  onCopyText,
  onView,
  onEdit,
  onDelete,
  onToggleStatus,
  onFilterDesignations,
  onSeedDefaults,
  onCreate,
}) {
  if (departments.length === 0) {
    return (
      <div className="bg-base-100 rounded-2xl border border-base-200 p-6 shadow-xs">
        <EmployeeEmptyState
          icon={Building2}
          title="No departments found"
          description="Try adjusting your filters or seed the standard store departments."
          onSeedDefaults={onSeedDefaults}
          onCreate={onCreate}
          createLabel="New Department"
        />
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
      {departments.map((dept, idx) => {
        const isActive = Boolean(dept.is_active);
        const theme = getDepartmentTheme(dept.department_name, dept.department_code);

        return (
          <div
            key={dept.id}
            onClick={() => onView?.(dept)}
            className="p-5 rounded-3xl border border-base-200 bg-base-100 hover:border-primary/40 hover:shadow-md transition-all duration-200 flex flex-col justify-between cursor-pointer animate-in fade-in-50"
            style={{ animationDelay: `${Math.min(idx * 25, 200)}ms` }}
          >
            <div>
              <div className="flex items-center justify-between gap-2 mb-3">
                <div className="flex items-center gap-1.5 min-w-0">
                  <span className="font-mono text-xs font-bold text-base-content/60 bg-base-200 px-2 py-0.5 rounded-md tabular-nums">
                    #{dept.id}
                  </span>
                  {dept.company_name && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[10px] font-semibold bg-base-200 text-base-content/70 border border-base-300 truncate max-w-[130px]">
                      <Building className="w-2.5 h-2.5 text-primary shrink-0" />
                      <span className="truncate">{dept.company_name}</span>
                    </span>
                  )}
                </div>

                <EmployeeStatusToggle
                  isActive={isActive}
                  disabled={statusUpdatingId === dept.id}
                  onToggle={() => onToggleStatus?.(dept)}
                  ariaLabel={`Toggle status for ${dept.department_name}`}
                  compact
                />
              </div>

              <div className="flex items-start gap-3 mb-3">
                <div
                  className={`w-10 h-10 rounded-2xl border flex items-center justify-center shrink-0 ${theme.iconBox}`}
                >
                  <Building2 className="w-5 h-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <h3 className="font-bold text-base-content truncate">{dept.department_name}</h3>
                  <div className="mt-1">
                    <EmployeeCodeCopyBadge
                      code={dept.department_code}
                      badgeClass={theme.badge}
                      copyKey={`dept-${dept.id}`}
                      copiedKey={copiedKey}
                      onCopyText={onCopyText}
                      tooltipLabel="Copy department code"
                    />
                  </div>
                </div>
              </div>

              <p className="text-xs text-base-content/65 line-clamp-2 mb-3 min-h-[2rem]">
                {dept.description || "Store department configuration"}
              </p>

              <div className="grid grid-cols-2 gap-2 p-2.5 rounded-2xl bg-base-200/50 border border-base-300/70 mb-3 text-xs">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onFilterDesignations?.(dept);
                  }}
                  className="text-left hover:text-primary transition-colors cursor-pointer"
                >
                  <span className="text-[10px] uppercase tracking-wider text-base-content/50 font-bold block">
                    Designations
                  </span>
                  <span className="font-bold text-base-content flex items-center gap-1 mt-0.5 tabular-nums">
                    <Briefcase className="w-3 h-3 text-primary" />
                    {dept.designations_count ?? 0} roles
                  </span>
                </button>
                <div>
                  <span className="text-[10px] uppercase tracking-wider text-base-content/50 font-bold block">
                    Assigned Staff
                  </span>
                  <span className="font-bold text-base-content flex items-center gap-1 mt-0.5 tabular-nums">
                    <Users className="w-3 h-3 text-emerald-600" />
                    {dept.employees_count ?? 0} staff
                  </span>
                </div>
              </div>
            </div>

            <div
              className="pt-3 border-t border-base-200 flex items-center justify-between text-xs text-base-content/60"
              onClick={(e) => e.stopPropagation()}
            >
              <span className="text-[11px] font-medium text-base-content/50">
                Department Master
              </span>
              <div className="flex items-center gap-1">
                <div className="tooltip tooltip-top" data-tip="View Details">
                  <button
                    type="button"
                    onClick={() => onView?.(dept)}
                    className="p-1.5 rounded-lg hover:bg-base-200 text-base-content/60 hover:text-base-content cursor-pointer"
                    aria-label="View"
                  >
                    <Eye className="w-4 h-4" />
                  </button>
                </div>
                <div className="tooltip tooltip-top" data-tip="Edit Department">
                  <button
                    type="button"
                    onClick={() => onEdit?.(dept)}
                    className="p-1.5 rounded-lg hover:bg-primary/10 text-base-content/60 hover:text-primary cursor-pointer"
                    aria-label="Edit"
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>
                </div>
                <div className="tooltip tooltip-top tooltip-error" data-tip="Delete Department">
                  <button
                    type="button"
                    onClick={() => onDelete?.(dept)}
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
