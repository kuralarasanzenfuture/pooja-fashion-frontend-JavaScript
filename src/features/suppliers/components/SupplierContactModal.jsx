import { useState } from "react";
import { X, UserCheck, Save, Plus, AlertCircle } from "lucide-react";
import { Button } from "../../../common/components/ui/buttons/index.js";
import { useModalAnimation } from "../../../common/hooks/useModalAnimation.js";

const EMPTY_FORM = {
  contact_name: "",
  designation: "",
  phone: "",
  alternate_phone: "",
  email: "",
  is_primary: false,
  is_active: true,
};

export default function SupplierContactModal(props) {
  const { isOpen = false, initialData = null, onClose } = props;
  const { isRendered, handleClose, backdropClasses, cardClasses } = useModalAnimation(
    isOpen,
    onClose
  );

  if (!isRendered) return null;

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 ${backdropClasses}`}
      role="dialog"
      aria-modal="true"
    >
      <div
        className={`w-full max-w-lg bg-base-100 rounded-3xl shadow-2xl border border-base-300 overflow-hidden flex flex-col max-h-[90vh] ${cardClasses}`}
      >
        <SupplierContactBody
          key={initialData?.id ? `edit-${initialData.id}` : "new"}
          {...props}
          handleClose={handleClose}
        />
      </div>
    </div>
  );
}

function SupplierContactBody({
  supplierId,
  initialData = null,
  saving = false,
  handleClose,
  onSubmit,
}) {
  const isEdit = Boolean(initialData?.id);
  const [form, setForm] = useState(() =>
    isEdit && initialData
      ? {
          contact_name: initialData.contact_name || "",
          designation: initialData.designation || "",
          phone: initialData.phone || "",
          alternate_phone: initialData.alternate_phone || "",
          email: initialData.email || "",
          is_primary: Boolean(initialData.is_primary),
          is_active: initialData.is_active !== false,
        }
      : { ...EMPTY_FORM }
  );
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (!form.contact_name.trim()) {
      setError("Contact name is required.");
      return;
    }

    const payload = {
      ...(isEdit ? {} : { supplier_id: Number(supplierId) }),
      contact_name: form.contact_name.trim(),
      designation: form.designation.trim() || null,
      phone: form.phone.trim() || null,
      alternate_phone: form.alternate_phone.trim() || null,
      email: form.email.trim() || null,
      is_primary: form.is_primary,
      is_active: form.is_active,
    };

    const ok = await onSubmit?.({ payload, isEdit });
    if (ok !== false) handleClose();
  };

  return (
    <>
      <div className="px-6 py-4 border-b border-base-200 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
            <UserCheck className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-base font-black text-base-content">
              {isEdit ? "Edit Contact Person" : "Add Contact Person"}
            </h3>
            <p className="text-[11px] text-base-content/55">
              Sales representative, accounts coordinator, or dispatch manager
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleClose}
          className="p-1.5 rounded-xl hover:bg-base-200 text-base-content/50 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-4 text-xs sm:text-sm">
        {error && (
          <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label className="block text-xs font-bold text-base-content/75 mb-1">
              Contact Name <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              placeholder="e.g. Rajesh Patel"
              value={form.contact_name}
              onChange={(e) => setForm((p) => ({ ...p, contact_name: e.target.value }))}
              className="w-full px-3.5 py-2.5 rounded-xl border border-base-300 bg-base-100 text-xs sm:text-sm font-medium focus:outline-none focus:border-primary"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-base-content/75 mb-1">
              Designation / Role
            </label>
            <input
              type="text"
              placeholder="e.g. Wholesale Sales Head"
              value={form.designation}
              onChange={(e) => setForm((p) => ({ ...p, designation: e.target.value }))}
              className="w-full px-3.5 py-2.5 rounded-xl border border-base-300 bg-base-100 text-xs sm:text-sm font-medium focus:outline-none focus:border-primary"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label className="block text-xs font-bold text-base-content/75 mb-1">Phone</label>
            <input
              type="text"
              placeholder="+91 9876543210"
              value={form.phone}
              onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
              className="w-full px-3.5 py-2.5 rounded-xl border border-base-300 bg-base-100 text-xs sm:text-sm font-medium focus:outline-none focus:border-primary"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-base-content/75 mb-1">
              Alternate Phone
            </label>
            <input
              type="text"
              placeholder="Optional"
              value={form.alternate_phone}
              onChange={(e) => setForm((p) => ({ ...p, alternate_phone: e.target.value }))}
              className="w-full px-3.5 py-2.5 rounded-xl border border-base-300 bg-base-100 text-xs sm:text-sm font-medium focus:outline-none focus:border-primary"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold text-base-content/75 mb-1">Email</label>
          <input
            type="email"
            placeholder="sales@supplier.com"
            value={form.email}
            onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
            className="w-full px-3.5 py-2.5 rounded-xl border border-base-300 bg-base-100 text-xs sm:text-sm font-medium focus:outline-none focus:border-primary"
          />
        </div>

        <div className="flex items-center justify-between gap-4 p-3.5 rounded-2xl bg-base-200/45 border border-base-300 text-xs">
          <label className="flex items-center gap-2 cursor-pointer font-semibold">
            <input
              type="checkbox"
              checked={form.is_primary}
              onChange={(e) => setForm((p) => ({ ...p, is_primary: e.target.checked }))}
              className="checkbox checkbox-primary checkbox-xs"
            />
            Primary Contact Person
          </label>
          <label className="flex items-center gap-2 cursor-pointer font-semibold">
            <input
              type="checkbox"
              checked={form.is_active}
              onChange={(e) => setForm((p) => ({ ...p, is_active: e.target.checked }))}
              className="toggle toggle-success toggle-xs"
            />
            Active
          </label>
        </div>

        <div className="flex justify-end gap-2 pt-3 border-t border-base-200">
          <Button variant="ghost" size="sm" onClick={handleClose}>
            Cancel
          </Button>
          <Button
            type="submit"
            variant="clip-six"
            size="sm"
            icon={isEdit ? Save : Plus}
            loading={saving}
          >
            {isEdit ? "Update Contact" : "Save Contact"}
          </Button>
        </div>
      </form>
    </>
  );
}

