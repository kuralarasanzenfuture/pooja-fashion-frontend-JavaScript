import {
  Building2,
  Building,
  Briefcase,
  Users,
  Eye,
  Edit2,
  Trash2,
} from "lucide-react";
import { getDepartmentTheme } from "../../shared/utils/employeeHelper.js";
import {
  EmployeeCodeCopyBadge,
  EmployeeStatusToggle,
  EmployeeEmptyState,
} from "../../shared/components/EmployeeSharedUI.jsx";

export default function DepartmentsTable({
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
  return (
    <div className="bg-base-100 rounded-2xl border border-base-200 overflow-hidden shadow-xs">
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-base-200 bg-base-200/50 text-[11px] font-bold uppercase tracking-wider text-base-content/60 select-none">
              <th className="py-3.5 px-4 text-center w-16 whitespace-nowrap">ID</th>
              <th className="py-3.5 px-4 whitespace-nowrap">Code</th>
              <th className="py-3.5 px-4 min-w-[240px]">Department Name</th>
              <th className="py-3.5 px-4 text-center whitespace-nowrap">Designations</th>
              <th className="py-3.5 px-4 text-center whitespace-nowrap hidden md:table-cell">Staff</th>
              <th className="py-3.5 px-4 hidden lg:table-cell">Company</th>
              <th className="py-3.5 px-4 w-36 whitespace-nowrap">Status</th>
              <th className="py-3.5 px-4 text-right w-28 whitespace-nowrap">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-base-200/80 text-xs sm:text-sm">
            {departments.length === 0 ? (
              <tr>
                <td colSpan={8}>
                  <EmployeeEmptyState
                    icon={Building2}
                    title="No departments found"
                    description="Seed the standard store departments (SALES, BILLING, INVENTORY, ACCOUNTS, ADMIN) or create a custom department."
                    onSeedDefaults={onSeedDefaults}
                    onCreate={onCreate}
                    createLabel="New Department"
                  />
                </td>
              </tr>
            ) : (
              departments.map((dept, idx) => {
                const isActive = Boolean(dept.is_active);
                const theme = getDepartmentTheme(dept.department_name, dept.department_code);

                return (
                  <tr
                    key={dept.id}
                    onClick={() => onView?.(dept)}
                    className="hover:bg-base-200/50 transition-colors cursor-pointer group animate-in fade-in-50 duration-150"
                    style={{ animationDelay: `${Math.min(idx * 20, 150)}ms` }}
                  >
                    <td className="py-3.5 px-4 text-center">
                      <span className="font-mono text-xs font-semibold text-base-content/60 bg-base-200 px-2 py-0.5 rounded-md tabular-nums">
                        #{dept.id}
                      </span>
                    </td>

                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <EmployeeCodeCopyBadge
                        code={dept.department_code}
                        badgeClass={theme.badge}
                        copyKey={`dept-${dept.id}`}
                        copiedKey={copiedKey}
                        onCopyText={onCopyText}
                        tooltipLabel="Copy department code"
                      />
                    </td>

                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-3">
                        <div
                          className={`w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 ${theme.iconBox}`}
                        >
                          <Building2 className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <div className="font-bold text-base-content group-hover:text-primary transition-colors">
                            {dept.department_name}
                          </div>
                          <p
                            className="text-xs text-base-content/60 line-clamp-2 max-w-md mt-0.5 leading-snug"
                            title={dept.description || ""}
                          >
                            {dept.description || "Store department"}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td
                      className="py-3.5 px-4 text-center"
                      onClick={(e) => {
                        e.stopPropagation();
                        onFilterDesignations?.(dept);
                      }}
                    >
                      <button
                        type="button"
                        className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-primary/10 text-primary border border-primary/20 hover:bg-primary hover:text-primary-content transition-colors cursor-pointer tabular-nums"
                        title="View designations in this department"
                      >
                        <Briefcase className="w-3 h-3" />
                        {dept.designations_count ?? 0}
                      </button>
                    </td>

                    <td className="py-3.5 px-4 text-center hidden md:table-cell">
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-base-200 text-base-content/80 border border-base-300 tabular-nums">
                        <Users className="w-3 h-3 text-base-content/50" />
                        {dept.employees_count ?? 0}
                      </span>
                    </td>

                    <td className="py-3.5 px-4 hidden lg:table-cell">
                      {dept.company_name ? (
                        <span className="inline-flex items-center gap-1.5 text-xs text-base-content/80 font-medium">
                          <Building className="w-3.5 h-3.5 text-base-content/40 shrink-0" />
                          <span className="truncate max-w-[150px]">{dept.company_name}</span>
                        </span>
                      ) : (
                        <span className="text-xs text-base-content/40">—</span>
                      )}
                    </td>

                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <EmployeeStatusToggle
                        isActive={isActive}
                        disabled={statusUpdatingId === dept.id}
                        onToggle={() => onToggleStatus?.(dept)}
                        ariaLabel={`Toggle status for ${dept.department_name}`}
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
                            onClick={() => onView?.(dept)}
                            className="p-1.5 rounded-xl hover:bg-base-200 text-base-content/60 hover:text-base-content transition-colors cursor-pointer"
                            aria-label="View Department"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                        </div>
                        <div className="tooltip tooltip-left" data-tip="Edit Department">
                          <button
                            type="button"
                            onClick={() => onEdit?.(dept)}
                            className="p-1.5 rounded-xl hover:bg-primary/10 text-base-content/60 hover:text-primary transition-colors cursor-pointer"
                            aria-label="Edit Department"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                        </div>
                        <div className="tooltip tooltip-left tooltip-error" data-tip="Delete Department">
                          <button
                            type="button"
                            onClick={() => onDelete?.(dept)}
                            className="p-1.5 rounded-xl hover:bg-rose-500/10 text-base-content/60 hover:text-rose-600 transition-colors cursor-pointer"
                            aria-label="Delete Department"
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
