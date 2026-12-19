import { Users, Eye, Edit2, Trash2, MapPin, Phone, Calendar } from "lucide-react";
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

export default function EmployeeCardsView({
  employees = [],
  copiedKey = null,
  onCopyText,
  onView,
  onEdit,
  onChangeStatus,
  onDelete,
  onCreate,
}) {
  if (employees.length === 0) {
    return (
      <div className="bg-base-100 rounded-3xl border border-base-300 shadow-xs">
        <EmployeeEmptyState
          icon={Users}
          title="No employees found"
          description="Start the step-by-step onboarding wizard to add your store team."
          onCreate={onCreate}
          createLabel="Onboard Employee"
        />
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
      {employees.map((emp) => {
        const statusMeta =
          EMPLOYMENT_STATUS_META[emp.employment_status] || EMPLOYMENT_STATUS_META.inactive;
        const typeMeta =
          EMPLOYMENT_TYPE_META[emp.employment_type] || EMPLOYMENT_TYPE_META.permanent;
        const deptTheme = emp.department_name
          ? getDepartmentTheme(emp.department_name, emp.department_code)
          : null;
        const desigTheme = emp.designation_name
          ? getDesignationTheme(emp.designation_name, emp.designation_code, emp.department_name)
          : null;

        return (
          <div
            key={emp.id}
            onClick={() => onView?.(emp)}
            className="rounded-3xl border border-base-300 bg-base-100 p-5 shadow-xs hover:border-primary/40 hover:shadow-md transition-all cursor-pointer flex flex-col justify-between gap-4 group"
          >
            <div className="space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <EmployeeAvatar employee={emp} size="lg" showStatusDot={true} />
                  <div className="min-w-0">
                    <h3 className="text-sm sm:text-base font-black text-base-content group-hover:text-primary transition-colors truncate">
                      {emp.full_name}
                    </h3>
                    <div className="mt-1">
                      <EmployeeCodeCopyBadge
                        code={emp.employee_code}
                        badgeClass={EMPLOYEE_CODE_BADGE_CLASS}
                        copyKey={`emp-card-${emp.id}`}
                        copiedKey={copiedKey}
                        onCopyText={onCopyText}
                        tooltipLabel="Copy code"
                      />
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onChangeStatus?.(emp);
                  }}
                  className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border shrink-0 cursor-pointer ${statusMeta.badge}`}
                >
                  <span className={`w-1.5 h-1.5 rounded-full ${statusMeta.dot}`} />
                  {statusMeta.label}
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {emp.designation_name && (
                  <span className={`px-2 py-0.5 rounded-lg text-[11px] font-bold border ${desigTheme.badge}`}>
                    {emp.designation_name}
                  </span>
                )}
                {emp.department_name && (
                  <span className={`px-2 py-0.5 rounded-lg text-[11px] font-semibold border ${deptTheme.badge}`}>
                    {emp.department_name}
                  </span>
                )}
                <span className={`px-2 py-0.5 rounded-md text-[10px] font-semibold border ${typeMeta.badge}`}>
                  {typeMeta.label}
                </span>
              </div>

              <div className="space-y-1.5 text-xs text-base-content/70 pt-1">
                {emp.mobile && (
                  <div className="flex items-center gap-2 font-mono tabular-nums">
                    <Phone className="w-3.5 h-3.5 text-primary/70 shrink-0" />
                    <span>{emp.mobile}</span>
                  </div>
                )}
                <div className="flex items-center gap-2">
                  <MapPin className="w-3.5 h-3.5 text-primary/70 shrink-0" />
                  <span className="truncate">
                    {emp.primary_branch_name || "No primary branch"}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <Calendar className="w-3.5 h-3.5 text-primary/70 shrink-0" />
                  <span>Joined {formatDate(emp.joining_date)}</span>
                </div>
              </div>
            </div>

            <div
              className="pt-3 border-t border-base-200 flex items-center justify-between gap-2"
              onClick={(e) => e.stopPropagation()}
            >
              <span className="font-mono text-[11px] text-base-content/50">ID #{emp.id}</span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => onView?.(emp)}
                  className="p-1.5 rounded-xl hover:bg-base-200 text-base-content/60 hover:text-base-content cursor-pointer"
                  title="View 360 Profile"
                >
                  <Eye className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onEdit?.(emp)}
                  className="p-1.5 rounded-xl hover:bg-primary/10 text-base-content/60 hover:text-primary cursor-pointer"
                  title="Edit"
                >
                  <Edit2 className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onDelete?.(emp)}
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
