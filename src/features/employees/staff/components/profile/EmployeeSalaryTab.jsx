import { useState } from "react";
import { IndianRupee, Plus, Calendar, Eye, Edit2, Trash2, CheckCircle2 } from "lucide-react";
import { Button } from "../../../../../common/components/ui/buttons/index.js";
import { toast } from "../../../../../common/components/toast/index.js";
import {
  useCreateSalaryHistory,
  useUpdateSalaryHistory,
  useDeleteSalaryHistory,
} from "../../../salary-history/hooks/useSalaryHistory.js";
import {
  SalaryFormModal,
  SalaryDetailsModal,
} from "../../../salary-history/components/index.js";
import { EmployeeDeleteModal } from "../../../shared/components/EmployeeSharedUI.jsx";
import {
  SALARY_TYPE_META,
  extractEmployeeError,
  formatCurrencyINR,
  formatDate,
} from "../../../shared/utils/employeeHelper.js";

export default function EmployeeSalaryTab({
  employee,
  salaryHistory = [],
  onChanged,
}) {
  const [modal, setModal] = useState({ open: false, data: null });
  const [detailsTarget, setDetailsTarget] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const createMut = useCreateSalaryHistory();
  const updateMut = useUpdateSalaryHistory();
  const deleteMut = useDeleteSalaryHistory();

  const currentSalary = salaryHistory.find((r) => r.is_current) || null;

  const handleSubmit = async ({ payload, isEdit }) => {
    try {
      if (isEdit) {
        await updateMut.mutateAsync({ id: modal.data.id, data: payload });
        toast.success("Salary record updated.");
      } else {
        await createMut.mutateAsync(payload);
        toast.success("Salary revision recorded.");
      }
      onChanged?.();
      return true;
    } catch (err) {
      toast.error(extractEmployeeError(err, "Failed to save salary record."));
      return false;
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteMut.mutateAsync(deleteTarget.id);
      toast.success("Salary record deleted.");
      setDeleteTarget(null);
      onChanged?.();
    } catch (err) {
      toast.error(extractEmployeeError(err, "Failed to delete salary record."));
    }
  };

  const currentTypeMeta =
    SALARY_TYPE_META[currentSalary?.salary_type] || SALARY_TYPE_META.monthly;

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-black text-base-content">
            Salary Structure & Revision History
          </h3>
          <p className="text-xs text-base-content/55">
            Track current take-home pay, allowances, deductions, and historical appraisals.
          </p>
        </div>
        <Button
          variant="clip-six"
          size="sm"
          icon={Plus}
          onClick={() => setModal({ open: true, data: null })}
        >
          New Salary Revision
        </Button>
      </div>

      {/* Current Active Package Banner */}
      {currentSalary && (
        <div className="rounded-3xl border border-emerald-500/30 bg-gradient-to-br from-emerald-500/8 via-base-100 to-base-100 p-5 shadow-xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-2xl bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/25 flex items-center justify-center">
                <CheckCircle2 className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-sm font-black text-base-content">
                    Current Active Compensation
                  </span>
                  <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold border ${currentTypeMeta.badge}`}>
                    {currentTypeMeta.label}
                  </span>
                </div>
                <span className="text-[11px] text-base-content/60 block">
                  Effective since {formatDate(currentSalary.effective_from)}
                  {currentSalary.revision_reason ? ` • ${currentSalary.revision_reason}` : ""}
                </span>
              </div>
            </div>

            <div className="text-right">
              <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300 block">
                Net Take-Home {currentTypeMeta.unit}
              </span>
              <span className="text-2xl font-black font-mono text-emerald-700 dark:text-emerald-300 tabular-nums">
                {formatCurrencyINR(currentSalary.net_salary)}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-3 border-t border-base-200/80 text-xs">
            <div className="p-3 rounded-2xl bg-base-100/90 border border-base-200">
              <span className="text-[10px] uppercase font-bold text-base-content/50 block">Basic</span>
              <span className="font-mono font-bold text-base-content mt-0.5 block tabular-nums">
                {formatCurrencyINR(currentSalary.basic_salary)}
              </span>
            </div>
            <div className="p-3 rounded-2xl bg-base-100/90 border border-base-200">
              <span className="text-[10px] uppercase font-bold text-base-content/50 block">Allowances</span>
              <span className="font-mono font-bold text-emerald-600 mt-0.5 block tabular-nums">
                +{formatCurrencyINR(currentSalary.allowances)}
              </span>
            </div>
            <div className="p-3 rounded-2xl bg-base-100/90 border border-base-200">
              <span className="text-[10px] uppercase font-bold text-base-content/50 block">Gross Pay</span>
              <span className="font-mono font-bold text-base-content mt-0.5 block tabular-nums">
                {formatCurrencyINR(currentSalary.gross_salary)}
              </span>
            </div>
            <div className="p-3 rounded-2xl bg-base-100/90 border border-base-200">
              <span className="text-[10px] uppercase font-bold text-base-content/50 block">Deductions</span>
              <span className="font-mono font-bold text-rose-600 mt-0.5 block tabular-nums">
                -{formatCurrencyINR(currentSalary.deductions)}
              </span>
            </div>
          </div>
        </div>
      )}

      {salaryHistory.length === 0 ? (
        <div className="p-10 rounded-3xl border border-dashed border-base-300 bg-base-200/35 text-center space-y-2">
          <IndianRupee className="w-8 h-8 text-base-content/30 mx-auto" />
          <p className="text-sm font-bold text-base-content">No salary structure recorded</p>
          <p className="text-xs text-base-content/55">
            Add initial compensation details to begin tracking increments and payroll history.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {salaryHistory.map((sal) => {
            const typeMeta = SALARY_TYPE_META[sal.salary_type] || SALARY_TYPE_META.monthly;
            return (
              <div
                key={sal.id}
                className="rounded-3xl border border-base-300 bg-base-100 p-5 shadow-xs space-y-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className={`px-2 py-0.5 rounded-lg text-[10px] font-bold border ${typeMeta.badge}`}>
                        {typeMeta.label}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                          sal.is_current
                            ? "bg-emerald-50 text-emerald-700 border-emerald-200/80 dark:bg-emerald-950/40 dark:text-emerald-300"
                            : "bg-base-200 text-base-content/60 border-base-300"
                        }`}
                      >
                        {sal.is_current ? "Current" : "Historical"}
                      </span>
                    </div>
                    <p className="text-xs text-base-content/60 mt-1.5 inline-flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5" />
                      {formatDate(sal.effective_from)} →{" "}
                      {sal.effective_to ? formatDate(sal.effective_to) : "Present"}
                    </p>
                  </div>

                  <div className="text-right">
                    <span className="font-mono text-base font-black text-emerald-700 dark:text-emerald-300 tabular-nums">
                      {formatCurrencyINR(sal.net_salary)}
                    </span>
                    <span className="block font-mono text-[10px] text-base-content/50">
                      Gross {formatCurrencyINR(sal.gross_salary)}
                    </span>
                  </div>
                </div>

                {sal.revision_reason && (
                  <p className="text-xs text-base-content/75 line-clamp-2">
                    {sal.revision_reason}
                  </p>
                )}

                <div className="pt-2.5 border-t border-base-200 flex items-center justify-between gap-2 text-[11px] font-mono text-base-content/60">
                  <span>
                    Basic {formatCurrencyINR(sal.basic_salary)} &bull; +{formatCurrencyINR(sal.allowances)} &bull; -
                    {formatCurrencyINR(sal.deductions)}
                  </span>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setDetailsTarget(sal)}
                      className="p-1.5 rounded-lg hover:bg-base-200 text-base-content/60 hover:text-base-content cursor-pointer"
                      title="View Breakdown"
                    >
                      <Eye className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setModal({ open: true, data: sal })}
                      className="p-1.5 rounded-lg hover:bg-primary/10 text-base-content/60 hover:text-primary cursor-pointer"
                      title="Edit"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(sal)}
                      className="p-1.5 rounded-lg hover:bg-rose-500/10 text-base-content/60 hover:text-rose-600 cursor-pointer"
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
      )}

      <SalaryFormModal
        isOpen={modal.open}
        fixedEmployee={employee}
        initialData={modal.data}
        saving={createMut.isPending || updateMut.isPending}
        onClose={() => setModal({ open: false, data: null })}
        onSubmit={handleSubmit}
      />

      <SalaryDetailsModal
        isOpen={Boolean(detailsTarget)}
        record={detailsTarget}
        onClose={() => setDetailsTarget(null)}
        onEdit={(r) => setModal({ open: true, data: r })}
      />

      <EmployeeDeleteModal
        isOpen={Boolean(deleteTarget)}
        entityLabel="Salary Record"
        itemName={
          deleteTarget
            ? `${employee.full_name} (${formatCurrencyINR(deleteTarget.net_salary)})`
            : ""
        }
        itemCode={deleteTarget?.effective_from || ""}
        isDeleting={deleteMut.isPending}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
      />
    </div>
  );
}
