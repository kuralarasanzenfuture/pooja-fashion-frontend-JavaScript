import { useState } from "react";
import { UserCheck, Plus, Edit2, Trash2, Phone, Mail, Star } from "lucide-react";
import { Button } from "../../../common/components/ui/buttons/index.js";
import { toast } from "../../../common/components/toast/index.js";
import {
  useSupplierContactsBySupplier,
  useCreateSupplierContact,
  useUpdateSupplierContact,
  useSetPrimarySupplierContact,
  useUpdateSupplierContactStatus,
  useDeleteSupplierContact,
} from "../hooks/useSupplierContacts.js";
import SupplierContactModal from "./SupplierContactModal.jsx";
import { extractList, extractSupplierError } from "../utils/supplierHelper.js";

export default function SupplierContactsTab({ supplierId }) {
  const [modal, setModal] = useState({ open: false, data: null });
  const { data: resp, isLoading } = useSupplierContactsBySupplier(supplierId);
  const createMut = useCreateSupplierContact();
  const updateMut = useUpdateSupplierContact();
  const primaryMut = useSetPrimarySupplierContact();
  const statusMut = useUpdateSupplierContactStatus();
  const deleteMut = useDeleteSupplierContact();

  const contacts = extractList(resp, ["contacts"]);

  const handleSave = async ({ payload, isEdit }) => {
    try {
      if (isEdit) {
        await updateMut.mutateAsync({ id: modal.data.id, data: payload });
        toast.success("Contact updated.");
      } else {
        await createMut.mutateAsync(payload);
        toast.success("Contact added.");
      }
      return true;
    } catch (err) {
      toast.error(extractSupplierError(err, "Failed to save contact."));
      return false;
    }
  };

  const handleSetPrimary = async (c) => {
    try {
      await primaryMut.mutateAsync(c.id);
      toast.success(`${c.contact_name} marked as primary contact.`);
    } catch (err) {
      toast.error(extractSupplierError(err));
    }
  };

  const handleToggleStatus = async (c) => {
    try {
      await statusMut.mutateAsync({ id: c.id, is_active: !c.is_active });
      toast.success(`Contact ${!c.is_active ? "activated" : "deactivated"}.`);
    } catch (err) {
      toast.error(extractSupplierError(err));
    }
  };

  const handleDelete = async (c) => {
    try {
      await deleteMut.mutateAsync(c.id);
      toast.success("Contact deleted.");
    } catch (err) {
      toast.error(extractSupplierError(err));
    }
  };

  if (isLoading) {
    return (
      <div className="p-10 flex justify-center">
        <span className="loading loading-spinner loading-md text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-black text-base-content">Supplier Contacts</h3>
          <p className="text-xs text-base-content/55">
            Direct sales reps, accounts managers, and mill dispatch coordinators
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
        <div className="p-10 rounded-3xl border border-dashed border-base-300 text-center space-y-2">
          <UserCheck className="w-8 h-8 text-base-content/30 mx-auto" />
          <p className="text-sm font-bold text-base-content">No contact persons added yet</p>
          <p className="text-xs text-base-content/50">
            Save key supplier contacts for faster order follow-ups and payment confirmation.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {contacts.map((c) => (
            <div
              key={c.id}
              className={`p-5 rounded-3xl border transition-all flex flex-col justify-between ${
                c.is_active
                  ? "bg-base-100 border-base-300 shadow-2xs"
                  : "bg-base-200/40 border-base-300 opacity-75"
              }`}
            >
              <div className="space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="font-bold text-sm text-base-content truncate">
                        {c.contact_name}
                      </span>
                      {c.is_primary && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200 dark:bg-amber-950/40 dark:text-amber-300">
                          <Star className="w-2.5 h-2.5 fill-current" /> Primary
                        </span>
                      )}
                    </div>
                    {c.designation && (
                      <span className="text-[11px] font-semibold text-primary block mt-0.5">
                        {c.designation}
                      </span>
                    )}
                  </div>
                  <input
                    type="checkbox"
                    checked={Boolean(c.is_active)}
                    onChange={() => handleToggleStatus(c)}
                    className="toggle toggle-success toggle-xs shrink-0"
                  />
                </div>

                <div className="space-y-1 text-xs text-base-content/75">
                  {c.phone && (
                    <div className="flex items-center gap-1.5">
                      <Phone className="w-3.5 h-3.5 text-base-content/40" />
                      <span>
                        {c.phone}
                        {c.alternate_phone ? ` / ${c.alternate_phone}` : ""}
                      </span>
                    </div>
                  )}
                  {c.email && (
                    <div className="flex items-center gap-1.5 truncate">
                      <Mail className="w-3.5 h-3.5 text-base-content/40 shrink-0" />
                      <span className="truncate">{c.email}</span>
                    </div>
                  )}
                </div>
              </div>

              <div className="flex items-center justify-between pt-3 mt-3 border-t border-base-200 text-xs">
                {!c.is_primary && c.is_active ? (
                  <button
                    type="button"
                    onClick={() => handleSetPrimary(c)}
                    className="px-2 py-1 rounded-lg bg-base-200 hover:bg-primary/10 hover:text-primary text-[11px] font-semibold cursor-pointer"
                  >
                    Set Primary
                  </button>
                ) : (
                  <span className="text-[11px] text-base-content/40 font-semibold">
                    {c.is_primary ? "Default Contact" : "Inactive"}
                  </span>
                )}
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setModal({ open: true, data: c })}
                    className="p-1.5 rounded-lg hover:bg-primary/10 text-base-content/60 hover:text-primary cursor-pointer"
                    aria-label="Edit contact"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(c)}
                    className="p-1.5 rounded-lg hover:bg-rose-500/10 text-base-content/60 hover:text-rose-600 cursor-pointer"
                    aria-label="Delete contact"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <SupplierContactModal
        isOpen={modal.open}
        supplierId={supplierId}
        initialData={modal.data}
        saving={createMut.isPending || updateMut.isPending}
        onClose={() => setModal({ open: false, data: null })}
        onSubmit={handleSave}
      />
    </div>
  );
}

