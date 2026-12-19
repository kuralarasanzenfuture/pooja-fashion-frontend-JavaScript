import { useState } from "react";
import { X, PhoneCall, Save, Plus, AlertCircle } from "lucide-react";
import { Button } from "../../../../../common/components/ui/buttons/index.js";
import { useModalAnimation } from "../../../../../common/hooks/useModalAnimation.js";
import FormSelect from "../../../../product-masters/products/components/FormSelect.jsx";
import {
  EMERGENCY_RELATIONSHIPS,
  EMERGENCY_RELATIONSHIP_LABELS,
  sanitizeDigits,
} from "../../../shared/utils/employeeHelper.js";

export default function EmployeeContactModal(props) {
  const { isOpen = false, initialData = null, onClose } = props;
  const { isRendered, handleClose, backdropClasses, cardClasses } = useModalAnimation(
    isOpen,
    onClose
  );

  if (!isRendered) return null;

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
        className={`w-full max-w-lg bg-base-100 rounded-3xl border border-base-300 shadow-2xl overflow-hidden ${cardClasses}`}
        onClick={(e) => e.stopPropagation()}
      >
        <ContactModalBody
          key={initialData?.id ? `edit-ec-${initialData.id}` : "new-ec"}
          {...props}
          handleClose={handleClose}
        />
      </div>
    </div>
  );
}

function ContactModalBody({
  companyId,
  employeeId,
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
          relationship: initialData.relationship || "father",
          mobile: initialData.mobile || "",
          alternate_mobile: initialData.alternate_mobile || "",
          is_primary: Boolean(initialData.is_primary),
        }
      : {
          contact_name: "",
          relationship: "father",
          mobile: "",
          alternate_mobile: "",
          is_primary: false,
        }
  );
  const [error, setError] = useState("");

  const relationshipOptions = EMERGENCY_RELATIONSHIPS.map((rel) => ({
    value: rel,
    label: EMERGENCY_RELATIONSHIP_LABELS[rel] || rel,
  }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (!form.contact_name.trim()) {
      setError("Contact name is required.");
      return;
    }
    if (!/^\d{10,15}$/.test(form.mobile.trim())) {
      setError("Mobile number must be 10–15 numeric digits.");
      return;
    }
    if (form.alternate_mobile.trim() && !/^\d{10,15}$/.test(form.alternate_mobile.trim())) {
      setError("Alternate mobile number must be 10–15 numeric digits.");
      return;
    }

    const payload = {
      ...(isEdit
        ? {}
        : {
            company_id: Number(companyId),
            employee_id: Number(employeeId),
          }),
      contact_name: form.contact_name.trim(),
      relationship: form.relationship,
      mobile: form.mobile.trim(),
      alternate_mobile: form.alternate_mobile.trim() || null,
      is_primary: Boolean(form.is_primary),
    };

    const ok = await onSubmit?.({ payload, isEdit });
    if (ok !== false) handleClose();
  };

  return (
    <>
      <div className="px-6 py-4 border-b border-base-200 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
            <PhoneCall className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-base font-black text-base-content">
              {isEdit ? "Edit Emergency Contact" : "Add Emergency Contact"}
            </h3>
            <p className="text-xs text-base-content/55">
              Urgent next-of-kin contact details for workplace emergencies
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

      <form onSubmit={handleSubmit} className="p-6 space-y-4">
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
              maxLength={150}
              placeholder="e.g. Meenakshi"
              value={form.contact_name}
              onChange={(e) => setForm((p) => ({ ...p, contact_name: e.target.value }))}
              className="w-full px-3.5 py-2.5 rounded-xl border border-base-300 bg-base-100 text-sm focus:outline-none focus:border-primary"
            />
          </div>

          <FormSelect
            label="Relationship"
            value={form.relationship}
            options={relationshipOptions}
            onChange={(v) => setForm((p) => ({ ...p, relationship: v || "father" }))}
            required={true}
            searchable={false}
            size="md"
          />

          <div>
            <label className="block text-xs font-bold text-base-content/75 mb-1">
              Mobile Number <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              maxLength={15}
              placeholder="10-digit mobile"
              value={form.mobile}
              onChange={(e) =>
                setForm((p) => ({ ...p, mobile: sanitizeDigits(e.target.value, 15) }))
              }
              className="w-full px-3.5 py-2.5 rounded-xl border border-base-300 bg-base-100 font-mono text-sm focus:outline-none focus:border-primary"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-base-content/75 mb-1">
              Alternate Mobile
            </label>
            <input
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              maxLength={15}
              placeholder="Optional"
              value={form.alternate_mobile}
              onChange={(e) =>
                setForm((p) => ({
                  ...p,
                  alternate_mobile: sanitizeDigits(e.target.value, 15),
                }))
              }
              className="w-full px-3.5 py-2.5 rounded-xl border border-base-300 bg-base-100 font-mono text-sm focus:outline-none focus:border-primary"
            />
          </div>
        </div>

        <label className="p-3 rounded-2xl bg-base-200/50 border border-base-300 flex items-center gap-2.5 text-xs font-bold text-base-content cursor-pointer">
          <input
            type="checkbox"
            checked={Boolean(form.is_primary)}
            onChange={(e) => setForm((p) => ({ ...p, is_primary: e.target.checked }))}
            className="checkbox checkbox-primary checkbox-xs"
          />
          <span>Primary Emergency Contact</span>
        </label>

        <div className="pt-3 border-t border-base-200 flex items-center justify-end gap-2.5">
          <Button variant="outline" size="sm" onClick={handleClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" variant="clip-six" size="sm" icon={isEdit ? Save : Plus} loading={saving}>
            {isEdit ? "Update Contact" : "Save Contact"}
          </Button>
        </div>
      </form>
    </>
  );
}
