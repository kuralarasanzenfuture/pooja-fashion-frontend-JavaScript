import { useState } from "react";
import { MapPin, Plus, Star, Edit2, Trash2, Calendar } from "lucide-react";
import { Button } from "../../../../../common/components/ui/buttons/index.js";
import { toast } from "../../../../../common/components/toast/index.js";
import {
  useCreateBranchAssignment,
  useUpdateBranchAssignment,
  useSetPrimaryBranchAssignment,
  useUpdateBranchAssignmentStatus,
  useDeleteBranchAssignment,
} from "../../hooks/useBranchAssignments.js";
import EmployeeBranchModal from "./EmployeeBranchModal.jsx";
import {
  EmployeeStatusToggle,
  EmployeeDeleteModal,
} from "../../../shared/components/EmployeeSharedUI.jsx";
import { extractEmployeeError, formatDate } from "../../../shared/utils/employeeHelper.js";

export default function EmployeeBranchesTab({ employee, branches = [], onChanged }) {
  const [modal, setModal] = useState({ open: false, data: null });
  const [deleteTarget, setDeleteTarget] = useState(null);

  const createMut = useCreateBranchAssignment();
  const updateMut = useUpdateBranchAssignment();
  const setPrimaryMut = useSetPrimaryBranchAssignment();
  const statusMut = useUpdateBranchAssignmentStatus();
  const deleteMut = useDeleteBranchAssignment();

  const handleSubmit = async ({ payload, isEdit }) => {
    try {
      if (isEdit) {
        await updateMut.mutateAsync({ id: modal.data.id, data: payload });
        toast.success("Branch assignment updated.");
      } else {
        await createMut.mutateAsync(payload);
        toast.success("Branch assigned to employee.");
      }
      onChanged?.();
      return true;
    } catch (err) {
      toast.error(extractEmployeeError(err, "Failed to save branch assignment."));
      return false;
    }
  };

  const handleSetPrimary = async (item) => {
    try {
      await setPrimaryMut.mutateAsync(item.id);
      toast.success(`${item.branch_name || "Branch"} marked as primary.`);
      onChanged?.();
    } catch (err) {
      toast.error(extractEmployeeError(err, "Failed to set primary branch."));
    }
  };

  const handleToggleStatus = async (item) => {
    try {
      const nextStatus = item.assignment_status === "active" ? "inactive" : "active";
      await statusMut.mutateAsync({ id: item.id, data: { assignment_status: nextStatus } });
      toast.success(`Assignment marked ${nextStatus}.`);
      onChanged?.();
    } catch (err) {
      toast.error(extractEmployeeError(err, "Failed to update assignment status."));
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteMut.mutateAsync(deleteTarget.id);
      toast.success("Branch assignment removed.");
      setDeleteTarget(null);
      onChanged?.();
    } catch (err) {
      toast.error(extractEmployeeError(err, "Failed to delete branch assignment."));
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-black text-base-content">Branch Assignments</h3>
          <p className="text-xs text-base-content/55">
            Track showroom and warehouse postings along with effective dates.
          </p>
        </div>
        <Button
          variant="clip-six"
          size="sm"
          icon={Plus}
          onClick={() => setModal({ open: true, data: null })}
        >
          Assign Branch
        </Button>
      </div>

      {branches.length === 0 ? (
        <div className="p-10 rounded-3xl border border-dashed border-base-300 bg-base-200/35 text-center space-y-2">
          <MapPin className="w-8 h-8 text-base-content/30 mx-auto" />
          <p className="text-sm font-bold text-base-content">No branch assignments yet</p>
          <p className="text-xs text-base-content/55">
            Assign a store branch to track work location and POS access.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {branches.map((br) => {
            const isActive = br.assignment_status === "active";
            return (
              <div
                key={br.id}
                className="rounded-3xl border border-base-300 bg-base-100 p-5 shadow-xs space-y-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h4 className="font-bold text-sm text-base-content">
                        {br.branch_name || `Branch #${br.branch_id}`}
                      </h4>
                      {br.branch_code && (
                        <span className="px-2 py-0.5 rounded-md text-[10px] font-mono font-bold bg-base-200 text-base-content/75 border border-base-300">
                          {br.branch_code}
                        </span>
                      )}
                      {br.is_primary && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300 border border-amber-300/70">
                          <Star className="w-2.5 h-2.5 fill-current" /> Primary
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-base-content/60 mt-1 inline-flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5" />
                      <span>
                        {formatDate(br.effective_from)} →{" "}
                        {br.effective_to ? formatDate(br.effective_to) : "Present"}
                      </span>
                    </p>
                  </div>

                  <EmployeeStatusToggle
                    isActive={isActive}
                    compact={true}
                    disabled={statusMut.isPending}
                    onToggle={() => handleToggleStatus(br)}
                    ariaLabel="Toggle branch assignment status"
                  />
                </div>

                <div className="pt-3 border-t border-base-200 flex items-center justify-between gap-2">
                  {!br.is_primary && isActive ? (
                    <button
                      type="button"
                      onClick={() => handleSetPrimary(br)}
                      className="text-xs font-bold text-primary hover:underline cursor-pointer"
                    >
                      Set as Primary
                    </button>
                  ) : (
                    <span className="text-[11px] text-base-content/45">
                      {br.is_primary ? "Primary work branch" : "Inactive posting"}
                    </span>
                  )}

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setModal({ open: true, data: br })}
                      className="p-1.5 rounded-lg hover:bg-primary/10 text-base-content/60 hover:text-primary cursor-pointer"
                      title="Edit assignment"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(br)}
                      className="p-1.5 rounded-lg hover:bg-rose-500/10 text-base-content/60 hover:text-rose-600 cursor-pointer"
                      title="Delete assignment"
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

      <EmployeeBranchModal
        isOpen={modal.open}
        companyId={employee.company_id}
        employeeId={employee.id}
        initialData={modal.data}
        saving={createMut.isPending || updateMut.isPending}
        onClose={() => setModal({ open: false, data: null })}
        onSubmit={handleSubmit}
      />

      <EmployeeDeleteModal
        isOpen={Boolean(deleteTarget)}
        entityLabel="Branch Assignment"
        itemName={deleteTarget?.branch_name || `Branch #${deleteTarget?.branch_id || ""}`}
        itemCode={deleteTarget?.branch_code || ""}
        isDeleting={deleteMut.isPending}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
      />
    </div>
  );
}
