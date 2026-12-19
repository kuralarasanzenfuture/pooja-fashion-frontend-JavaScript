import { Link } from "react-router-dom";
import { IndianRupee, Calendar, Eye, Edit2, Trash2 } from "lucide-react";
import {
  EMPLOYEE_CODE_BADGE_CLASS,
  SALARY_TYPE_META,
  formatCurrencyINR,
  formatDate,
} from "../../shared/utils/employeeHelper.js";
import { EmployeeEmptyState } from "../../shared/components/EmployeeSharedUI.jsx";

export default function SalaryHistoryTable({
  records = [],
  onView,
  onEdit,
  onDelete,
  onCreate,
}) {
  const todayIso = new Date().toISOString().slice(0, 10);

  return (
    <div className="bg-base-100 rounded-2xl border border-base-200 overflow-hidden shadow-xs">
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-base-200 bg-base-200/50 text-[11px] font-bold uppercase tracking-wider text-base-content/60 select-none">
              <th className="py-3.5 px-4 text-center w-16 whitespace-nowrap">ID</th>
              <th className="py-3.5 px-4 min-w-[190px]">Employee</th>
              <th className="py-3.5 px-4 whitespace-nowrap">Type</th>
              <th className="py-3.5 px-4 text-right whitespace-nowrap hidden md:table-cell">Basic</th>
              <th className="py-3.5 px-4 text-right whitespace-nowrap hidden lg:table-cell">Allowances</th>
              <th className="py-3.5 px-4 text-right whitespace-nowrap hidden lg:table-cell">Deductions</th>
              <th className="py-3.5 px-4 text-right whitespace-nowrap">Net / Gross</th>
              <th className="py-3.5 px-4 whitespace-nowrap">Effective Period</th>
              <th className="py-3.5 px-4 hidden xl:table-cell">Reason</th>
              <th className="py-3.5 px-4 text-right w-28 whitespace-nowrap">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-base-200/80 text-xs sm:text-sm">
            {records.length === 0 ? (
              <tr>
                <td colSpan={10}>
                  <EmployeeEmptyState
                    icon={IndianRupee}
                    title="No salary records found"
                    description="Record an employee's initial salary structure or increment revision to maintain payroll history."
                    onCreate={onCreate}
                    createLabel="Record Salary Revision"
                  />
                </td>
              </tr>
            ) : (
              records.map((row, idx) => {
                const typeMeta = SALARY_TYPE_META[row.salary_type] || SALARY_TYPE_META.monthly;
                const isScheduled = Boolean(row.effective_from && row.effective_from > todayIso);

                return (
                  <tr
                    key={row.id}
                    onClick={() => onView?.(row)}
                    className="hover:bg-base-200/50 transition-colors cursor-pointer group animate-in fade-in-50 duration-150"
                    style={{ animationDelay: `${Math.min(idx * 20, 150)}ms` }}
                  >
                    <td className="py-3.5 px-4 text-center">
                      <span className="font-mono text-xs font-semibold text-base-content/60 bg-base-200 px-2 py-0.5 rounded-md tabular-nums">
                        #{row.id}
                      </span>
                    </td>

                    <td className="py-3.5 px-4" onClick={(e) => e.stopPropagation()}>
                      <Link
                        to={`/employees/${row.employee_id}`}
                        className="group/link block min-w-0"
                      >
                        <div className="font-bold text-base-content group-hover/link:text-primary transition-colors truncate">
                          {row.employee_name || `Employee #${row.employee_id}`}
                        </div>
                        {row.employee_code && (
                          <span
                            className={`inline-block mt-0.5 px-2 py-0.5 rounded-md text-[10px] font-mono font-bold ${EMPLOYEE_CODE_BADGE_CLASS}`}
                          >
                            {row.employee_code}
                          </span>
                        )}
                      </Link>
                    </td>

                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span className={`px-2.5 py-0.5 rounded-lg text-[11px] font-bold border ${typeMeta.badge}`}>
                        {typeMeta.label}
                      </span>
                    </td>

                    <td className="py-3.5 px-4 text-right font-mono text-xs font-semibold text-base-content/85 tabular-nums hidden md:table-cell">
                      {formatCurrencyINR(row.basic_salary)}
                    </td>

                    <td className="py-3.5 px-4 text-right font-mono text-xs font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums hidden lg:table-cell">
                      +{formatCurrencyINR(row.allowances)}
                    </td>

                    <td className="py-3.5 px-4 text-right font-mono text-xs font-semibold text-rose-600 dark:text-rose-400 tabular-nums hidden lg:table-cell">
                      -{formatCurrencyINR(row.deductions)}
                    </td>

                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <div className="font-mono font-black text-sm text-emerald-700 dark:text-emerald-300 tabular-nums">
                        {formatCurrencyINR(row.net_salary)}
                      </div>
                      <span className="font-mono text-[10.5px] text-base-content/50 tabular-nums">
                        Gross {formatCurrencyINR(row.gross_salary)}
                      </span>
                    </td>

                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5 text-xs font-medium text-base-content/80">
                        <Calendar className="w-3.5 h-3.5 text-base-content/45 shrink-0" />
                        <span>
                          {formatDate(row.effective_from)} →{" "}
                          {row.effective_to ? formatDate(row.effective_to) : "Present"}
                        </span>
                      </div>
                      <div className="mt-1">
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
                    </td>

                    <td className="py-3.5 px-4 hidden xl:table-cell">
                      <p
                        className="text-xs text-base-content/65 line-clamp-2 max-w-[200px]"
                        title={row.revision_reason || ""}
                      >
                        {row.revision_reason || "—"}
                      </p>
                    </td>

                    <td
                      className="py-3.5 px-4 text-right whitespace-nowrap"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="flex items-center justify-end gap-1">
                        <div className="tooltip tooltip-left" data-tip="View Breakdown">
                          <button
                            type="button"
                            onClick={() => onView?.(row)}
                            className="p-1.5 rounded-xl hover:bg-base-200 text-base-content/60 hover:text-base-content transition-colors cursor-pointer"
                            aria-label="View Salary Breakdown"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                        </div>
                        <div className="tooltip tooltip-left" data-tip="Edit Record">
                          <button
                            type="button"
                            onClick={() => onEdit?.(row)}
                            className="p-1.5 rounded-xl hover:bg-primary/10 text-base-content/60 hover:text-primary transition-colors cursor-pointer"
                            aria-label="Edit Salary Record"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                        </div>
                        <div className="tooltip tooltip-left tooltip-error" data-tip="Delete Record">
                          <button
                            type="button"
                            onClick={() => onDelete?.(row)}
                            className="p-1.5 rounded-xl hover:bg-rose-500/10 text-base-content/60 hover:text-rose-600 transition-colors cursor-pointer"
                            aria-label="Delete Salary Record"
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
