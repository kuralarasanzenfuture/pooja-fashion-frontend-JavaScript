import { useState } from "react";
import { CalendarClock, Clock, MapPin, Plus, Calendar, Edit2, Trash2 } from "lucide-react";
import { Button } from "../../../../../common/components/ui/buttons/index.js";
import { toast } from "../../../../../common/components/toast/index.js";
import {
  useCreateShiftAssignment,
  useUpdateShiftAssignment,
  useUpdateShiftAssignmentStatus,
  useDeleteShiftAssignment,
} from "../../../shift-assignments/hooks/useShiftAssignments.js";
import { ShiftAssignmentFormModal } from "../../../shift-assignments/components/index.js";
import {
  EmployeeStatusToggle,
  EmployeeDeleteModal,
} from "../../../shared/components/EmployeeSharedUI.jsx";
import {
  extractEmployeeError,
  formatDate,
  formatTime12h,
  getShiftTheme,
} from "../../../shared/utils/employeeHelper.js";

export default function EmployeeShiftsTab({
  employee,
  shiftAssignments = [],
  onChanged,
}) {
  const [modal, setModal] = useState({ open: false, data: null });
  const [deleteTarget, setDeleteTarget] = useState(null);

  const createMut = useCreateShiftAssignment();
  const updateMut = useUpdateShiftAssignment();
  const statusMut = useUpdateShiftAssignmentStatus();
  const deleteMut = useDeleteShiftAssignment();

  const handleSubmit = async ({ payload, isEdit }) => {
    try {
      if (isEdit) {
        await updateMut.mutateAsync({ id: modal.data.id, data: payload });
        toast.success("Shift assignment updated.");
      } else {
        await createMut.mutateAsync(payload);
        toast.success("Shift assigned to employee.");
      }
      onChanged?.();
      return true;
    } catch (err) {
      toast.error(extractEmployeeError(err, "Failed to save shift assignment."));
      return false;
    }
  };

  const handleToggleStatus = async (item) => {
    try {
      const nextStatus = item.assignment_status === "active" ? "inactive" : "active";
      await statusMut.mutateAsync({
        id: item.id,
        data: { assignment_status: nextStatus },
      });
      toast.success(`Shift assignment marked ${nextStatus}.`);
      onChanged?.();
    } catch (err) {
      toast.error(extractEmployeeError(err, "Failed to update shift assignment status."));
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteMut.mutateAsync(deleteTarget.id);
      toast.success("Shift assignment removed.");
      setDeleteTarget(null);
      onChanged?.();
    } catch (err) {
      toast.error(extractEmployeeError(err, "Failed to delete shift assignment."));
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-black text-base-content">Work Shift Roster & History</h3>
          <p className="text-xs text-base-content/55">
            Track assigned store shifts by branch, daily timings, and effective schedule dates.
          </p>
        </div>
        <Button
          variant="clip-six"
          size="sm"
          icon={Plus}
          onClick={() => setModal({ open: true, data: null })}
        >
          Assign Shift
        </Button>
      </div>

      {shiftAssignments.length === 0 ? (
        <div className="p-10 rounded-3xl border border-dashed border-base-300 bg-base-200/35 text-center space-y-2">
          <CalendarClock className="w-8 h-8 text-base-content/30 mx-auto" />
          <p className="text-sm font-bold text-base-content">No shift assignments yet</p>
          <p className="text-xs text-base-content/55">
            Assign this employee to a Morning, Evening, or General shift at a branch.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {shiftAssignments.map((sa) => {
            const isActive = sa.assignment_status === "active";
            const theme = getShiftTheme(sa.shift_name, sa.shift_code);

            return (
              <div
                key={sa.id}
                className="rounded-3xl border border-base-300 bg-base-100 p-5 shadow-xs space-y-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0">
                    <div
                      className={`w-10 h-10 rounded-2xl border flex items-center justify-center shrink-0 ${theme.iconBox}`}
                    >
                      <Clock className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h4 className="font-bold text-sm text-base-content">
                          {sa.shift_name || `Shift #${sa.shift_id}`}
                        </h4>
                        {sa.shift_code && (
                          <span
                            className={`px-2 py-0.5 rounded-md text-[10px] font-mono font-bold border ${theme.badge}`}
                          >
                            {sa.shift_code}
                          </span>
                        )}
                      </div>
                      {(sa.start_time || sa.end_time) && (
                        <p className="font-mono text-xs font-bold text-primary mt-1">
                          {formatTime12h(sa.start_time)} – {formatTime12h(sa.end_time)}
                        </p>
                      )}
                    </div>
                  </div>

                  <EmployeeStatusToggle
                    isActive={isActive}
                    compact={true}
                    disabled={statusMut.isPending}
                    onToggle={() => handleToggleStatus(sa)}
                    ariaLabel="Toggle shift assignment status"
                  />
                </div>

                <div className="p-3 rounded-2xl bg-base-200/45 border border-base-200 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-base-content">
                    <MapPin className="w-3.5 h-3.5 text-primary" />
                    {sa.branch_name || `Branch #${sa.branch_id}`}
                  </span>
                  <span className="inline-flex items-center gap-1 text-base-content/65">
                    <Calendar className="w-3.5 h-3.5" />
                    {formatDate(sa.effective_from)} →{" "}
                    {sa.effective_to ? formatDate(sa.effective_to) : "Present"}
                  </span>
                </div>

                <div className="pt-2 border-t border-base-200 flex items-center justify-between gap-2">
                  <span className="text-[11px] text-base-content/45">
                    {isActive ? "Active shift schedule" : "Inactive / past shift"}
                  </span>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setModal({ open: true, data: sa })}
                      className="p-1.5 rounded-lg hover:bg-primary/10 text-base-content/60 hover:text-primary cursor-pointer"
                      title="Edit assignment"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(sa)}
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

      <ShiftAssignmentFormModal
        isOpen={modal.open}
        fixedEmployee={employee}
        initialData={modal.data}
        saving={createMut.isPending || updateMut.isPending}
        onClose={() => setModal({ open: false, data: null })}
        onSubmit={handleSubmit}
      />

      <EmployeeDeleteModal
        isOpen={Boolean(deleteTarget)}
        entityLabel="Shift Assignment"
        itemName={deleteTarget?.shift_name || deleteTarget?.shift_code || "Shift Assignment"}
        itemCode={deleteTarget?.branch_name || ""}
        isDeleting={deleteMut.isPending}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
      />
    </div>
  );
}
