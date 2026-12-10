import { useState, useMemo } from "react";
import { useSelector } from "react-redux";
import {
  X,
  ArrowDownToLine,
  ArrowUpFromLine,
  Lock,
  Save,
  AlertCircle,
  FileText,
} from "lucide-react";
import { Button } from "../../../common/components/ui/buttons/index.js";
import { DatePicker } from "../../../common/components/ui/date/index.js";
import { useModalAnimation } from "../../../common/hooks/useModalAnimation.js";
import { CompanySelect } from "../../company/components/index.js";
import FormSelect from "../../product-masters/products/components/FormSelect.jsx";
import { useProductVariants } from "../../product-masters/product-variants/hooks/useProductVariants.js";
import { useAllStockLocations } from "../hooks/useStockLocations.js";
import { useBranchesByCompany } from "../../purchases/hooks/usePurchaseLookups.js";
import { StockNumberInput, StockTextInput } from "./StockFormInput.jsx";
import {
  STOCK_MOVEMENT_TYPES,
  STOCK_MOVEMENT_LABELS,
  extractList,
  formatCurrency,
  formatVariantOption,
} from "../utils/stockHelper.js";

export default function StockMovementModal(props) {
  const { isOpen = false, direction, defaultDirection = "in", prefill = null, onClose } = props;
  const effectiveDirection = direction || defaultDirection || "in";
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
        className={`w-full max-w-2xl bg-base-100 rounded-3xl shadow-2xl border border-base-300 overflow-hidden flex flex-col max-h-[92vh] ${cardClasses}`}
      >
        <StockMovementFormBody
          key={`mov-${effectiveDirection}-${props.defaultCompanyId || ""}-${prefill?.variant_id || ""}-${prefill?.stock_location_id || ""}`}
          {...props}
          defaultDirection={effectiveDirection}
          handleClose={handleClose}
        />
      </div>
    </div>
  );
}

function StockMovementFormBody({
  defaultCompanyId = "",
  defaultDirection = "in", // in | out
  prefill = null,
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

  const [direction, setDirection] = useState(defaultDirection);
  const [form, setForm] = useState(() => ({
    company_id: String(prefill?.company_id || defaultCompanyId || userCompanyId || ""),
    branch_id: prefill?.branch_id ? String(prefill.branch_id) : "",
    stock_location_id: prefill?.stock_location_id ? String(prefill.stock_location_id) : "",
    product_id: prefill?.product_id ? String(prefill.product_id) : "",
    variant_id: prefill?.variant_id ? String(prefill.variant_id) : "",
    movement_date: new Date().toISOString().slice(0, 16),
    movement_type:
      prefill?.movement_type ||
      (defaultDirection === "out"
        ? STOCK_MOVEMENT_TYPES.ADJUSTMENT_OUT
        : STOCK_MOVEMENT_TYPES.OPENING_STOCK),
    quantity: prefill?.quantity ? String(prefill.quantity) : "1",
    unit_cost:
      prefill?.unit_cost !== undefined && prefill?.unit_cost !== null
        ? String(prefill.unit_cost)
        : "0",
    remarks: prefill?.remarks || "",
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
      })),
    ],
    [branches]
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
  const selectedVariant = useMemo(
    () => variants.find((v) => String(v.id) === String(form.variant_id)) || null,
    [variants, form.variant_id]
  );
  const unitTag = selectedVariant?.unit_code || selectedVariant?.unit_name || "QTY";
  const estLineValue = Number(form.quantity || 0) * Number(form.unit_cost || 0);

  const inMovementTypes = [
    STOCK_MOVEMENT_TYPES.OPENING_STOCK,
    STOCK_MOVEMENT_TYPES.ADJUSTMENT_IN,
    STOCK_MOVEMENT_TYPES.PURCHASE_RECEIPT,
    STOCK_MOVEMENT_TYPES.SALE_RETURN,
  ];
  const outMovementTypes = [
    STOCK_MOVEMENT_TYPES.ADJUSTMENT_OUT,
    STOCK_MOVEMENT_TYPES.PURCHASE_RETURN,
    STOCK_MOVEMENT_TYPES.SALE,
  ];
  const activeTypeOptions = (direction === "in" ? inMovementTypes : outMovementTypes).map((t) => ({
    value: t,
    label: STOCK_MOVEMENT_LABELS[t] || t,
  }));

  const handleVariantChange = (variantIdStr) => {
    const picked = variants.find((v) => String(v.id) === String(variantIdStr));
    setForm((p) => ({
      ...p,
      variant_id: variantIdStr,
      product_id: picked ? String(picked.product_id) : "",
      unit_cost: picked
        ? String(picked.active_cost_price ?? picked.active_purchase_price ?? p.unit_cost)
        : p.unit_cost,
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
      setError("Please select a product SKU variant.");
      return;
    }
    const qty = Number(form.quantity || 0);
    if (!(qty > 0)) {
      setError("Quantity must be greater than 0.");
      return;
    }

    const payload = {
      ...(canSelectCompany && form.company_id ? { company_id: Number(form.company_id) } : {}),
      ...(form.branch_id ? { branch_id: Number(form.branch_id) } : {}),
      stock_location_id: Number(form.stock_location_id),
      product_id: Number(form.product_id),
      variant_id: Number(form.variant_id),
      movement_date: form.movement_date ? new Date(form.movement_date).toISOString() : undefined,
      movement_type: form.movement_type,
      quantity_in: direction === "in" ? qty : 0,
      quantity_out: direction === "out" ? qty : 0,
      unit_cost: Number(form.unit_cost || 0),
      remarks: form.remarks?.trim() || null,
    };

    await onSubmit?.(payload, handleClose);
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col flex-1 min-h-0">
      <div className="px-6 py-4 bg-gradient-to-r from-emerald-500/10 via-sky-500/5 to-transparent border-b border-base-200 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-2xl bg-gradient-to-br from-emerald-600 to-teal-600 text-white shadow-md">
            {direction === "in" ? (
              <ArrowDownToLine className="w-5 h-5" />
            ) : (
              <ArrowUpFromLine className="w-5 h-5" />
            )}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-base font-black text-base-content">
                {direction === "in" ? "Post Manual Stock In / Opening" : "Post Manual Stock Out"}
              </h3>
              <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-lg bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300 border border-emerald-200/60">
                <Lock className="w-3 h-3" /> Auto Movement #
              </span>
            </div>
            <p className="text-xs text-base-content/60">
              Writes an immutable stock ledger row & updates weighted-average balance atomically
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

        {/* In vs Out Toggle */}
        <div className="grid grid-cols-2 gap-2 p-1 rounded-2xl bg-base-200/70 border border-base-300">
          <button
            type="button"
            onClick={() => {
              setDirection("in");
              setForm((p) => ({ ...p, movement_type: STOCK_MOVEMENT_TYPES.OPENING_STOCK }));
            }}
            className={`py-2 px-3 rounded-xl text-xs font-extrabold flex items-center justify-center gap-2 transition-all cursor-pointer ${
              direction === "in"
                ? "bg-emerald-600 text-white shadow-sm"
                : "text-base-content/65 hover:text-base-content"
            }`}
          >
            <ArrowDownToLine className="w-3.5 h-3.5" /> Stock In (+)
          </button>
          <button
            type="button"
            onClick={() => {
              setDirection("out");
              setForm((p) => ({ ...p, movement_type: STOCK_MOVEMENT_TYPES.ADJUSTMENT_OUT }));
            }}
            className={`py-2 px-3 rounded-xl text-xs font-extrabold flex items-center justify-center gap-2 transition-all cursor-pointer ${
              direction === "out"
                ? "bg-rose-600 text-white shadow-sm"
                : "text-base-content/65 hover:text-base-content"
            }`}
          >
            <ArrowUpFromLine className="w-3.5 h-3.5" /> Stock Out (-)
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {canSelectCompany && (
            <CompanySelect
              value={form.company_id}
              onChange={(val) =>
                setForm((p) => ({
                  ...p,
                  company_id: val,
                  branch_id: "",
                  stock_location_id: "",
                  variant_id: "",
                  product_id: "",
                }))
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

          <FormSelect
            label="Movement Type"
            value={form.movement_type}
            onChange={(val) => setForm((p) => ({ ...p, movement_type: val }))}
            options={activeTypeOptions}
            required
            size="sm"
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

          <StockNumberInput
            label={direction === "in" ? "Quantity In (+)" : "Quantity Out (-)"}
            required
            stepper
            min={0.001}
            stepperStep={1}
            tone={direction === "in" ? "emerald" : "rose"}
            suffix={unitTag}
            size="sm"
            value={form.quantity}
            onChange={(val) => setForm((p) => ({ ...p, quantity: val }))}
          />

          <StockNumberInput
            label="Unit Cost (₹)"
            min={0}
            step="0.01"
            prefix="₹"
            suffix="/ unit"
            hint={estLineValue > 0 ? `Est. ${formatCurrency(estLineValue)}` : ""}
            size="sm"
            value={form.unit_cost}
            onChange={(val) => setForm((p) => ({ ...p, unit_cost: val }))}
          />

          <DatePicker
            label="Movement Date & Time"
            value={form.movement_date}
            onChange={(val) => setForm((p) => ({ ...p, movement_date: val }))}
            enableTime
            size="sm"
          />

          <StockTextInput
            label="Remarks"
            icon={FileText}
            size="sm"
            value={form.remarks}
            onChange={(val) => setForm((p) => ({ ...p, remarks: val }))}
            placeholder="Opening balance upload / manual count..."
          />
        </div>
      </div>

      <div className="px-6 py-4 bg-base-200/40 border-t border-base-200 flex items-center justify-end gap-2">
        <Button variant="ghost" size="sm" onClick={handleClose} disabled={saving}>
          Cancel
        </Button>
        <Button type="submit" variant="clip-six" size="sm" icon={Save} loading={saving}>
          {direction === "in" ? "Post Stock In" : "Post Stock Out"}
        </Button>
      </div>
    </form>
  );
}
