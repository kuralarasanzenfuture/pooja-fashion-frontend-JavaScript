import { useState } from "react";
import { useSelector } from "react-redux";
import { X, Layers, Save, Plus, AlertCircle, CheckCircle2 } from "lucide-react";
import { Button } from "../../../common/components/ui/buttons/index.js";
import { useModalAnimation } from "../../../common/hooks/useModalAnimation.js";
import { CompanySelect } from "../../company/components/index.js";
import { checkSupplierGroupCode } from "../services/supplierGroupService.js";
import { extractSupplierError } from "../utils/supplierHelper.js";

const EMPTY_FORM = {
  company_id: "",
  group_code: "",
  group_name: "",
  description: "",
  default_credit_limit: "100000",
  default_credit_days: "30",
  is_active: true,
};

export default function SupplierGroupFormModal(props) {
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
        <SupplierGroupFormBody
          key={initialData?.id ? `edit-${initialData.id}` : `new-${props.defaultCompanyId || ""}`}
          {...props}
          handleClose={handleClose}
        />
      </div>
    </div>
  );
}

function SupplierGroupFormBody({
  initialData = null,
  defaultCompanyId = "",
  saving = false,
  handleClose,
  onSubmit,
}) {
  const user = useSelector((state) => state.auth?.user);
  const roleCode = String(user?.roleCode || user?.role || "").toUpperCase();
  const userCompanyId = user?.companyId || user?.company_id || "";
  const canSelectCompany = (roleCode === "SUPERADMIN" || roleCode === "ADMIN") && !userCompanyId;

  const isEdit = Boolean(initialData?.id);
  const [form, setForm] = useState(() =>
    isEdit && initialData
      ? {
          company_id: String(initialData.company_id || userCompanyId || defaultCompanyId || ""),
          group_code: initialData.group_code || "",
          group_name: initialData.group_name || "",
          description: initialData.description || "",
          default_credit_limit: String(initialData.default_credit_limit ?? "0"),
          default_credit_days: String(initialData.default_credit_days ?? "0"),
          is_active: initialData.is_active !== false,
        }
      : {
          ...EMPTY_FORM,
          company_id: String(userCompanyId || defaultCompanyId || ""),
        }
  );
  const [error, setError] = useState("");
  const [codeCheck, setCodeCheck] = useState(null);

  const handleCheckCode = async () => {
    const code = form.group_code.trim().toUpperCase();
    if (!code) return;
    try {
      const res = await checkSupplierGroupCode({
        ...(form.company_id ? { company_id: form.company_id } : {}),
        group_code: code,
        ...(isEdit ? { exclude_id: initialData.id } : {}),
      });
      const info = res?.data || res;
      setCodeCheck(info?.exists ? "taken" : "available");
    } catch {
      setCodeCheck(null);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    const effectiveCompany = form.company_id || userCompanyId;
    if (!isEdit && canSelectCompany && !effectiveCompany) {
      setError("Please select a company.");
      return;
    }
    if (!form.group_name.trim()) {
      setError("Group name is required.");
      return;
    }

    const code = form.group_code.trim().toUpperCase();
    if (code && !/^[A-Za-z0-9_-]+$/.test(code)) {
      setError("Group code may contain letters, numbers, hyphens, and underscores only.");
      return;
    }

    const payload = {
      ...(effectiveCompany && !isEdit ? { company_id: Number(effectiveCompany) } : {}),
      ...(code ? { group_code: code } : {}),
      group_name: form.group_name.trim(),
      description: form.description.trim() || null,
      default_credit_limit: Number(form.default_credit_limit || 0),
      default_credit_days: parseInt(form.default_credit_days || "0", 10),
      is_active: form.is_active,
    };

    try {
      const ok = await onSubmit?.({ payload, isEdit });
      if (ok !== false) handleClose();
    } catch (err) {
      setError(extractSupplierError(err, "Failed to save supplier group."));
    }
  };

  return (
    <>
      <div className="px-6 py-4 border-b border-base-200 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
            <Layers className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-base font-black text-base-content">
              {isEdit ? "Edit Supplier Group" : "Create Supplier Group"}
            </h3>
            <p className="text-[11px] text-base-content/55">
              Define trade credit terms for mills, wholesalers, and distributors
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

        {canSelectCompany && !isEdit && (
          <CompanySelect
            label="Company *"
            value={form.company_id}
            onChange={(val) => setForm((p) => ({ ...p, company_id: val }))}
          />
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label className="block text-xs font-bold text-base-content/75 mb-1">
              Group Name <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              placeholder="e.g. Handloom Weaver Collective"
              value={form.group_name}
              onChange={(e) => setForm((p) => ({ ...p, group_name: e.target.value }))}
              className="w-full px-3.5 py-2.5 rounded-xl border border-base-300 bg-base-100 text-xs sm:text-sm font-medium focus:outline-none focus:border-primary"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-bold text-base-content/75">
                Group Code <span className="text-base-content/40 font-normal">(optional)</span>
              </label>
              {codeCheck === "available" && (
                <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-600">
                  <CheckCircle2 className="w-3 h-3" /> Available
                </span>
              )}
              {codeCheck === "taken" && (
                <span className="text-[10px] font-bold text-rose-600">Already exists</span>
              )}
            </div>
            <input
              type="text"
              placeholder="Auto-derived if blank"
              value={form.group_code}
              onBlur={handleCheckCode}
              onChange={(e) => {
                setCodeCheck(null);
                setForm((p) => ({ ...p, group_code: e.target.value.toUpperCase() }));
              }}
              className="w-full px-3.5 py-2.5 rounded-xl border border-base-300 bg-base-100 font-mono uppercase text-xs sm:text-sm font-medium focus:outline-none focus:border-primary"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label className="block text-xs font-bold text-base-content/75 mb-1">
              Default Credit Limit (₹)
            </label>
            <input
              type="number"
              min="0"
              step="100"
              value={form.default_credit_limit}
              onChange={(e) => setForm((p) => ({ ...p, default_credit_limit: e.target.value }))}
              className="w-full px-3.5 py-2.5 rounded-xl border border-base-300 bg-base-100 font-mono text-xs sm:text-sm font-medium focus:outline-none focus:border-primary"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-base-content/75 mb-1">
              Default Credit Days (Net)
            </label>
            <input
              type="number"
              min="0"
              value={form.default_credit_days}
              onChange={(e) => setForm((p) => ({ ...p, default_credit_days: e.target.value }))}
              className="w-full px-3.5 py-2.5 rounded-xl border border-base-300 bg-base-100 font-mono text-xs sm:text-sm font-medium focus:outline-none focus:border-primary"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold text-base-content/75 mb-1">Description</label>
          <textarea
            rows={2}
            placeholder="Trade credit agreement notes or segment description..."
            value={form.description}
            onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
            className="w-full px-3.5 py-2.5 rounded-xl border border-base-300 bg-base-100 text-xs sm:text-sm font-medium focus:outline-none focus:border-primary"
          />
        </div>

        <label className="flex items-center justify-between p-3.5 rounded-2xl bg-base-200/45 border border-base-300 cursor-pointer text-xs font-semibold">
          <span>Active (Available when onboarding suppliers)</span>
          <input
            type="checkbox"
            checked={form.is_active}
            onChange={(e) => setForm((p) => ({ ...p, is_active: e.target.checked }))}
            className="toggle toggle-success toggle-sm"
          />
        </label>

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
            {isEdit ? "Update Group" : "Create Group"}
          </Button>
        </div>
      </form>
    </>
  );
}

