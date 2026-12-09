import { useState } from "react";
import {
  UserCheck,
  Plus,
  Star,
  Copy,
  Check,
  Edit2,
  Trash2,
  Phone,
  Mail,
  Briefcase,
  Power,
} from "lucide-react";
import { Button } from "../../../common/components/ui/buttons/index.js";
import { toast } from "../../../common/components/toast/index.js";
import {
  useCustomerContactsByCustomer,
  useCreateCustomerContact,
  useUpdateCustomerContact,
  useSetPrimaryCustomerContact,
  useUpdateCustomerContactStatus,
  useDeleteCustomerContact,
} from "../hooks/useCustomerContacts.js";
import CustomerContactModal from "./CustomerContactModal.jsx";
import { extractList, extractCustomerError } from "../utils/customerHelper.js";

export default function CustomerContactsTab({ customerId, customerName }) {
  const { data: contactsResp, isLoading } = useCustomerContactsByCustomer(customerId);
  const contacts = extractList(contactsResp, ["contacts"]);

  const createMut = useCreateCustomerContact();
  const updateMut = useUpdateCustomerContact();
  const primaryMut = useSetPrimaryCustomerContact();
  const statusMut = useUpdateCustomerContactStatus();
  const deleteMut = useDeleteCustomerContact();

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [copiedId, setCopiedId] = useState(null);

  const handleCopy = (c) => {
    const text = [c.contact_name, c.designation, c.phone, c.alternate_phone, c.email]
      .filter(Boolean)
      .join("\n");
    navigator.clipboard.writeText(text);
    setCopiedId(c.id);
    setTimeout(() => setCopiedId(null), 1800);
  };

  const handleSubmit = async ({ payload, isEdit }) => {
    try {
      if (isEdit) {
        await updateMut.mutateAsync({ id: editing.id, data: payload });
        toast.success("Contact updated.");
      } else {
        await createMut.mutateAsync(payload);
        toast.success("Contact person added.");
      }
      setModalOpen(false);
      setEditing(null);
      return true;
    } catch (err) {
      toast.error(extractCustomerError(err, "Failed to save contact."));
      return false;
    }
  };

  if (isLoading) {
    return (
      <div className="py-12 flex items-center justify-center">
        <span className="loading loading-spinner loading-md text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-extrabold text-base-content">
            Authorized Representatives & Contacts
          </h3>
          <p className="text-xs text-base-content/60">
            Buyers, store managers, and accounts personnel for {customerName || "this customer"}.
          </p>
        </div>
        <Button
          variant="clip-six"
          size="sm"
          icon={Plus}
          onClick={() => {
            setEditing(null);
            setModalOpen(true);
          }}
        >
          Add Contact
        </Button>
      </div>

      {contacts.length === 0 ? (
        <div className="p-10 rounded-3xl bg-base-200/40 border border-base-300 text-center space-y-3">
          <div className="w-14 h-14 rounded-2xl bg-emerald-500/10 text-emerald-600 flex items-center justify-center mx-auto">
            <UserCheck className="w-7 h-7" />
          </div>
          <h4 className="text-sm font-bold text-base-content">No Additional Contacts</h4>
          <p className="text-xs text-base-content/60 max-w-md mx-auto">
            Add purchase managers, accountants, or alternate representatives for billing follow-up.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {contacts.map((c) => {
            const isPrimary = Boolean(c.is_primary);
            const isActive = c.is_active !== false;

            return (
              <div
                key={c.id}
                className={`rounded-3xl p-5 border transition-all flex flex-col justify-between ${
                  isPrimary
                    ? "bg-base-100 border-primary/40 ring-1 ring-primary/15 shadow-xs"
                    : "bg-base-100 border-base-300"
                } ${!isActive ? "opacity-65 bg-base-200/40" : ""}`}
              >
                <div>
                  <div className="flex items-start justify-between gap-2 mb-3">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      {isPrimary && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg text-[10px] font-bold bg-emerald-500/10 text-emerald-600 border border-emerald-500/20">
                          <Star className="w-3 h-3 fill-current" /> Primary
                        </span>
                      )}
                      {!isActive && (
                        <span className="px-2 py-0.5 rounded-lg text-[10px] font-bold bg-rose-500/10 text-rose-600 border border-rose-500/20">
                          Inactive
                        </span>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => handleCopy(c)}
                      className="p-1.5 rounded-xl hover:bg-base-200 text-base-content/50 hover:text-primary cursor-pointer"
                      aria-label="Copy contact"
                    >
                      {copiedId === c.id ? (
                        <Check className="w-4 h-4 text-emerald-500" />
                      ) : (
                        <Copy className="w-4 h-4" />
                      )}
                    </button>
                  </div>

                  <h4 className="font-bold text-sm text-base-content">{c.contact_name}</h4>
                  {c.designation && (
                    <p className="text-xs text-primary font-semibold flex items-center gap-1 mt-0.5">
                      <Briefcase className="w-3 h-3" /> {c.designation}
                    </p>
                  )}

                  <div className="space-y-1 text-xs text-base-content/75 mt-3">
                    {c.phone && (
                      <div className="flex items-center gap-1.5">
                        <Phone className="w-3.5 h-3.5 text-base-content/40" /> {c.phone}
                      </div>
                    )}
                    {c.alternate_phone && (
                      <div className="flex items-center gap-1.5 text-base-content/55">
                        <Phone className="w-3.5 h-3.5 text-base-content/30" /> {c.alternate_phone}
                      </div>
                    )}
                    {c.email && (
                      <div className="flex items-center gap-1.5 truncate">
                        <Mail className="w-3.5 h-3.5 text-base-content/40" /> {c.email}
                      </div>
                    )}
                  </div>
                </div>

                <div className="pt-3 mt-4 border-t border-base-200 flex items-center justify-between gap-2">
                  <div>
                    {!isPrimary && isActive && (
                      <button
                        type="button"
                        onClick={async () => {
                          try {
                            await primaryMut.mutateAsync(c.id);
                            toast.success("Set as primary contact.");
                          } catch (err) {
                            toast.error(extractCustomerError(err, "Failed to update primary contact."));
                          }
                        }}
                        className="px-2 py-1 rounded-lg text-[11px] font-semibold bg-base-200 hover:bg-primary/10 hover:text-primary cursor-pointer"
                      >
                        Set Primary
                      </button>
                    )}
                  </div>

                  <div className="flex items-center gap-1">
                    <div className="tooltip tooltip-top" data-tip={isActive ? "Deactivate" : "Activate"}>
                      <button
                        type="button"
                        onClick={async () => {
                          try {
                            await statusMut.mutateAsync({ id: c.id, is_active: !isActive });
                            toast.success(`Contact ${isActive ? "deactivated" : "activated"}.`);
                          } catch (err) {
                            toast.error(extractCustomerError(err, "Failed to update contact status."));
                          }
                        }}
                        className="p-1.5 rounded-lg hover:bg-base-200 text-base-content/60 hover:text-amber-600 cursor-pointer"
                        aria-label="Toggle status"
                      >
                        <Power className="w-4 h-4" />
                      </button>
                    </div>
                    <div className="tooltip tooltip-top" data-tip="Edit Contact">
                      <button
                        type="button"
                        onClick={() => {
                          setEditing(c);
                          setModalOpen(true);
                        }}
                        className="p-1.5 rounded-lg hover:bg-primary/10 text-base-content/60 hover:text-primary cursor-pointer"
                        aria-label="Edit"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                    </div>
                    <div className="tooltip tooltip-top tooltip-error" data-tip="Delete Contact">
                      <button
                        type="button"
                        onClick={async () => {
                          try {
                            await deleteMut.mutateAsync({ id: c.id });
                            toast.success("Contact deleted.");
                          } catch (err) {
                            toast.error(extractCustomerError(err, "Failed to delete contact."));
                          }
                        }}
                        className="p-1.5 rounded-lg hover:bg-rose-500/10 text-base-content/60 hover:text-rose-600 cursor-pointer"
                        aria-label="Delete"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <CustomerContactModal
        isOpen={modalOpen}
        customerId={customerId}
        initialData={editing}
        saving={createMut.isPending || updateMut.isPending}
        onClose={() => {
          setModalOpen(false);
          setEditing(null);
        }}
        onSubmit={handleSubmit}
      />
    </div>
  );
}

