import { useState } from "react";
import { X, Landmark, Save, Plus, AlertCircle } from "lucide-react";
import { Button } from "../../../../../common/components/ui/buttons/index.js";
import { useModalAnimation } from "../../../../../common/hooks/useModalAnimation.js";
import FormSelect from "../../../../product-masters/products/components/FormSelect.jsx";
import {
  EMPLOYEE_BANK_ACCOUNT_TYPES,
  EMPLOYEE_BANK_TYPE_LABELS,
  IFSC_REGEX,
  sanitizeDigits,
} from "../../../shared/utils/employeeHelper.js";

export default function EmployeeBankModal(props) {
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
        className={`w-full max-w-xl bg-base-100 rounded-3xl border border-base-300 shadow-2xl overflow-hidden flex flex-col max-h-[90dvh] ${cardClasses}`}
        onClick={(e) => e.stopPropagation()}
      >
        <BankModalBody
          key={initialData?.id ? `edit-bk-${initialData.id}` : "new-bk"}
          {...props}
          handleClose={handleClose}
        />
      </div>
    </div>
  );
}

function BankModalBody({
  companyId,
  employeeId,
  defaultHolderName = "",
  initialData = null,
  saving = false,
  handleClose,
  onSubmit,
}) {
  const isEdit = Boolean(initialData?.id);
  const [form, setForm] = useState(() =>
    isEdit && initialData
      ? {
          bank_name: initialData.bank_name || "",
          branch_name: initialData.branch_name || "",
          account_holder_name: initialData.account_holder_name || "",
          account_number: initialData.account_number || "",
          account_type: initialData.account_type || "salary",
          ifsc_code: initialData.ifsc_code || "",
          is_primary: Boolean(initialData.is_primary),
          is_active: initialData.is_active !== false,
        }
      : {
          bank_name: "",
          branch_name: "",
          account_holder_name: defaultHolderName || "",
          account_number: "",
          account_type: "salary",
          ifsc_code: "",
          is_primary: false,
          is_active: true,
        }
  );
  const [error, setError] = useState("");

  const accountTypeOptions = EMPLOYEE_BANK_ACCOUNT_TYPES.map((t) => ({
    value: t,
    label: EMPLOYEE_BANK_TYPE_LABELS[t] || t,
  }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (!form.bank_name.trim()) {
      setError("Bank name is required.");
      return;
    }
    if (!form.account_holder_name.trim()) {
      setError("Account holder name is required.");
      return;
    }
    if (!isEdit && !/^\d{4,30}$/.test(form.account_number.trim())) {
      setError("Account number must contain 4–30 numeric digits only.");
      return;
    }
    if (isEdit && form.account_number.trim() && !/^\d{4,30}$/.test(form.account_number.trim())) {
      setError("Account number must contain 4–30 numeric digits only.");
      return;
    }
    const ifsc = form.ifsc_code.trim().toUpperCase();
    if (ifsc && !IFSC_REGEX.test(ifsc)) {
      setError("Invalid IFSC format (expected 11 characters, e.g. SBIN0001234).");
      return;
    }

    const payload = {
      ...(isEdit
        ? {}
        : {
            company_id: Number(companyId),
            employee_id: Number(employeeId),
          }),
      bank_name: form.bank_name.trim(),
      branch_name: form.branch_name.trim() || null,
      account_holder_name: form.account_holder_name.trim(),
      ...(form.account_number.trim() ? { account_number: form.account_number.trim() } : {}),
      account_type: form.account_type,
      ifsc_code: ifsc || null,
      is_primary: form.is_active && Boolean(form.is_primary),
      is_active: Boolean(form.is_active),
    };

    const ok = await onSubmit?.({ payload, isEdit });
    if (ok !== false) handleClose();
  };

  return (
    <>
      <div className="px-6 py-4 border-b border-base-200 flex items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
            <Landmark className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-base font-black text-base-content">
              {isEdit ? "Edit Salary / Bank Account" : "Add Salary / Bank Account"}
            </h3>
            <p className="text-xs text-base-content/55">
              Encrypted AES-256 salary disbursement bank details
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

      <form onSubmit={handleSubmit} className="p-6 space-y-4 overflow-y-auto scrollbar-thin">
        {error && (
          <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label className="block text-xs font-bold text-base-content/75 mb-1">
              Bank Name <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              placeholder="e.g. State Bank of India"
              value={form.bank_name}
              onChange={(e) => setForm((p) => ({ ...p, bank_name: e.target.value }))}
              className="w-full px-3.5 py-2.5 rounded-xl border border-base-300 bg-base-100 text-sm focus:outline-none focus:border-primary"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-base-content/75 mb-1">
              Branch Name
            </label>
            <input
              type="text"
              placeholder="e.g. T. Nagar Branch"
              value={form.branch_name}
              onChange={(e) => setForm((p) => ({ ...p, branch_name: e.target.value }))}
              className="w-full px-3.5 py-2.5 rounded-xl border border-base-300 bg-base-100 text-sm focus:outline-none focus:border-primary"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-base-content/75 mb-1">
              Account Holder Name <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              placeholder="Beneficiary name"
              value={form.account_holder_name}
              onChange={(e) => setForm((p) => ({ ...p, account_holder_name: e.target.value }))}
              className="w-full px-3.5 py-2.5 rounded-xl border border-base-300 bg-base-100 text-sm focus:outline-none focus:border-primary"
            />
          </div>
          <FormSelect
            label="Account Type"
            value={form.account_type}
            options={accountTypeOptions}
            onChange={(v) => setForm((p) => ({ ...p, account_type: v || "salary" }))}
            searchable={false}
            size="md"
          />
          <div>
            <label className="block text-xs font-bold text-base-content/75 mb-1">
              Account Number {!isEdit && <span className="text-rose-500">*</span>}
            </label>
            <input
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              maxLength={30}
              placeholder={
                isEdit && initialData?.account_number_masked
                  ? `${initialData.account_number_masked} (leave blank to keep)`
                  : "Enter numeric account number"
              }
              value={form.account_number}
              onChange={(e) =>
                setForm((p) => ({
                  ...p,
                  account_number: sanitizeDigits(e.target.value, 30),
                }))
              }
              className="w-full px-3.5 py-2.5 rounded-xl border border-base-300 bg-base-100 font-mono text-sm focus:outline-none focus:border-primary"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-base-content/75 mb-1">
              IFSC Code
            </label>
            <input
              type="text"
              maxLength={11}
              placeholder="e.g. SBIN0001234"
              value={form.ifsc_code}
              onChange={(e) => setForm((p) => ({ ...p, ifsc_code: e.target.value.toUpperCase() }))}
              className="w-full px-3.5 py-2.5 rounded-xl border border-base-300 bg-base-100 font-mono uppercase text-sm focus:outline-none focus:border-primary"
            />
          </div>
        </div>

        <div className="flex items-center justify-between gap-4 p-3.5 rounded-2xl bg-base-200/45 border border-base-300 text-xs">
          <label className="flex items-center gap-2 cursor-pointer font-semibold">
            <input
              type="checkbox"
              checked={form.is_primary}
              disabled={!form.is_active}
              onChange={(e) => setForm((p) => ({ ...p, is_primary: e.target.checked }))}
              className="checkbox checkbox-primary checkbox-xs"
            />
            Primary Salary Account
          </label>
          <label className="flex items-center gap-2 cursor-pointer font-semibold">
            <input
              type="checkbox"
              checked={form.is_active}
              onChange={(e) =>
                setForm((p) => ({
                  ...p,
                  is_active: e.target.checked,
                  ...(e.target.checked ? {} : { is_primary: false }),
                }))
              }
              className="toggle toggle-success toggle-xs"
            />
            Active
          </label>
        </div>

        <div className="pt-3 border-t border-base-200 flex items-center justify-end gap-2.5">
          <Button variant="outline" size="sm" onClick={handleClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" variant="clip-six" size="sm" icon={isEdit ? Save : Plus} loading={saving}>
            {isEdit ? "Update Bank Account" : "Save Bank Account"}
          </Button>
        </div>
      </form>
    </>
  );
}
