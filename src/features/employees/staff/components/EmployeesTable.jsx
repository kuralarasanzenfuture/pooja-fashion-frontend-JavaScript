import {
  Users,
  Eye,
  Edit2,
  Trash2,
  MapPin,
  Phone,
  Mail,
  RefreshCw,
} from "lucide-react";
import {
  EMPLOYEE_CODE_BADGE_CLASS,
  EMPLOYMENT_TYPE_META,
  EMPLOYMENT_STATUS_META,
  getDepartmentTheme,
  getDesignationTheme,
  formatDate,
} from "../../shared/utils/employeeHelper.js";
import {
  EmployeeCodeCopyBadge,
  EmployeeEmptyState,
} from "../../shared/components/EmployeeSharedUI.jsx";
import EmployeeAvatar from "./EmployeeAvatar.jsx";

export default function EmployeesTable({
  employees = [],
  copiedKey = null,
  onCopyText,
  onView,
  onEdit,
  onChangeStatus,
  onDelete,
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
              <th className="py-3.5 px-4 min-w-[230px]">Staff Member</th>
              <th className="py-3.5 px-4 min-w-[180px]">Role & Department</th>
              <th className="py-3.5 px-4 hidden md:table-cell whitespace-nowrap">Primary Branch</th>
              <th className="py-3.5 px-4 hidden lg:table-cell whitespace-nowrap">Joining Date</th>
              <th className="py-3.5 px-4 whitespace-nowrap">Status</th>
              <th className="py-3.5 px-4 text-right whitespace-nowrap">Actions</th>
            </tr>
          </thead>

          <tbody className="divide-y divide-base-200/80 text-xs sm:text-sm">
            {employees.length === 0 ? (
              <tr>
                <td colSpan={8}>
                  <EmployeeEmptyState
                    icon={Users}
                    title="No employees found"
                    description="Start the step-by-step onboarding wizard to add your sales associates, cashiers, store keepers, and managers."
                    onCreate={onCreate}
                    createLabel="Onboard Employee"
                  />
                </td>
              </tr>
            ) : (
              employees.map((emp, idx) => {
                const deptTheme = emp.department_name
                  ? getDepartmentTheme(emp.department_name, emp.department_code)
                  : null;
                const desigTheme = emp.designation_name
                  ? getDesignationTheme(
                      emp.designation_name,
                      emp.designation_code,
                      emp.department_name
                    )
                  : null;
                const statusMeta =
                  EMPLOYMENT_STATUS_META[emp.employment_status] ||
                  EMPLOYMENT_STATUS_META.inactive;
                const typeMeta =
                  EMPLOYMENT_TYPE_META[emp.employment_type] ||
                  EMPLOYMENT_TYPE_META.permanent;

                return (
                  <tr
                    key={emp.id}
                    onClick={() => onView?.(emp)}
                    className="hover:bg-base-200/50 transition-colors cursor-pointer group animate-in fade-in-50 duration-150"
                    style={{ animationDelay: `${Math.min(idx * 20, 150)}ms` }}
                  >
                    <td className="py-3.5 px-4 text-center whitespace-nowrap">
                      <span className="font-mono text-xs font-semibold text-base-content/60 bg-base-200 px-2 py-0.5 rounded-md tabular-nums">
                        #{emp.id}
                      </span>
                    </td>

                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <EmployeeCodeCopyBadge
                        code={emp.employee_code}
                        badgeClass={EMPLOYEE_CODE_BADGE_CLASS}
                        copyKey={`emp-${emp.id}`}
                        copiedKey={copiedKey}
                        onCopyText={onCopyText}
                        tooltipLabel="Copy employee code"
                      />
                    </td>

                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-3">
                        <EmployeeAvatar employee={emp} size="md" showStatusDot={true} />
                        <div className="min-w-0">
                          <div className="font-bold text-base-content group-hover:text-primary transition-colors truncate">
                            {emp.full_name || `${emp.first_name || ""} ${emp.last_name || ""}`}
                          </div>
                          <div className="flex flex-wrap items-center gap-2 text-[11px] text-base-content/60 mt-0.5">
                            {emp.mobile && (
                              <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                                <Phone className="w-3 h-3" /> {emp.mobile}
                              </span>
                            )}
                            {emp.email && (
                              <span className="inline-flex items-center gap-1 truncate max-w-[160px]">
                                <Mail className="w-3 h-3 shrink-0" /> {emp.email}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    </td>

                    <td className="py-3.5 px-4">
                      <div className="space-y-1">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          {emp.designation_name ? (
                            <span
                              className={`px-2 py-0.5 rounded-lg text-[11px] font-bold border ${desigTheme.badge}`}
                            >
                              {emp.designation_name}
                            </span>
                          ) : (
                            <span className="text-xs text-base-content/45">No designation</span>
                          )}
                          <span
                            className={`px-2 py-0.5 rounded-md text-[10px] font-semibold border ${typeMeta.badge}`}
                          >
                            {typeMeta.label}
                          </span>
                        </div>
                        {emp.department_name && (
                          <div className="inline-flex items-center gap-1.5 text-[11px] font-medium text-base-content/65">
                            <span className={`w-1.5 h-1.5 rounded-full ${deptTheme.dot}`} />
                            <span>{emp.department_name}</span>
                          </div>
                        )}
                      </div>
                    </td>

                    <td className="py-3.5 px-4 hidden md:table-cell whitespace-nowrap">
                      {emp.primary_branch_name ? (
                        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-base-content/80 bg-base-200/70 px-2.5 py-1 rounded-xl border border-base-300">
                          <MapPin className="w-3 h-3 text-primary shrink-0" />
                          <span className="truncate max-w-[130px]">{emp.primary_branch_name}</span>
                        </span>
                      ) : (
                        <span className="text-xs text-base-content/40">Unassigned</span>
                      )}
                    </td>

                    <td className="py-3.5 px-4 hidden lg:table-cell whitespace-nowrap text-xs text-base-content/75 font-medium tabular-nums">
                      {formatDate(emp.joining_date)}
                    </td>

                    <td
                      className="py-3.5 px-4 whitespace-nowrap"
                      onClick={(e) => {
                        e.stopPropagation();
                        onChangeStatus?.(emp);
                      }}
                    >
                      <button
                        type="button"
                        className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border hover:opacity-85 transition-opacity cursor-pointer ${statusMeta.badge}`}
                        title="Click to update employment status"
                      >
                        <span className={`w-1.5 h-1.5 rounded-full ${statusMeta.dot}`} />
                        {statusMeta.label}
                      </button>
                    </td>

                    <td
                      className="py-3.5 px-4 text-right whitespace-nowrap"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="flex items-center justify-end gap-1">
                        <div className="tooltip tooltip-left" data-tip="View 360 Profile">
                          <button
                            type="button"
                            onClick={() => onView?.(emp)}
                            className="p-1.5 rounded-xl hover:bg-base-200 text-base-content/60 hover:text-base-content transition-colors cursor-pointer"
                            aria-label="View Employee"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                        </div>
                        <div className="tooltip tooltip-left" data-tip="Edit (Step Wizard)">
                          <button
                            type="button"
                            onClick={() => onEdit?.(emp)}
                            className="p-1.5 rounded-xl hover:bg-primary/10 text-base-content/60 hover:text-primary transition-colors cursor-pointer"
                            aria-label="Edit Employee"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                        </div>
                        <div className="tooltip tooltip-left" data-tip="Change Status">
                          <button
                            type="button"
                            onClick={() => onChangeStatus?.(emp)}
                            className="p-1.5 rounded-xl hover:bg-amber-500/10 text-base-content/60 hover:text-amber-600 transition-colors cursor-pointer"
                            aria-label="Update Employment Status"
                          >
                            <RefreshCw className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <div className="tooltip tooltip-left tooltip-error" data-tip="Delete Employee">
                          <button
                            type="button"
                            onClick={() => onDelete?.(emp)}
                            className="p-1.5 rounded-xl hover:bg-rose-500/10 text-base-content/60 hover:text-rose-600 transition-colors cursor-pointer"
                            aria-label="Delete Employee"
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
