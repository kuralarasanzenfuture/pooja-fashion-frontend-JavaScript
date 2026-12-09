import { useState } from "react";
import { useSelector } from "react-redux";
import { X, Users, Save, Plus, AlertCircle, ShieldCheck } from "lucide-react";
import { Button } from "../../../common/components/ui/buttons/index.js";
import { useModalAnimation } from "../../../common/hooks/useModalAnimation.js";
import { CompanySelect } from "../../company/components/index.js";

const EMPTY_FORM = {
  company_id: "",
  group_code: "",
  group_name: "",
  description: "",
  default_credit_limit: "0",
  default_credit_days: "0",
  is_active: true,
};

export default function CustomerGroupFormModal(props) {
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
        className={`w-full max-w-xl bg-base-100 rounded-3xl shadow-2xl border border-base-300 overflow-hidden ${cardClasses}`}
      >
        <CustomerGroupFormBody
          key={initialData?.id ? `edit-${initialData.id}` : "new"}
          {...props}
          handleClose={handleClose}
        />
      </div>
    </div>
  );
}

function CustomerGroupFormBody({
  initialData = null,
  defaultCompanyId = "",
  saving = false,
  handleClose,
  onSubmit,
}) {
  const isEdit = Boolean(initialData?.id);
  const user = useSelector((state) => state.auth?.user);
  const roleCode = String(user?.roleCode || user?.role || "").toUpperCase();
  const userCompanyId = user?.companyId || user?.company_id || "";
  const canSelectCompany = (roleCode === "SUPERADMIN" || roleCode === "ADMIN") && !userCompanyId;

  const [form, setForm] = useState(() =>
    isEdit && initialData
      ? {
          company_id: initialData.company_id ? String(initialData.company_id) : "",
          group_code: initialData.group_code || "",
          group_name: initialData.group_name || "",
          description: initialData.description || "",
          default_credit_limit: String(initialData.default_credit_limit ?? 0),
          default_credit_days: String(initialData.default_credit_days ?? 0),
          is_active: initialData.is_active !== false,
        }
      : {
          ...EMPTY_FORM,
          company_id: String(userCompanyId || defaultCompanyId || ""),
        }
  );
  const [errors, setErrors] = useState({});

  const validate = () => {
    const next = {};
    if (!isEdit && canSelectCompany && !form.company_id) {
      next.company_id = "Target company is required.";
    }
    const name = form.group_name.trim();
    if (!name) {
      next.group_name = "Group name is required.";
    } else if (name.length > 100) {
      next.group_name = "Group name cannot exceed 100 characters.";
    }
    const code = form.group_code.trim();
    if (code && !/^[A-Za-z0-9_-]+$/.test(code)) {
      next.group_code = "Use letters, numbers, hyphens, or underscores only.";
    }
    const limitVal = Number(form.default_credit_limit);
    if (Number.isNaN(limitVal) || limitVal < 0) {
      next.default_credit_limit = "Credit limit cannot be negative.";
    }
    const daysVal = Number(form.default_credit_days);
    if (Number.isNaN(daysVal) || !Number.isInteger(daysVal) || daysVal < 0) {
      next.default_credit_days = "Credit days must be a non-negative integer.";
    }
    return next;
  };

  const handleChange = (field, val) => {
    setForm((prev) => ({ ...prev, [field]: val }));
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: undefined }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      return;
    }

    const payload = {
      ...(isEdit
        ? {}
        : canSelectCompany && form.company_id
        ? { company_id: Number(form.company_id) }
        : userCompanyId
        ? { company_id: Number(userCompanyId) }
        : {}),
      group_name: form.group_name.trim(),
      ...(form.group_code.trim() ? { group_code: form.group_code.trim().toUpperCase() } : {}),
      description: form.description.trim() || null,
      default_credit_limit: Number(form.default_credit_limit || 0),
      default_credit_days: parseInt(form.default_credit_days || "0", 10),
      is_active: Boolean(form.is_active),
    };

    const ok = await onSubmit?.({ payload, isEdit });
    if (ok !== false) handleClose();
  };

  return (
    <>
        {/* Header */}
        <div className="flex items-center justify-between px-6 pt-5 pb-4 border-b border-base-200">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-black text-base-content tracking-tight">
                {isEdit ? "Edit Customer Group" : "New Customer Group"}
              </h2>
              <p className="text-xs text-base-content/60">
                Define default credit terms and pricing tier segmentation.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="p-1.5 rounded-xl hover:bg-base-200 text-base-content/60 hover:text-base-content transition-colors cursor-pointer"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
          {!isEdit && canSelectCompany && (
            <CompanySelect
              value={form.company_id}
              onChange={(val) => handleChange("company_id", val ? String(val) : "")}
              required={true}
              error={errors.company_id}
              label="Target Company"
              placeholder="-- Select Company --"
            />
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-base-content/75 mb-1.5">
                Group Name <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                value={form.group_name}
                onChange={(e) => handleChange("group_name", e.target.value)}
                placeholder="e.g. Wholesale Buyers"
                className={`w-full px-3.5 py-2.5 rounded-xl bg-base-200/50 border text-sm text-base-content placeholder:text-base-content/40 focus:outline-none focus:ring-2 focus:ring-primary/20 ${
                  errors.group_name
                    ? "border-rose-500 focus:border-rose-500"
                    : "border-base-300 focus:border-primary"
                }`}
              />
              {errors.group_name && (
                <p className="mt-1 text-xs text-rose-500 flex items-center gap-1">
                  <AlertCircle className="w-3 h-3" /> {errors.group_name}
                </p>
              )}
            </div>

            <div>
              <label className="block text-xs font-bold text-base-content/75 mb-1.5">
                Group Code{" "}
                <span className="text-[11px] font-normal text-base-content/50">(optional)</span>
              </label>
              <input
                type="text"
                value={form.group_code}
                onChange={(e) => handleChange("group_code", e.target.value.toUpperCase())}
                placeholder="e.g. WHOLESALE"
                className={`w-full px-3.5 py-2.5 rounded-xl bg-base-200/50 border font-mono text-sm text-base-content placeholder:text-base-content/40 focus:outline-none focus:ring-2 focus:ring-primary/20 ${
                  errors.group_code
                    ? "border-rose-500 focus:border-rose-500"
                    : "border-base-300 focus:border-primary"
                }`}
              />
              {errors.group_code && (
                <p className="mt-1 text-xs text-rose-500 flex items-center gap-1">
                  <AlertCircle className="w-3 h-3" /> {errors.group_code}
                </p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-base-content/75 mb-1.5">
                Default Credit Limit (₹)
              </label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={form.default_credit_limit}
                onChange={(e) => handleChange("default_credit_limit", e.target.value)}
                className={`w-full px-3.5 py-2.5 rounded-xl bg-base-200/50 border text-sm font-mono text-base-content focus:outline-none focus:ring-2 focus:ring-primary/20 ${
                  errors.default_credit_limit
                    ? "border-rose-500 focus:border-rose-500"
                    : "border-base-300 focus:border-primary"
                }`}
              />
              {errors.default_credit_limit && (
                <p className="mt-1 text-xs text-rose-500">{errors.default_credit_limit}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-bold text-base-content/75 mb-1.5">
                Default Credit Days
              </label>
              <input
                type="number"
                min="0"
                step="1"
                value={form.default_credit_days}
                onChange={(e) => handleChange("default_credit_days", e.target.value)}
                className={`w-full px-3.5 py-2.5 rounded-xl bg-base-200/50 border text-sm font-mono text-base-content focus:outline-none focus:ring-2 focus:ring-primary/20 ${
                  errors.default_credit_days
                    ? "border-rose-500 focus:border-rose-500"
                    : "border-base-300 focus:border-primary"
                }`}
              />
              {errors.default_credit_days && (
                <p className="mt-1 text-xs text-rose-500">{errors.default_credit_days}</p>
              )}
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-base-content/75 mb-1.5">
              Description & Credit Policy Notes
            </label>
            <textarea
              rows={2}
              value={form.description}
              onChange={(e) => handleChange("description", e.target.value)}
              placeholder="Outline eligibility, billing cycle, or wholesale terms..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-base-200/50 border border-base-300 text-sm text-base-content placeholder:text-base-content/40 focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
            />
          </div>

          {/* Active toggle */}
          <div className="p-3.5 rounded-2xl bg-base-200/50 border border-base-300 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-emerald-500/10 text-emerald-600 flex items-center justify-center">
                <ShieldCheck className="w-4 h-4" />
              </div>
              <div>
                <p className="text-xs font-bold text-base-content">Active Group Status</p>
                <p className="text-[11px] text-base-content/55">
                  Available for assigning to new customer profiles
                </p>
              </div>
            </div>
            <input
              type="checkbox"
              checked={form.is_active}
              onChange={(e) => handleChange("is_active", e.target.checked)}
              className="toggle toggle-success toggle-sm"
            />
          </div>

          <div className="pt-3 border-t border-base-200 flex items-center justify-end gap-2.5">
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
              {isEdit ? "Save Changes" : "Create Group"}
            </Button>
          </div>
        </form>
    </>
  );
}

