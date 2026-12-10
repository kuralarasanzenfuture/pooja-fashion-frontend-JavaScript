import { useState } from "react";
import { X, Landmark, Save, Plus, AlertCircle } from "lucide-react";
import { Button } from "../../../common/components/ui/buttons/index.js";
import { useModalAnimation } from "../../../common/hooks/useModalAnimation.js";
import FormSelect from "../../product-masters/products/components/FormSelect.jsx";
import {
  SUPPLIER_BANK_ACCOUNT_TYPES,
  SUPPLIER_BANK_TYPE_LABELS,
  IFSC_REGEX,
} from "../utils/supplierHelper.js";

const EMPTY_FORM = {
  bank_name: "",
  branch_name: "",
  account_holder_name: "",
  account_number: "",
  account_type: SUPPLIER_BANK_ACCOUNT_TYPES.CURRENT,
  ifsc_code: "",
  upi_id: "",
  is_primary: false,
  is_active: true,
};

export default function SupplierBankAccountModal(props) {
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
        className={`w-full max-w-xl bg-base-100 rounded-3xl shadow-2xl border border-base-300 overflow-hidden flex flex-col max-h-[90vh] ${cardClasses}`}
      >
        <SupplierBankAccountBody
          key={initialData?.id ? `edit-${initialData.id}` : "new"}
          {...props}
          handleClose={handleClose}
        />
      </div>
    </div>
  );
}

function SupplierBankAccountBody({
  supplierId,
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
          account_type: initialData.account_type || SUPPLIER_BANK_ACCOUNT_TYPES.CURRENT,
          ifsc_code: initialData.ifsc_code || "",
          upi_id: initialData.upi_id || "",
          is_primary: Boolean(initialData.is_primary),
          is_active: initialData.is_active !== false,
        }
      : {
          ...EMPTY_FORM,
          account_holder_name: defaultHolderName || "",
        }
  );
  const [error, setError] = useState("");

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
    if (!form.account_number.trim()) {
      setError("Account number is required.");
      return;
    }
    const ifsc = form.ifsc_code.trim().toUpperCase();
    if (ifsc && !IFSC_REGEX.test(ifsc)) {
      setError("Invalid IFSC format (expected 11 characters, e.g. HDFC0001234).");
      return;
    }

    const payload = {
      ...(isEdit ? {} : { supplier_id: Number(supplierId) }),
      bank_name: form.bank_name.trim(),
      branch_name: form.branch_name.trim() || null,
      account_holder_name: form.account_holder_name.trim(),
      account_number: form.account_number.trim(),
      account_type: form.account_type,
      ifsc_code: ifsc || null,
      upi_id: form.upi_id.trim() || null,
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
          <div className="w-9 h-9 rounded-xl bg-indigo-500/10 text-indigo-600 flex items-center justify-center">
            <Landmark className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-base font-black text-base-content">
              {isEdit ? "Edit Settlement Bank Account" : "Add Supplier Bank Account"}
            </h3>
            <p className="text-[11px] text-base-content/55">
              RTGS / NEFT / IMPS settlement details and UPI ID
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
              Bank Name <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              placeholder="e.g. HDFC Bank / ICICI Bank"
              value={form.bank_name}
              onChange={(e) => setForm((p) => ({ ...p, bank_name: e.target.value }))}
              className="w-full px-3.5 py-2.5 rounded-xl border border-base-300 bg-base-100 text-xs sm:text-sm font-medium focus:outline-none focus:border-primary"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-base-content/75 mb-1">
              Branch Name
            </label>
            <input
              type="text"
              placeholder="e.g. Ring Road Surat"
              value={form.branch_name}
              onChange={(e) => setForm((p) => ({ ...p, branch_name: e.target.value }))}
              className="w-full px-3.5 py-2.5 rounded-xl border border-base-300 bg-base-100 text-xs sm:text-sm font-medium focus:outline-none focus:border-primary"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label className="block text-xs font-bold text-base-content/75 mb-1">
              Account Holder Name <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              placeholder="Beneficiary legal name"
              value={form.account_holder_name}
              onChange={(e) => setForm((p) => ({ ...p, account_holder_name: e.target.value }))}
              className="w-full px-3.5 py-2.5 rounded-xl border border-base-300 bg-base-100 text-xs sm:text-sm font-medium focus:outline-none focus:border-primary"
            />
          </div>
          <FormSelect
            label="Account Type"
            value={form.account_type}
            options={Object.values(SUPPLIER_BANK_ACCOUNT_TYPES).map((t) => ({
              value: t,
              label: SUPPLIER_BANK_TYPE_LABELS[t] || t,
            }))}
            onChange={(v) => setForm((p) => ({ ...p, account_type: v }))}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label className="block text-xs font-bold text-base-content/75 mb-1">
              Account Number <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              placeholder="50200012345678"
              value={form.account_number}
              onChange={(e) => setForm((p) => ({ ...p, account_number: e.target.value }))}
              className="w-full px-3.5 py-2.5 rounded-xl border border-base-300 bg-base-100 font-mono text-xs sm:text-sm font-medium focus:outline-none focus:border-primary"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-base-content/75 mb-1">
              IFSC Code
            </label>
            <input
              type="text"
              maxLength={11}
              placeholder="e.g. HDFC0001234"
              value={form.ifsc_code}
              onChange={(e) => setForm((p) => ({ ...p, ifsc_code: e.target.value.toUpperCase() }))}
              className="w-full px-3.5 py-2.5 rounded-xl border border-base-300 bg-base-100 font-mono uppercase text-xs sm:text-sm font-medium focus:outline-none focus:border-primary"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold text-base-content/75 mb-1">UPI ID (Optional)</label>
          <input
            type="text"
            placeholder="e.g. supplier.pay@okhdfcbank"
            value={form.upi_id}
            onChange={(e) => setForm((p) => ({ ...p, upi_id: e.target.value }))}
            className="w-full px-3.5 py-2.5 rounded-xl border border-base-300 bg-base-100 font-mono text-xs sm:text-sm font-medium focus:outline-none focus:border-primary"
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
            Primary Settlement Account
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
            {isEdit ? "Update Bank Account" : "Save Bank Account"}
          </Button>
        </div>
      </form>
    </>
  );
}

