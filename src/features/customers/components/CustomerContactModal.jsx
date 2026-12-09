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

export default function CustomerContactModal(props) {
  const { isOpen = false, initialData = null, onClose } = props;
  const { isRendered, handleClose, backdropClasses, cardClasses } = useModalAnimation(
    isOpen,
    onClose
  );

  if (!isRendered) return null;

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center p-4 ${backdropClasses}`}
      role="dialog"
      aria-modal="true"
    >
      <div
        className={`w-full max-w-lg bg-base-100 rounded-3xl shadow-2xl border border-base-300 overflow-hidden ${cardClasses}`}
      >
        <CustomerContactBody
          key={initialData?.id ? `edit-${initialData.id}` : "new"}
          {...props}
          handleClose={handleClose}
        />
      </div>
    </div>
  );
}

function CustomerContactBody({
  customerId,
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
      : EMPTY_FORM
  );
  const [errors, setErrors] = useState({});

  const setField = (k, v) => {
    setForm((p) => ({ ...p, [k]: v }));
    if (errors[k]) setErrors((p) => ({ ...p, [k]: undefined }));
  };

  const validate = () => {
    const next = {};
    if (!form.contact_name.trim()) next.contact_name = "Contact name is required.";
    if (form.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      next.email = "Invalid email format.";
    }
    return next;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      return;
    }

    const payload = {
      ...(isEdit ? {} : { customer_id: Number(customerId) }),
      contact_name: form.contact_name.trim(),
      designation: form.designation.trim() || null,
      phone: form.phone.trim() || null,
      alternate_phone: form.alternate_phone.trim() || null,
      email: form.email.trim() ? form.email.trim().toLowerCase() : null,
      is_primary: Boolean(form.is_primary),
      is_active: Boolean(form.is_active),
    };

    const ok = await onSubmit?.({ payload, isEdit });
    if (ok !== false) handleClose();
  };

  return (
    <>
        <div className="px-6 py-4 border-b border-base-200 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-emerald-500/10 text-emerald-600 flex items-center justify-center">
              <UserCheck className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-black text-base-content">
                {isEdit ? "Edit Contact Person" : "Add Contact Person"}
              </h3>
              <p className="text-xs text-base-content/60">
                Buyer, accounts coordinator, or family contact reference.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="p-1.5 rounded-xl hover:bg-base-200 text-base-content/60 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-base-content/75 mb-1.5">
                Contact Name <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                value={form.contact_name}
                onChange={(e) => setField("contact_name", e.target.value)}
                placeholder="Full name"
                className={`w-full px-3.5 py-2.5 rounded-xl bg-base-200/40 border text-sm text-base-content focus:outline-none ${
                  errors.contact_name ? "border-rose-500" : "border-base-300 focus:border-primary"
                }`}
              />
              {errors.contact_name && (
                <p className="mt-1 text-xs text-rose-500 flex items-center gap-1">
                  <AlertCircle className="w-3 h-3" /> {errors.contact_name}
                </p>
              )}
            </div>

            <div>
              <label className="block text-xs font-bold text-base-content/75 mb-1.5">
                Designation / Role
              </label>
              <input
                type="text"
                value={form.designation}
                onChange={(e) => setField("designation", e.target.value)}
                placeholder="Proprietor / Buyer / Accountant"
                className="w-full px-3.5 py-2.5 rounded-xl bg-base-200/40 border border-base-300 text-sm text-base-content focus:outline-none focus:border-primary"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-base-content/75 mb-1.5">Phone</label>
              <input
                type="text"
                value={form.phone}
                onChange={(e) => setField("phone", e.target.value)}
                placeholder="9876543210"
                className="w-full px-3.5 py-2.5 rounded-xl bg-base-200/40 border border-base-300 text-sm text-base-content focus:outline-none focus:border-primary"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-base-content/75 mb-1.5">
                Alternate Phone
              </label>
              <input
                type="text"
                value={form.alternate_phone}
                onChange={(e) => setField("alternate_phone", e.target.value)}
                placeholder="Secondary phone"
                className="w-full px-3.5 py-2.5 rounded-xl bg-base-200/40 border border-base-300 text-sm text-base-content focus:outline-none focus:border-primary"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-base-content/75 mb-1.5">Email</label>
            <input
              type="email"
              value={form.email}
              onChange={(e) => setField("email", e.target.value)}
              placeholder="contact@firm.com"
              className={`w-full px-3.5 py-2.5 rounded-xl bg-base-200/40 border text-sm text-base-content focus:outline-none ${
                errors.email ? "border-rose-500" : "border-base-300 focus:border-primary"
              }`}
            />
            {errors.email && <p className="mt-1 text-xs text-rose-500">{errors.email}</p>}
          </div>

          <div className="p-3.5 rounded-2xl bg-base-200/50 border border-base-300 flex items-center justify-between gap-4">
            <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold">
              <input
                type="checkbox"
                checked={form.is_primary}
                onChange={(e) => setField("is_primary", e.target.checked)}
                className="checkbox checkbox-primary checkbox-xs"
              />
              <span>Primary Contact</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold">
              <input
                type="checkbox"
                checked={form.is_active}
                onChange={(e) => setField("is_active", e.target.checked)}
                className="toggle toggle-success toggle-xs"
              />
              <span>Active</span>
            </label>
          </div>

          <div className="pt-2 border-t border-base-200 flex items-center justify-end gap-2.5">
            <Button variant="outline" size="sm" onClick={handleClose} disabled={saving}>
              Cancel
            </Button>
            <Button
              type="submit"
              variant="clip-six"
              size="sm"
              icon={isEdit ? Save : Plus}
              loading={saving}
            >
              {isEdit ? "Save Contact" : "Add Contact"}
            </Button>
          </div>
        </form>
    </>
  );
}

