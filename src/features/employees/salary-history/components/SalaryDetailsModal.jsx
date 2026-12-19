import { Link } from "react-router-dom";
import { X, IndianRupee, Calendar, Edit2, FileText } from "lucide-react";
import { Button } from "../../../../common/components/ui/buttons/index.js";
import { useModalAnimation } from "../../../../common/hooks/useModalAnimation.js";
import {
  EMPLOYEE_CODE_BADGE_CLASS,
  SALARY_TYPE_META,
  formatCurrencyINR,
  formatDate,
  formatDateTime,
} from "../../shared/utils/employeeHelper.js";

export default function SalaryDetailsModal({
  isOpen = false,
  record = null,
  onClose,
  onEdit,
}) {
  const { isRendered, handleClose, backdropClasses, cardClasses } = useModalAnimation(
    isOpen && Boolean(record),
    onClose
  );

  if (!isRendered || !record) return null;

  const typeMeta = SALARY_TYPE_META[record.salary_type] || SALARY_TYPE_META.monthly;
  const todayIso = new Date().toISOString().slice(0, 10);
  const isScheduled = Boolean(record.effective_from && record.effective_from > todayIso);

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
        className={`w-full max-w-xl bg-base-100 rounded-3xl border border-base-300 shadow-2xl overflow-hidden flex flex-col max-h-[90vh] ${cardClasses}`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-5 border-b border-base-200 bg-gradient-to-r from-primary/8 via-base-200/50 to-base-100 flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-11 h-11 rounded-2xl bg-primary/10 border border-primary/20 text-primary flex items-center justify-center shrink-0">
              <IndianRupee className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <Link
                  to={`/employees/${record.employee_id}`}
                  onClick={handleClose}
                  className="text-base sm:text-lg font-black text-base-content hover:text-primary transition-colors truncate"
                >
                  {record.employee_name || `Employee #${record.employee_id}`}
                </Link>
                <span
                  className={`px-2 py-0.5 rounded-full text-[11px] font-semibold border ${
                    record.is_current
                      ? "bg-emerald-50 text-emerald-700 border-emerald-200/80 dark:bg-emerald-950/40 dark:text-emerald-300"
                      : isScheduled
                      ? "bg-sky-50 text-sky-700 border-sky-200/80 dark:bg-sky-950/40 dark:text-sky-300"
                      : "bg-base-200 text-base-content/65 border-base-300"
                  }`}
                >
                  {record.is_current ? "Current Structure" : isScheduled ? "Scheduled" : "Historical"}
                </span>
              </div>
              <div className="flex items-center gap-2 mt-1 flex-wrap">
                <span className="font-mono text-[11px] font-semibold text-base-content/60 bg-base-200 px-2 py-0.5 rounded-md">
                  ID #{record.id}
                </span>
                {record.employee_code && (
                  <span className={`px-2 py-0.5 rounded-md text-[11px] font-mono font-bold ${EMPLOYEE_CODE_BADGE_CLASS}`}>
                    {record.employee_code}
                  </span>
                )}
                <span className={`px-2 py-0.5 rounded-md text-[11px] font-bold border ${typeMeta.badge}`}>
                  {typeMeta.label}
                </span>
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
          <div className="p-4 rounded-2xl bg-base-200/50 border border-base-300 flex items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2 text-base-content/75 font-semibold">
              <Calendar className="w-4 h-4 text-primary" />
              <span>
                Effective: {formatDate(record.effective_from)} →{" "}
                {record.effective_to ? formatDate(record.effective_to) : "Present"}
              </span>
            </div>
            <span className="font-bold text-primary">{typeMeta.label} Cycle</span>
          </div>

          {/* Earnings & Deductions Breakdown */}
          <div className="rounded-2xl border border-base-300 bg-base-100 overflow-hidden">
            <div className="divide-y divide-base-200 text-xs sm:text-sm">
              <div className="px-4 py-3 flex items-center justify-between">
                <span className="font-medium text-base-content/75">Basic Salary</span>
                <span className="font-mono font-bold text-base-content tabular-nums">
                  {formatCurrencyINR(record.basic_salary)}
                </span>
              </div>
              <div className="px-4 py-3 flex items-center justify-between">
                <span className="font-medium text-base-content/75">Allowances</span>
                <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
                  + {formatCurrencyINR(record.allowances)}
                </span>
              </div>
              <div className="px-4 py-3 flex items-center justify-between bg-base-200/40">
                <span className="font-bold text-base-content">Gross Salary</span>
                <span className="font-mono font-black text-base-content tabular-nums">
                  {formatCurrencyINR(record.gross_salary)}
                </span>
              </div>
              <div className="px-4 py-3 flex items-center justify-between">
                <span className="font-medium text-base-content/75">Deductions</span>
                <span className="font-mono font-bold text-rose-600 dark:text-rose-400 tabular-nums">
                  - {formatCurrencyINR(record.deductions)}
                </span>
              </div>
              <div className="px-4 py-4 flex items-center justify-between bg-emerald-500/8">
                <div>
                  <span className="text-xs font-black uppercase tracking-wider text-emerald-700 dark:text-emerald-300 block">
                    Net Pay
                  </span>
                  <span className="text-[11px] text-base-content/55">
                    Payable {typeMeta.unit}
                  </span>
                </div>
                <span className="font-mono text-xl font-black text-emerald-700 dark:text-emerald-300 tabular-nums">
                  {formatCurrencyINR(record.net_salary)}
                </span>
              </div>
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-base-200/40 border border-base-200 space-y-1">
            <span className="text-[11px] font-bold uppercase tracking-wider text-base-content/55 inline-flex items-center gap-1.5">
              <FileText className="w-3.5 h-3.5 text-primary" />
              Revision Reason & Notes
            </span>
            <p className="text-xs sm:text-sm text-base-content/85 leading-relaxed">
              {record.revision_reason || "No revision reason recorded."}
            </p>
          </div>

          <div className="text-[11px] text-base-content/50 flex items-center justify-between">
            <span>Recorded: {formatDateTime(record.created_at)}</span>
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
                onEdit(record);
              }}
            >
              Edit Record
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
