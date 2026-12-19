import { useState } from "react";
import { Landmark, Plus, Star, Edit2, Trash2, Eye, EyeOff } from "lucide-react";
import { Button } from "../../../../../common/components/ui/buttons/index.js";
import { toast } from "../../../../../common/components/toast/index.js";
import {
  useCreateEmployeeBankAccount,
  useUpdateEmployeeBankAccount,
  useSetPrimaryEmployeeBankAccount,
  useUpdateEmployeeBankAccountStatus,
  useDeleteEmployeeBankAccount,
} from "../../hooks/useEmployeeBankAccounts.js";
import EmployeeBankModal from "./EmployeeBankModal.jsx";
import {
  EmployeeStatusToggle,
  EmployeeDeleteModal,
} from "../../../shared/components/EmployeeSharedUI.jsx";
import {
  EMPLOYEE_BANK_TYPE_LABELS,
  extractEmployeeError,
} from "../../../shared/utils/employeeHelper.js";

export default function EmployeeBanksTab({
  employee,
  banks = [],
  revealSensitive = false,
  onToggleReveal,
  onChanged,
}) {
  const [modal, setModal] = useState({ open: false, data: null });
  const [deleteTarget, setDeleteTarget] = useState(null);

  const createMut = useCreateEmployeeBankAccount();
  const updateMut = useUpdateEmployeeBankAccount();
  const setPrimaryMut = useSetPrimaryEmployeeBankAccount();
  const statusMut = useUpdateEmployeeBankAccountStatus();
  const deleteMut = useDeleteEmployeeBankAccount();

  const handleSubmit = async ({ payload, isEdit }) => {
    try {
      if (isEdit) {
        await updateMut.mutateAsync({ id: modal.data.id, data: payload });
        toast.success("Bank account updated.");
      } else {
        await createMut.mutateAsync(payload);
        toast.success("Salary bank account added.");
      }
      onChanged?.();
      return true;
    } catch (err) {
      toast.error(extractEmployeeError(err, "Failed to save bank account."));
      return false;
    }
  };

  const handleSetPrimary = async (item) => {
    try {
      await setPrimaryMut.mutateAsync(item.id);
      toast.success(`${item.bank_name} marked as primary salary account.`);
      onChanged?.();
    } catch (err) {
      toast.error(extractEmployeeError(err, "Failed to set primary bank account."));
    }
  };

  const handleToggleStatus = async (item) => {
    try {
      await statusMut.mutateAsync({ id: item.id, is_active: !item.is_active });
      toast.success(`Bank account marked ${!item.is_active ? "Active" : "Inactive"}.`);
      onChanged?.();
    } catch (err) {
      toast.error(extractEmployeeError(err, "Failed to update bank account status."));
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteMut.mutateAsync(deleteTarget.id);
      toast.success("Bank account removed.");
      setDeleteTarget(null);
      onChanged?.();
    } catch (err) {
      toast.error(extractEmployeeError(err, "Failed to delete bank account."));
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-black text-base-content">Salary & Bank Accounts</h3>
          <p className="text-xs text-base-content/55">
            Account numbers are encrypted at rest and masked unless explicitly revealed.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {banks.length > 0 && onToggleReveal && (
            <Button
              variant="outline"
              size="sm"
              icon={revealSensitive ? EyeOff : Eye}
              onClick={onToggleReveal}
            >
              {revealSensitive ? "Mask Numbers" : "Reveal Numbers"}
            </Button>
          )}
          <Button
            variant="clip-six"
            size="sm"
            icon={Plus}
            onClick={() => setModal({ open: true, data: null })}
          >
            Add Bank Account
          </Button>
        </div>
      </div>

      {banks.length === 0 ? (
        <div className="p-10 rounded-3xl border border-dashed border-base-300 bg-base-200/35 text-center space-y-2">
          <Landmark className="w-8 h-8 text-base-content/30 mx-auto" />
          <p className="text-sm font-bold text-base-content">No salary bank account added</p>
          <p className="text-xs text-base-content/55">
            Add salary payout bank details with IFSC verification.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {banks.map((bk) => {
            const isActive = Boolean(bk.is_active);
            const shownAcc = revealSensitive && bk.account_number
              ? bk.account_number
              : bk.account_number_masked || `****${bk.account_number_last4 || ""}`;
            return (
              <div
                key={bk.id}
                className="rounded-3xl border border-base-300 bg-base-100 p-5 shadow-xs space-y-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h4 className="font-bold text-sm text-base-content">{bk.bank_name}</h4>
                      {bk.account_type && (
                        <span className="px-2 py-0.5 rounded-lg text-[10px] font-bold bg-primary/10 text-primary border border-primary/20">
                          {EMPLOYEE_BANK_TYPE_LABELS[bk.account_type] || bk.account_type}
                        </span>
                      )}
                      {bk.is_primary && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300 border border-amber-300/70">
                          <Star className="w-2.5 h-2.5 fill-current" /> Primary
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-base-content/70 mt-1">
                      {bk.account_holder_name}
                      {bk.branch_name ? ` • ${bk.branch_name}` : ""}
                    </p>
                  </div>

                  <EmployeeStatusToggle
                    isActive={isActive}
                    compact={true}
                    disabled={statusMut.isPending}
                    onToggle={() => handleToggleStatus(bk)}
                    ariaLabel="Toggle bank account status"
                  />
                </div>

                <div className="p-3 rounded-2xl bg-base-200/50 border border-base-300 flex items-center justify-between gap-3 text-xs">
                  <div>
                    <span className="text-[10px] uppercase font-bold text-base-content/50 block">
                      Account No
                    </span>
                    <span className="font-mono font-bold text-base-content tabular-nums">
                      {shownAcc || "—"}
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="text-[10px] uppercase font-bold text-base-content/50 block">
                      IFSC Code
                    </span>
                    <span className="font-mono font-bold text-base-content">
                      {bk.ifsc_code || "—"}
                    </span>
                  </div>
                </div>

                <div className="pt-2 border-t border-base-200 flex items-center justify-between gap-2">
                  {!bk.is_primary && isActive ? (
                    <button
                      type="button"
                      onClick={() => handleSetPrimary(bk)}
                      className="text-xs font-bold text-primary hover:underline cursor-pointer"
                    >
                      Set as Primary Salary
                    </button>
                  ) : (
                    <span className="text-[11px] text-base-content/45">
                      {bk.is_primary ? "Primary salary disbursement account" : "Inactive account"}
                    </span>
                  )}

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setModal({ open: true, data: bk })}
                      className="p-1.5 rounded-lg hover:bg-primary/10 text-base-content/60 hover:text-primary cursor-pointer"
                      title="Edit bank account"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(bk)}
                      className="p-1.5 rounded-lg hover:bg-rose-500/10 text-base-content/60 hover:text-rose-600 cursor-pointer"
                      title="Delete bank account"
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

      <EmployeeBankModal
        isOpen={modal.open}
        companyId={employee.company_id}
        employeeId={employee.id}
        defaultHolderName={employee.full_name}
        initialData={modal.data}
        saving={createMut.isPending || updateMut.isPending}
        onClose={() => setModal({ open: false, data: null })}
        onSubmit={handleSubmit}
      />

      <EmployeeDeleteModal
        isOpen={Boolean(deleteTarget)}
        entityLabel="Bank Account"
        itemName={deleteTarget?.bank_name || ""}
        itemCode={deleteTarget?.account_number_masked || ""}
        isDeleting={deleteMut.isPending}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
      />
    </div>
  );
}
