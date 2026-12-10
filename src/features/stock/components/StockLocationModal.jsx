import { useState, useMemo } from "react";
import { useSelector } from "react-redux";
import { X, Warehouse, Save, Lock, AlertCircle } from "lucide-react";
import { Button } from "../../../common/components/ui/buttons/index.js";
import { useModalAnimation } from "../../../common/hooks/useModalAnimation.js";
import { CompanySelect } from "../../company/components/index.js";
import FormSelect from "../../product-masters/products/components/FormSelect.jsx";
import { useBranchesByCompany } from "../../purchases/hooks/usePurchaseLookups.js";
import { StockTextInput } from "./StockFormInput.jsx";
import {
  STOCK_LOCATION_TYPES,
  STOCK_LOCATION_TYPE_LABELS,
  extractList,
} from "../utils/stockHelper.js";

export default function StockLocationModal(props) {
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
        className={`w-full max-w-xl bg-base-100 rounded-3xl shadow-2xl border border-base-300 overflow-hidden flex flex-col max-h-[90vh] ${cardClasses}`}
      >
        <StockLocationFormBody
          key={initialData?.id ? `edit-loc-${initialData.id}` : `new-loc-${props.defaultCompanyId || ""}`}
          {...props}
          handleClose={handleClose}
        />
      </div>
    </div>
  );
}

function StockLocationFormBody({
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

  const [form, setForm] = useState(() => ({
    company_id: String(initialData?.company_id || defaultCompanyId || userCompanyId || ""),
    branch_id: initialData?.branch_id ? String(initialData.branch_id) : "",
    location_code: initialData?.location_code || "",
    location_name: initialData?.location_name || "",
    location_type: initialData?.location_type || STOCK_LOCATION_TYPES.WAREHOUSE,
    description: initialData?.description || "",
    is_default: Boolean(initialData?.is_default),
    is_active: initialData?.is_active !== undefined ? Boolean(initialData.is_active) : true,
  }));
  const [error, setError] = useState("");

  const activeCompanyId = form.company_id || userCompanyId || defaultCompanyId || "";
  const { data: branchesResp } = useBranchesByCompany(activeCompanyId, {
    enabled: Boolean(activeCompanyId),
  });
  const branches = useMemo(() => extractList(branchesResp, ["branches"]), [branchesResp]);
  const branchOptions = useMemo(
    () => [
      { value: "", label: "Default Main Branch" },
      ...branches.map((b) => ({
        value: String(b.id),
        label: b.branch_name || b.branch_code,
        sub: b.branch_code || "",
      })),
    ],
    [branches]
  );

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!form.location_name.trim()) {
      setError("Location name is required.");
      return;
    }

    const payload = isEdit
      ? {
          location_name: form.location_name.trim(),
          location_type: form.location_type,
          description: form.description?.trim() || null,
          is_default: Boolean(form.is_default),
          is_active: Boolean(form.is_active),
        }
      : {
          ...(canSelectCompany && form.company_id ? { company_id: Number(form.company_id) } : {}),
          ...(form.branch_id ? { branch_id: Number(form.branch_id) } : {}),
          location_name: form.location_name.trim(),
          location_type: form.location_type,
          description: form.description?.trim() || null,
          is_default: Boolean(form.is_default),
          is_active: Boolean(form.is_active),
        };

    await onSubmit?.(payload, handleClose);
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col flex-1 min-h-0">
      <div className="px-6 py-4 bg-gradient-to-r from-indigo-500/10 via-sky-500/5 to-transparent border-b border-base-200 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-2xl bg-gradient-to-br from-indigo-600 to-sky-600 text-white shadow-md">
            <Warehouse className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-base font-black text-base-content">
                {isEdit ? "Edit Stock Location" : "Create Stock Location"}
              </h3>
              {!isEdit && (
                <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-lg bg-indigo-50 text-indigo-700 dark:bg-indigo-950/50 dark:text-indigo-300 border border-indigo-200/60">
                  <Lock className="w-3 h-3" /> Auto Code
                </span>
              )}
            </div>
            <p className="text-xs text-base-content/60">
              Showroom floor, bulk warehouse, or damaged quarantine bin
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleClose}
          className="btn btn-ghost btn-sm btn-circle text-base-content/60"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="p-6 overflow-y-auto space-y-4 flex-1">
        {error && (
          <div className="p-3 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-rose-600 text-xs font-semibold flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {canSelectCompany && !isEdit && (
            <CompanySelect
              value={form.company_id}
              onChange={(val) => setForm((p) => ({ ...p, company_id: val, branch_id: "" }))}
              label="Company"
            />
          )}

          {!isEdit && (
            <FormSelect
              label="Branch"
              value={form.branch_id}
              onChange={(val) => setForm((p) => ({ ...p, branch_id: val }))}
              options={branchOptions}
              size="sm"
            />
          )}

          <StockTextInput
            label="Location Name"
            required
            size="sm"
            value={form.location_name}
            onChange={(val) => setForm((p) => ({ ...p, location_name: val }))}
            placeholder="e.g. Second Floor Saree Vault"
          />

          <FormSelect
            label="Location Type"
            value={form.location_type}
            onChange={(val) => setForm((p) => ({ ...p, location_type: val }))}
            options={Object.entries(STOCK_LOCATION_TYPE_LABELS).map(([value, label]) => ({
              value,
              label,
            }))}
            required
            size="sm"
          />

          <div className="sm:col-span-2">
            <label className="text-[11px] font-bold uppercase tracking-wider text-base-content/60 mb-1.5 block">
              Location Code
            </label>
            <div className="w-full h-8 px-3 rounded-xl border border-base-300 bg-base-200/55 text-xs font-mono font-bold flex items-center justify-between gap-2 select-none">
              {isEdit && form.location_code ? (
                <span className="text-primary">{form.location_code}</span>
              ) : (
                <span className="text-base-content/55 font-sans font-semibold">
                  Auto-generated by backend
                </span>
              )}
              <Lock className="w-3.5 h-3.5 text-base-content/40 shrink-0" />
            </div>
          </div>

          <div className="sm:col-span-2">
            <label className="text-[11px] font-bold uppercase tracking-wider text-base-content/60 mb-1.5 block">
              Description
            </label>
            <textarea
              rows={2}
              value={form.description}
              onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
              placeholder="Rack / aisle / storage floor instructions..."
              className="textarea textarea-bordered w-full rounded-xl text-sm"
            />
          </div>

          <label className="flex items-center gap-2.5 p-3 rounded-xl border border-base-300 bg-base-200/35 cursor-pointer">
            <input
              type="checkbox"
              checked={form.is_default}
              onChange={(e) => setForm((p) => ({ ...p, is_default: e.target.checked }))}
              className="toggle toggle-primary toggle-sm"
            />
            <span className="text-xs font-bold">Default Branch Location</span>
          </label>

          <label className="flex items-center gap-2.5 p-3 rounded-xl border border-base-300 bg-base-200/35 cursor-pointer">
            <input
              type="checkbox"
              checked={form.is_active}
              onChange={(e) => setForm((p) => ({ ...p, is_active: e.target.checked }))}
              className="toggle toggle-success toggle-sm"
            />
            <span className="text-xs font-bold">Active for Transactions</span>
          </label>
        </div>
      </div>

      <div className="px-6 py-4 bg-base-200/40 border-t border-base-200 flex items-center justify-end gap-2">
        <Button variant="ghost" size="sm" onClick={handleClose} disabled={saving}>
          Cancel
        </Button>
        <Button type="submit" variant="clip-six" size="sm" icon={Save} loading={saving}>
          {isEdit ? "Update Location" : "Create Location"}
        </Button>
      </div>
    </form>
  );
}
