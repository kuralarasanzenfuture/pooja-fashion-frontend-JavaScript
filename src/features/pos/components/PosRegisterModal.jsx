import { useState, useMemo } from "react";
import { useSelector } from "react-redux";
import { X, Monitor, Lock, Save, AlertCircle } from "lucide-react";
import { Button } from "../../../common/components/ui/buttons/index.js";
import { useModalAnimation } from "../../../common/hooks/useModalAnimation.js";
import { CompanySelect } from "../../company/components/index.js";
import FormSelect from "../../product-masters/products/components/FormSelect.jsx";
import { useBranchesByCompany } from "../../purchases/hooks/usePurchaseLookups.js";
import { useAllStockLocations } from "../../stock/hooks/useStockLocations.js";
import { StockTextInput } from "../../stock/components/StockFormInput.jsx";
import { extractList } from "../utils/posHelper.js";

export default function PosRegisterModal(props) {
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
        <PosRegisterFormBody
          key={initialData?.id ? `edit-reg-${initialData.id}` : `new-reg-${props.defaultCompanyId || ""}`}
          {...props}
          handleClose={handleClose}
        />
      </div>
    </div>
  );
}

function PosRegisterFormBody({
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
    branch_id: initialData?.branch_id ? String(initialData.branch_id) : "",
    stock_location_id: initialData?.stock_location_id ? String(initialData.stock_location_id) : "",
    register_name: initialData?.register_name || "",
    register_code: initialData?.register_code || "",
    is_default: Boolean(initialData?.is_default),
    is_active: initialData?.is_active !== undefined ? Boolean(initialData.is_active) : true,
  }));
  const [error, setError] = useState("");

  const activeCompanyId = form.company_id || userCompanyId || defaultCompanyId || "";

  const { data: branchResp } = useBranchesByCompany(activeCompanyId, {
    enabled: Boolean(activeCompanyId),
  });
  const branches = useMemo(() => extractList(branchResp, ["branches"]), [branchResp]);
  const branchOptions = useMemo(
    () => [
      { value: "", label: "Default Branch" },
      ...branches.map((b) => ({
        value: String(b.id),
        label: b.branch_name || b.branch_code || `Branch #${b.id}`,
      })),
    ],
    [branches]
  );

  const { data: locResp } = useAllStockLocations({
    is_active: true,
    ...(activeCompanyId ? { company_id: Number(activeCompanyId) } : {}),
  });
  const locations = useMemo(() => extractList(locResp, ["stock_locations"]), [locResp]);
  const locationOptions = useMemo(
    () =>
      locations.map((l) => ({
        value: String(l.id),
        label: `${l.location_name}${l.location_code ? ` (${l.location_code})` : ""}`,
        sub: l.location_type || undefined,
      })),
    [locations]
  );

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!form.register_name.trim()) {
      setError("Billing counter / register name is required.");
      return;
    }

    const payload = isEdit
      ? {
          ...(form.stock_location_id ? { stock_location_id: Number(form.stock_location_id) } : {}),
          register_name: form.register_name.trim(),
          is_default: Boolean(form.is_default),
          is_active: Boolean(form.is_active),
        }
      : {
          ...(canSelectCompany && form.company_id ? { company_id: Number(form.company_id) } : {}),
          ...(form.branch_id ? { branch_id: Number(form.branch_id) } : {}),
          ...(form.stock_location_id ? { stock_location_id: Number(form.stock_location_id) } : {}),
          register_name: form.register_name.trim(),
          is_default: Boolean(form.is_default),
          is_active: Boolean(form.is_active),
        };

    await onSubmit?.(payload, handleClose);
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col flex-1 min-h-0">
      <div className="px-6 py-4 bg-gradient-to-r from-indigo-500/10 via-violet-500/5 to-transparent border-b border-base-200 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-2xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white shadow-md">
            <Monitor className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-black text-base-content">
              {isEdit ? "Edit POS Register Counter" : "New POS Billing Register"}
            </h3>
            <p className="text-xs text-base-content/60">
              Bind a showroom terminal to its stock bin for real-time sale deduction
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

      <div className="p-6 overflow-y-auto space-y-4 flex-1">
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
                onChange={(val) =>
                  setForm((p) => ({
                    ...p,
                    company_id: val,
                    branch_id: "",
                    stock_location_id: "",
                  }))
                }
              />
            </div>
          )}

          <div className="sm:col-span-2">
            <StockTextInput
              label="Register / Counter Name"
              required
              size="sm"
              value={form.register_name}
              onChange={(val) => setForm((p) => ({ ...p, register_name: val }))}
              placeholder="e.g. Ground Floor Counter #1"
            />
          </div>

          {!isEdit && (
            <FormSelect
              label="Branch"
              value={form.branch_id}
              onChange={(val) => setForm((p) => ({ ...p, branch_id: val }))}
              options={branchOptions}
              size="sm"
            />
          )}

          <FormSelect
            label="Deduct Stock From Location"
            value={form.stock_location_id}
            onChange={(val) => setForm((p) => ({ ...p, stock_location_id: val }))}
            options={locationOptions}
            placeholder="Auto / Default Showroom..."
            searchable
            size="sm"
          />

          <div className={isEdit ? "" : "sm:col-span-2"}>
            <label className="text-[11px] font-bold uppercase tracking-wider text-base-content/60 mb-1.5 block">
              Register Code
            </label>
            <div className="w-full h-9 px-3 rounded-xl border border-base-300 bg-base-200/55 text-xs font-mono font-bold flex items-center justify-between gap-2 select-none">
              <span className="text-base-content/65">
                {isEdit && form.register_code ? form.register_code : "Auto-generated (REG-...)"}
              </span>
              <Lock className="w-3.5 h-3.5 text-base-content/40 shrink-0" />
            </div>
          </div>

          <label className="flex items-center gap-2.5 p-3 rounded-xl border border-base-300 bg-base-200/35 cursor-pointer">
            <input
              type="checkbox"
              checked={form.is_default}
              onChange={(e) => setForm((p) => ({ ...p, is_default: e.target.checked }))}
              className="toggle toggle-primary toggle-sm"
            />
            <span className="text-xs font-bold">Default Branch Counter</span>
          </label>

          <label className="flex items-center gap-2.5 p-3 rounded-xl border border-base-300 bg-base-200/35 cursor-pointer">
            <input
              type="checkbox"
              checked={form.is_active}
              onChange={(e) => setForm((p) => ({ ...p, is_active: e.target.checked }))}
              className="toggle toggle-success toggle-sm"
            />
            <span className="text-xs font-bold">Active for Billing</span>
          </label>
        </div>
      </div>

      <div className="px-6 py-4 bg-base-200/40 border-t border-base-200 flex items-center justify-end gap-2">
        <Button type="button" variant="ghost" size="sm" onClick={handleClose} disabled={saving}>
          Cancel
        </Button>
        <Button type="submit" variant="clip-six" size="sm" icon={Save} loading={saving}>
          {isEdit ? "Update Counter" : "Create Counter"}
        </Button>
      </div>
    </form>
  );
}
