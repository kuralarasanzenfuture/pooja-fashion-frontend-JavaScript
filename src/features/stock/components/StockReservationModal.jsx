import { useState, useMemo } from "react";
import { useSelector } from "react-redux";
import { X, ShieldCheck, Lock, Save, AlertCircle } from "lucide-react";
import { Button } from "../../../common/components/ui/buttons/index.js";
import { DatePicker } from "../../../common/components/ui/date/index.js";
import { useModalAnimation } from "../../../common/hooks/useModalAnimation.js";
import { CompanySelect } from "../../company/components/index.js";
import FormSelect from "../../product-masters/products/components/FormSelect.jsx";
import { useProductVariants } from "../../product-masters/product-variants/hooks/useProductVariants.js";
import { useAllStockLocations } from "../hooks/useStockLocations.js";
import { useBranchesByCompany } from "../../purchases/hooks/usePurchaseLookups.js";
import { StockNumberInput, StockTextInput } from "./StockFormInput.jsx";
import { extractList, formatVariantOption } from "../utils/stockHelper.js";

export default function StockReservationModal(props) {
  const { isOpen = false, onClose } = props;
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
        className={`w-full max-w-2xl bg-base-100 rounded-3xl shadow-2xl border border-base-300 overflow-hidden flex flex-col max-h-[90vh] ${cardClasses}`}
      >
        <ReservationFormBody
          key={`res-${props.defaultCompanyId || ""}`}
          {...props}
          handleClose={handleClose}
        />
      </div>
    </div>
  );
}

function ReservationFormBody({ defaultCompanyId = "", saving = false, handleClose, onSubmit }) {
  const user = useSelector((state) => state.auth?.user);
  const roleCode = String(user?.roleCode || user?.role || "").toUpperCase();
  const userCompanyId = user?.companyId || user?.company_id || "";
  const canSelectCompany = (roleCode === "SUPERADMIN" || roleCode === "ADMIN") && !userCompanyId;

  const [form, setForm] = useState(() => ({
    company_id: String(defaultCompanyId || userCompanyId || ""),
    branch_id: "",
    stock_location_id: "",
    product_id: "",
    variant_id: "",
    reserved_quantity: "1",
    reference_type: "customer_order",
    reference_id: "",
    expires_at: "",
    remarks: "",
  }));
  const [error, setError] = useState("");

  const activeCompanyId = form.company_id || userCompanyId || defaultCompanyId || "";

  const { data: branchesResp } = useBranchesByCompany(activeCompanyId, {
    enabled: Boolean(activeCompanyId),
  });
  const branchOptions = useMemo(
    () => [
      { value: "", label: "Default Main Branch" },
      ...extractList(branchesResp, ["branches"]).map((b) => ({
        value: String(b.id),
        label: b.branch_name || b.branch_code,
      })),
    ],
    [branchesResp]
  );

  const { data: locResp } = useAllStockLocations({
    is_active: true,
    ...(activeCompanyId ? { company_id: Number(activeCompanyId) } : {}),
  });
  const locationOptions = useMemo(
    () =>
      extractList(locResp, ["stock_locations"]).map((l) => ({
        value: String(l.id),
        label: l.location_name,
        sub: `${l.location_code || ""} • ${l.location_type || ""}`,
      })),
    [locResp]
  );

  const { data: varResp } = useProductVariants({
    limit: 100,
    is_active: true,
    ...(activeCompanyId ? { company_id: Number(activeCompanyId) } : {}),
  });
  const variants = useMemo(
    () => extractList(varResp, ["product_variants", "variants"]),
    [varResp]
  );
  const variantOptions = useMemo(() => variants.map(formatVariantOption), [variants]);

  const handleVariantChange = (variantIdStr) => {
    const picked = variants.find((v) => String(v.id) === String(variantIdStr));
    setForm((p) => ({
      ...p,
      variant_id: variantIdStr,
      product_id: picked ? String(picked.product_id) : "",
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!form.stock_location_id) {
      setError("Please select a stock location.");
      return;
    }
    if (!form.variant_id || !form.product_id) {
      setError("Please select a product variant.");
      return;
    }
    if (!(Number(form.reserved_quantity) > 0)) {
      setError("Reserved quantity must be positive.");
      return;
    }

    const payload = {
      ...(canSelectCompany && form.company_id ? { company_id: Number(form.company_id) } : {}),
      ...(form.branch_id ? { branch_id: Number(form.branch_id) } : {}),
      stock_location_id: Number(form.stock_location_id),
      product_id: Number(form.product_id),
      variant_id: Number(form.variant_id),
      reserved_quantity: Number(form.reserved_quantity),
      reference_type: form.reference_type?.trim() || null,
      ...(form.reference_id ? { reference_id: Number(form.reference_id) } : {}),
      expires_at: form.expires_at ? new Date(form.expires_at).toISOString() : null,
      remarks: form.remarks?.trim() || null,
    };

    await onSubmit?.(payload, handleClose);
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col flex-1 min-h-0">
      <div className="px-6 py-4 bg-gradient-to-r from-violet-500/10 via-indigo-500/5 to-transparent border-b border-base-200 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-2xl bg-gradient-to-br from-violet-600 to-indigo-600 text-white shadow-md">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-base font-black text-base-content">Reserve Available Stock</h3>
              <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-lg bg-violet-50 text-violet-700 dark:bg-violet-950/50 dark:text-violet-300 border border-violet-200/60">
                <Lock className="w-3 h-3" /> Auto Lock #
              </span>
            </div>
            <p className="text-xs text-base-content/60">
              Hold inventory against bridal / hold orders with atomic available balance validation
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
          {canSelectCompany && (
            <CompanySelect
              value={form.company_id}
              onChange={(val) =>
                setForm((p) => ({ ...p, company_id: val, branch_id: "", stock_location_id: "" }))
              }
              label="Company"
            />
          )}

          <FormSelect
            label="Branch"
            value={form.branch_id}
            onChange={(val) => setForm((p) => ({ ...p, branch_id: val }))}
            options={branchOptions}
            size="sm"
          />

          <FormSelect
            label="Stock Location"
            value={form.stock_location_id}
            onChange={(val) => setForm((p) => ({ ...p, stock_location_id: val }))}
            options={locationOptions}
            placeholder="Select Warehouse / Shop..."
            searchable
            required
            size="sm"
          />

          <StockNumberInput
            label="Reserved Qty"
            required
            stepper
            min={0.001}
            tone="amber"
            size="sm"
            value={form.reserved_quantity}
            onChange={(val) => setForm((p) => ({ ...p, reserved_quantity: val }))}
          />

          <div className="sm:col-span-2">
            <FormSelect
              label="Product / SKU Variant"
              value={form.variant_id}
              onChange={handleVariantChange}
              options={variantOptions}
              placeholder="Search SKU or product..."
              searchable
              required
              size="sm"
            />
          </div>

          <StockTextInput
            label="Reference Type"
            size="sm"
            value={form.reference_type}
            onChange={(val) => setForm((p) => ({ ...p, reference_type: val }))}
            placeholder="customer_order / hold"
          />

          <DatePicker
            label="Expires At (Optional)"
            value={form.expires_at}
            onChange={(val) => setForm((p) => ({ ...p, expires_at: val }))}
            placeholder="Hold expiry datetime..."
            enableTime
            size="sm"
          />

          <StockTextInput
            label="Customer / Booking Remarks"
            size="sm"
            className="sm:col-span-2"
            value={form.remarks}
            onChange={(val) => setForm((p) => ({ ...p, remarks: val }))}
            placeholder="Bridal saree altering hold / token advance..."
          />
        </div>
      </div>

      <div className="px-6 py-4 bg-base-200/40 border-t border-base-200 flex items-center justify-end gap-2">
        <Button variant="ghost" size="sm" onClick={handleClose} disabled={saving}>
          Cancel
        </Button>
        <Button type="submit" variant="clip-six" size="sm" icon={Save} loading={saving}>
          Create Stock Lock
        </Button>
      </div>
    </form>
  );
}
