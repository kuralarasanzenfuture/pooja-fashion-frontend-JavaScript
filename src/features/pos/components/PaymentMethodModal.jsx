import { useState } from "react";
import { useSelector } from "react-redux";
import { X, CreditCard, Lock, Save, AlertCircle } from "lucide-react";
import { Button } from "../../../common/components/ui/buttons/index.js";
import { useModalAnimation } from "../../../common/hooks/useModalAnimation.js";
import { CompanySelect } from "../../company/components/index.js";
import FormSelect from "../../product-masters/products/components/FormSelect.jsx";
import { StockNumberInput, StockTextInput } from "../../stock/components/StockFormInput.jsx";
import { PAYMENT_METHOD_TYPES, PAYMENT_METHOD_TYPE_LABELS } from "../utils/posHelper.js";

export default function PaymentMethodModal(props) {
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
        className={`w-full max-w-lg bg-base-100 rounded-3xl shadow-2xl border border-base-300 overflow-hidden flex flex-col max-h-[90vh] ${cardClasses}`}
      >
        <PaymentMethodFormBody
          key={initialData?.id ? `edit-pm-${initialData.id}` : `new-pm-${props.defaultCompanyId || ""}`}
          {...props}
          handleClose={handleClose}
        />
      </div>
    </div>
  );
}

function PaymentMethodFormBody({
  initialData = null,
  defaultCompanyId = "",
  saving = false,
  handleClose,
  onSubmit,
}) {
  const user = useSelector((state) => state.auth?.user);
  const roleCode = String(user?.roleCode || user?.role || "").toUpperCase();
  const userCompanyId = user?.companyId || user?.company_id || "";
  const canSelectCompany =
    (roleCode === "SUPERADMIN" || roleCode === "SUPER_ADMIN" || roleCode === "ADMIN") &&
    !userCompanyId;
  const isEdit = Boolean(initialData?.id);

  const [form, setForm] = useState(() => ({
    company_id: String(initialData?.company_id || defaultCompanyId || userCompanyId || ""),
    method_name: initialData?.method_name || "",
    method_code: initialData?.method_code || "",
    method_type: initialData?.method_type || PAYMENT_METHOD_TYPES.UPI,
    display_order: String(initialData?.display_order ?? 0),
    requires_reference: Boolean(initialData?.requires_reference),
    is_active: initialData?.is_active !== undefined ? Boolean(initialData.is_active) : true,
  }));
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (!form.method_name.trim()) {
      setError("Payment method name is required.");
      return;
    }

    const payload = isEdit
      ? {
          method_name: form.method_name.trim(),
          method_type: form.method_type,
          display_order: Math.max(0, Number(form.display_order || 0)),
          requires_reference: Boolean(form.requires_reference),
          is_active: Boolean(form.is_active),
        }
      : {
          ...(canSelectCompany && form.company_id ? { company_id: Number(form.company_id) } : {}),
          method_name: form.method_name.trim(),
          method_type: form.method_type,
          display_order: Math.max(0, Number(form.display_order || 0)),
          requires_reference: Boolean(form.requires_reference),
          is_active: Boolean(form.is_active),
        };

    await onSubmit?.(payload, handleClose);
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col flex-1 min-h-0">
      <div className="px-6 py-4 bg-gradient-to-r from-indigo-500/10 via-sky-500/5 to-transparent border-b border-base-200 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-2xl bg-indigo-600/15 text-indigo-600 border border-indigo-500/20">
            <CreditCard className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-black text-base-content">
              {isEdit ? "Edit Payment Method" : "Add Payment Method"}
            </h3>
            <p className="text-xs text-base-content/60">
              Configure checkout tenders accepted at POS & billing counters
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleClose}
          className="p-2 rounded-xl hover:bg-base-200 text-base-content/60"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="p-6 space-y-4 overflow-y-auto">
        {error && (
          <div className="p-3 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-rose-600 text-xs font-semibold flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {canSelectCompany && !isEdit && (
            <div className="sm:col-span-2">
              <CompanySelect
                label="Company"
                value={form.company_id}
                onChange={(val) => setForm((p) => ({ ...p, company_id: val }))}
              />
            </div>
          )}

          <div className="sm:col-span-2">
            <StockTextInput
              label="Tender Display Name"
              required
              size="sm"
              value={form.method_name}
              onChange={(val) => setForm((p) => ({ ...p, method_name: val }))}
              placeholder="e.g. GPay / PhonePe UPI"
            />
          </div>

          <FormSelect
            label="Tender Category"
            required
            value={form.method_type}
            onChange={(val) => setForm((p) => ({ ...p, method_type: val }))}
            options={Object.entries(PAYMENT_METHOD_TYPE_LABELS).map(([value, label]) => ({
              value,
              label,
            }))}
            size="sm"
          />

          <StockNumberInput
            label="Sort Priority"
            min={0}
            stepper
            size="sm"
            value={form.display_order}
            onChange={(val) => setForm((p) => ({ ...p, display_order: val }))}
          />

          <div className="sm:col-span-2">
            <label className="text-[11px] font-bold uppercase tracking-wider text-base-content/60 mb-1.5 block">
              Method Code
            </label>
            <div className="w-full h-9 px-3 rounded-xl border border-base-300 bg-base-200/55 text-xs font-mono font-bold flex items-center justify-between gap-2 select-none">
              <span className="text-base-content/65">
                {isEdit && form.method_code ? form.method_code : "Auto-generated on save"}
              </span>
              <Lock className="w-3.5 h-3.5 text-base-content/40 shrink-0" />
            </div>
          </div>

          <label className="flex items-center gap-2.5 p-3 rounded-xl border border-base-300 bg-base-200/35 cursor-pointer">
            <input
              type="checkbox"
              checked={form.requires_reference}
              onChange={(e) => setForm((p) => ({ ...p, requires_reference: e.target.checked }))}
              className="toggle toggle-primary toggle-sm"
            />
            <span className="text-xs font-bold">Require Txn Ref #</span>
          </label>

          <label className="flex items-center gap-2.5 p-3 rounded-xl border border-base-300 bg-base-200/35 cursor-pointer">
            <input
              type="checkbox"
              checked={form.is_active}
              onChange={(e) => setForm((p) => ({ ...p, is_active: e.target.checked }))}
              className="toggle toggle-success toggle-sm"
            />
            <span className="text-xs font-bold">Active in Checkout</span>
          </label>
        </div>
      </div>

      <div className="px-6 py-4 bg-base-200/40 border-t border-base-200 flex items-center justify-end gap-2">
        <Button type="button" variant="ghost" size="sm" onClick={handleClose} disabled={saving}>
          Cancel
        </Button>
        <Button type="submit" variant="clip-six" size="sm" icon={Save} loading={saving}>
          {isEdit ? "Update Method" : "Create Method"}
        </Button>
      </div>
    </form>
  );
}
