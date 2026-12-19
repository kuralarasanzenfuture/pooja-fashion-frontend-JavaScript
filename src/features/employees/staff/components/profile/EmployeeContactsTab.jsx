import { useState } from "react";
import { PhoneCall, Plus, Star, Edit2, Trash2, Phone } from "lucide-react";
import { Button } from "../../../../../common/components/ui/buttons/index.js";
import { toast } from "../../../../../common/components/toast/index.js";
import {
  useCreateEmergencyContact,
  useUpdateEmergencyContact,
  useSetPrimaryEmergencyContact,
  useDeleteEmergencyContact,
} from "../../hooks/useEmergencyContacts.js";
import EmployeeContactModal from "./EmployeeContactModal.jsx";
import { EmployeeDeleteModal } from "../../../shared/components/EmployeeSharedUI.jsx";
import {
  EMERGENCY_RELATIONSHIP_LABELS,
  extractEmployeeError,
} from "../../../shared/utils/employeeHelper.js";

export default function EmployeeContactsTab({ employee, contacts = [], onChanged }) {
  const [modal, setModal] = useState({ open: false, data: null });
  const [deleteTarget, setDeleteTarget] = useState(null);

  const createMut = useCreateEmergencyContact();
  const updateMut = useUpdateEmergencyContact();
  const setPrimaryMut = useSetPrimaryEmergencyContact();
  const deleteMut = useDeleteEmergencyContact();

  const handleSubmit = async ({ payload, isEdit }) => {
    try {
      if (isEdit) {
        await updateMut.mutateAsync({ id: modal.data.id, data: payload });
        toast.success("Emergency contact updated.");
      } else {
        await createMut.mutateAsync(payload);
        toast.success("Emergency contact added.");
      }
      onChanged?.();
      return true;
    } catch (err) {
      toast.error(extractEmployeeError(err, "Failed to save emergency contact."));
      return false;
    }
  };

  const handleSetPrimary = async (item) => {
    try {
      await setPrimaryMut.mutateAsync(item.id);
      toast.success(`${item.contact_name} marked as primary emergency contact.`);
      onChanged?.();
    } catch (err) {
      toast.error(extractEmployeeError(err, "Failed to mark primary contact."));
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteMut.mutateAsync(deleteTarget.id);
      toast.success(`Contact "${deleteTarget.contact_name}" removed.`);
      setDeleteTarget(null);
      onChanged?.();
    } catch (err) {
      toast.error(extractEmployeeError(err, "Failed to delete contact."));
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-black text-base-content">Emergency Contacts</h3>
          <p className="text-xs text-base-content/55">
            Family members or guardians to reach in case of medical or store emergencies.
          </p>
        </div>
        <Button
          variant="clip-six"
          size="sm"
          icon={Plus}
          onClick={() => setModal({ open: true, data: null })}
        >
          Add Contact
        </Button>
      </div>

      {contacts.length === 0 ? (
        <div className="p-10 rounded-3xl border border-dashed border-base-300 bg-base-200/35 text-center space-y-2">
          <PhoneCall className="w-8 h-8 text-base-content/30 mx-auto" />
          <p className="text-sm font-bold text-base-content">No emergency contacts added</p>
          <p className="text-xs text-base-content/55">
            Add at least one emergency family contact for compliance.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {contacts.map((ct) => (
            <div
              key={ct.id}
              className="rounded-3xl border border-base-300 bg-base-100 p-5 shadow-xs space-y-3"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h4 className="font-bold text-sm text-base-content">{ct.contact_name}</h4>
                    <span className="px-2 py-0.5 rounded-lg text-[10px] font-bold bg-primary/10 text-primary border border-primary/20">
                      {EMERGENCY_RELATIONSHIP_LABELS[ct.relationship] || ct.relationship}
                    </span>
                    {ct.is_primary && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300 border border-amber-300/70">
                        <Star className="w-2.5 h-2.5 fill-current" /> Primary
                      </span>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-3 mt-2 text-xs text-base-content/75 font-mono tabular-nums">
                    <span className="inline-flex items-center gap-1">
                      <Phone className="w-3.5 h-3.5 text-primary" /> {ct.mobile}
                    </span>
                    {ct.alternate_mobile && <span>Alt: {ct.alternate_mobile}</span>}
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t border-base-200 flex items-center justify-between gap-2">
                {!ct.is_primary ? (
                  <button
                    type="button"
                    onClick={() => handleSetPrimary(ct)}
                    className="text-xs font-bold text-primary hover:underline cursor-pointer"
                  >
                    Set as Primary
                  </button>
                ) : (
                  <span className="text-[11px] text-base-content/45">Primary emergency contact</span>
                )}

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setModal({ open: true, data: ct })}
                    className="p-1.5 rounded-lg hover:bg-primary/10 text-base-content/60 hover:text-primary cursor-pointer"
                    title="Edit contact"
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(ct)}
                    className="p-1.5 rounded-lg hover:bg-rose-500/10 text-base-content/60 hover:text-rose-600 cursor-pointer"
                    title="Delete contact"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <EmployeeContactModal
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
        entityLabel="Emergency Contact"
        itemName={deleteTarget?.contact_name || ""}
        itemCode={deleteTarget?.mobile || ""}
        isDeleting={deleteMut.isPending}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
      />
    </div>
  );
}
