import { Briefcase, Building2, Building, Users, Eye, Edit2, Trash2 } from "lucide-react";
import { getDepartmentTheme, getDesignationTheme } from "../../shared/utils/employeeHelper.js";
import {
  EmployeeCodeCopyBadge,
  EmployeeStatusToggle,
  EmployeeEmptyState,
} from "../../shared/components/EmployeeSharedUI.jsx";

export default function DesignationsTable({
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
  return (
    <div className="bg-base-100 rounded-2xl border border-base-200 overflow-hidden shadow-xs">
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-base-200 bg-base-200/50 text-[11px] font-bold uppercase tracking-wider text-base-content/60 select-none">
              <th className="py-3.5 px-4 text-center w-16 whitespace-nowrap">ID</th>
              <th className="py-3.5 px-4 whitespace-nowrap">Code</th>
              <th className="py-3.5 px-4 min-w-[220px]">Designation</th>
              <th className="py-3.5 px-4 whitespace-nowrap">Department</th>
              <th className="py-3.5 px-4 text-center whitespace-nowrap hidden md:table-cell">Staff</th>
              <th className="py-3.5 px-4 hidden lg:table-cell">Company</th>
              <th className="py-3.5 px-4 w-36 whitespace-nowrap">Status</th>
              <th className="py-3.5 px-4 text-right w-28 whitespace-nowrap">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-base-200/80 text-xs sm:text-sm">
            {designations.length === 0 ? (
              <tr>
                <td colSpan={8}>
                  <EmployeeEmptyState
                    icon={Briefcase}
                    title="No designations found"
                    description="Seed the standard store designations (MANAGER, CASHIER, SALES-EXEC, STORE-KEEPER, ACCOUNTANT, SUPERVISOR) or create a custom role."
                    onSeedDefaults={onSeedDefaults}
                    onCreate={onCreate}
                    createLabel="New Designation"
                  />
                </td>
              </tr>
            ) : (
              designations.map((desig, idx) => {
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
                  <tr
                    key={desig.id}
                    onClick={() => onView?.(desig)}
                    className="hover:bg-base-200/50 transition-colors cursor-pointer group animate-in fade-in-50 duration-150"
                    style={{ animationDelay: `${Math.min(idx * 20, 150)}ms` }}
                  >
                    <td className="py-3.5 px-4 text-center">
                      <span className="font-mono text-xs font-semibold text-base-content/60 bg-base-200 px-2 py-0.5 rounded-md tabular-nums">
                        #{desig.id}
                      </span>
                    </td>

                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <EmployeeCodeCopyBadge
                        code={desig.designation_code}
                        badgeClass={theme.badge}
                        copyKey={`desig-${desig.id}`}
                        copiedKey={copiedKey}
                        onCopyText={onCopyText}
                        tooltipLabel="Copy designation code"
                      />
                    </td>

                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-3">
                        <div
                          className={`w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 ${theme.iconBox}`}
                        >
                          <Briefcase className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <div className="font-bold text-base-content group-hover:text-primary transition-colors">
                            {desig.designation_name}
                          </div>
                          <p
                            className="text-xs text-base-content/60 line-clamp-2 max-w-md mt-0.5 leading-snug"
                            title={desig.description || ""}
                          >
                            {desig.description || "Employee designation"}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="py-3.5 px-4 whitespace-nowrap">
                      {desig.department_name ? (
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg text-xs font-semibold border ${deptTheme.badge}`}
                        >
                          <Building2 className="w-3 h-3 shrink-0" />
                          <span>{desig.department_name}</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-lg text-xs font-medium bg-base-200 text-base-content/55 border border-base-300">
                          Unassigned
                        </span>
                      )}
                    </td>

                    <td className="py-3.5 px-4 text-center hidden md:table-cell">
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-base-200 text-base-content/80 border border-base-300 tabular-nums">
                        <Users className="w-3 h-3 text-base-content/50" />
                        {desig.employees_count ?? 0}
                      </span>
                    </td>

                    <td className="py-3.5 px-4 hidden lg:table-cell">
                      {desig.company_name ? (
                        <span className="inline-flex items-center gap-1.5 text-xs text-base-content/80 font-medium">
                          <Building className="w-3.5 h-3.5 text-base-content/40 shrink-0" />
                          <span className="truncate max-w-[150px]">{desig.company_name}</span>
                        </span>
                      ) : (
                        <span className="text-xs text-base-content/40">—</span>
                      )}
                    </td>

                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <EmployeeStatusToggle
                        isActive={isActive}
                        disabled={statusUpdatingId === desig.id}
                        onToggle={() => onToggleStatus?.(desig)}
                        ariaLabel={`Toggle status for ${desig.designation_name}`}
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
                            onClick={() => onView?.(desig)}
                            className="p-1.5 rounded-xl hover:bg-base-200 text-base-content/60 hover:text-base-content transition-colors cursor-pointer"
                            aria-label="View Designation"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                        </div>
                        <div className="tooltip tooltip-left" data-tip="Edit Designation">
                          <button
                            type="button"
                            onClick={() => onEdit?.(desig)}
                            className="p-1.5 rounded-xl hover:bg-primary/10 text-base-content/60 hover:text-primary transition-colors cursor-pointer"
                            aria-label="Edit Designation"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                        </div>
                        <div className="tooltip tooltip-left tooltip-error" data-tip="Delete Designation">
                          <button
                            type="button"
                            onClick={() => onDelete?.(desig)}
                            className="p-1.5 rounded-xl hover:bg-rose-500/10 text-base-content/60 hover:text-rose-600 transition-colors cursor-pointer"
                            aria-label="Delete Designation"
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
