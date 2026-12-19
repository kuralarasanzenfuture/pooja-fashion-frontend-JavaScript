import { Link } from "react-router-dom";
import { IndianRupee, Calendar, Eye, Edit2, Trash2 } from "lucide-react";
import {
  EMPLOYEE_CODE_BADGE_CLASS,
  SALARY_TYPE_META,
  formatCurrencyINR,
  formatDate,
} from "../../shared/utils/employeeHelper.js";
import { EmployeeEmptyState } from "../../shared/components/EmployeeSharedUI.jsx";

export default function SalaryHistoryCardsView({
  records = [],
  onView,
  onEdit,
  onDelete,
  onCreate,
}) {
  const todayIso = new Date().toISOString().slice(0, 10);

  if (records.length === 0) {
    return (
      <div className="bg-base-100 rounded-2xl border border-base-200 p-6 shadow-xs">
        <EmployeeEmptyState
          icon={IndianRupee}
          title="No salary records found"
          description="Record an employee's salary structure or revision to track payroll history."
          onCreate={onCreate}
          createLabel="Record Salary Revision"
        />
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
      {records.map((row, idx) => {
        const typeMeta = SALARY_TYPE_META[row.salary_type] || SALARY_TYPE_META.monthly;
        const isScheduled = Boolean(row.effective_from && row.effective_from > todayIso);

        return (
          <div
            key={row.id}
            onClick={() => onView?.(row)}
            className="p-5 rounded-3xl border border-base-200 bg-base-100 hover:border-primary/40 hover:shadow-md transition-all duration-200 flex flex-col justify-between cursor-pointer animate-in fade-in-50"
            style={{ animationDelay: `${Math.min(idx * 25, 200)}ms` }}
          >
            <div>
              <div className="flex items-center justify-between gap-2 mb-3">
                <div className="flex items-center gap-1.5">
                  <span className="font-mono text-xs font-bold text-base-content/60 bg-base-200 px-2 py-0.5 rounded-md tabular-nums">
                    #{row.id}
                  </span>
                  <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold border ${typeMeta.badge}`}>
                    {typeMeta.label}
                  </span>
                </div>

                <span
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                    row.is_current
                      ? "bg-emerald-50 text-emerald-700 border-emerald-200/80 dark:bg-emerald-950/40 dark:text-emerald-300"
                      : isScheduled
                      ? "bg-sky-50 text-sky-700 border-sky-200/80 dark:bg-sky-950/40 dark:text-sky-300"
                      : "bg-base-200 text-base-content/60 border-base-300"
                  }`}
                >
                  {row.is_current && <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />}
                  {row.is_current ? "Current" : isScheduled ? "Scheduled" : "Historical"}
                </span>
              </div>

              <div className="mb-3" onClick={(e) => e.stopPropagation()}>
                <Link
                  to={`/employees/${row.employee_id}`}
                  className="font-bold text-sm text-base-content hover:text-primary transition-colors block truncate"
                >
                  {row.employee_name || `Employee #${row.employee_id}`}
                </Link>
                {row.employee_code && (
                  <span
                    className={`inline-block mt-1 px-2 py-0.5 rounded-md text-[10px] font-mono font-bold ${EMPLOYEE_CODE_BADGE_CLASS}`}
                  >
                    {row.employee_code}
                  </span>
                )}
              </div>

              <div className="p-3.5 rounded-2xl bg-emerald-500/8 border border-emerald-500/20 mb-3">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-[10px] uppercase tracking-wider font-bold text-emerald-700 dark:text-emerald-300">
                    Net Pay {typeMeta.unit}
                  </span>
                  <span className="font-mono text-lg font-black text-emerald-700 dark:text-emerald-300 tabular-nums">
                    {formatCurrencyINR(row.net_salary)}
                  </span>
                </div>
                <div className="mt-2 pt-2 border-t border-emerald-500/15 grid grid-cols-3 gap-1 text-[10.5px] font-mono">
                  <div>
                    <span className="block text-base-content/50 font-sans">Basic</span>
                    <span className="font-bold text-base-content tabular-nums">
                      {formatCurrencyINR(row.basic_salary)}
                    </span>
                  </div>
                  <div>
                    <span className="block text-base-content/50 font-sans">Allow</span>
                    <span className="font-bold text-emerald-600 tabular-nums">
                      +{formatCurrencyINR(row.allowances)}
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="block text-base-content/50 font-sans">Ded</span>
                    <span className="font-bold text-rose-600 tabular-nums">
                      -{formatCurrencyINR(row.deductions)}
                    </span>
                  </div>
                </div>
              </div>

              {row.revision_reason && (
                <p className="text-xs text-base-content/65 line-clamp-2 mb-3">
                  {row.revision_reason}
                </p>
              )}
            </div>

            <div
              className="pt-3 border-t border-base-200 flex items-center justify-between gap-2"
              onClick={(e) => e.stopPropagation()}
            >
              <span className="inline-flex items-center gap-1 text-[11px] text-base-content/60 font-medium">
                <Calendar className="w-3 h-3" />
                {formatDate(row.effective_from)} →{" "}
                {row.effective_to ? formatDate(row.effective_to) : "Present"}
              </span>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => onView?.(row)}
                  className="p-1.5 rounded-xl hover:bg-base-200 text-base-content/60 hover:text-base-content cursor-pointer"
                  title="View Breakdown"
                >
                  <Eye className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onEdit?.(row)}
                  className="p-1.5 rounded-xl hover:bg-primary/10 text-base-content/60 hover:text-primary cursor-pointer"
                  title="Edit"
                >
                  <Edit2 className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onDelete?.(row)}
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
