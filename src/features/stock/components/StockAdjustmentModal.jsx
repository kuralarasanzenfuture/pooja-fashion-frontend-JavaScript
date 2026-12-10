import { useState, useMemo } from "react";
import { useSelector } from "react-redux";
import { X, SlidersHorizontal, Plus, Trash2, Lock, Save, AlertCircle } from "lucide-react";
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
  STOCK_ADJUSTMENT_REASONS,
  STOCK_ADJUSTMENT_REASON_LABELS,
  extractList,
  formatVariantOption,
  todayIsoDate,
} from "../utils/stockHelper.js";

const createEmptyLine = (defaultType = "decrease") => ({
  key: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
  product_id: "",
  variant_id: "",
  adjustment_type: defaultType,
  quantity: "1",
  unit_cost: "0",
  remarks: "",
});

export default function StockAdjustmentModal(props) {
  const { isOpen = false, initialData = null, defaultReason = STOCK_ADJUSTMENT_REASONS.CORRECTION, onClose } = props;
  const { isRendered, handleClose, backdropClasses, cardClasses } = useModalAnimation(
    isOpen,
    onClose
  );

  if (!isRendered) return null;

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 ${backdropClasses}`}
      role="dialog"
      aria-modal="true"
    >
      <div
        className={`w-full max-w-4xl bg-base-100 rounded-3xl shadow-2xl border border-base-300 overflow-hidden flex flex-col max-h-[92vh] ${cardClasses}`}
      >
        <StockAdjustmentFormBody
          key={initialData?.id ? `edit-adj-${initialData.id}` : `new-adj-${defaultReason}-${props.defaultCompanyId || ""}`}
          {...props}
          handleClose={handleClose}
        />
      </div>
    </div>
  );
}

function StockAdjustmentFormBody({
  initialData = null,
  defaultCompanyId = "",
  defaultReason = STOCK_ADJUSTMENT_REASONS.CORRECTION,
  saving = false,
  handleClose,
  onSubmit,
}) {
  const user = useSelector((state) => state.auth?.user);
  const roleCode = String(user?.roleCode || user?.role || "").toUpperCase();
  const userCompanyId = user?.companyId || user?.company_id || "";
  const canSelectCompany = (roleCode === "SUPERADMIN" || roleCode === "ADMIN") && !userCompanyId;

  const isEdit = Boolean(initialData?.id);
  const defaultAdjDir =
    defaultReason === STOCK_ADJUSTMENT_REASONS.EXCESS ? "increase" : "decrease";

  const [form, setForm] = useState(() => ({
    company_id: String(initialData?.company_id || defaultCompanyId || userCompanyId || ""),
    branch_id: initialData?.branch_id ? String(initialData.branch_id) : "",
    stock_location_id: initialData?.stock_location_id ? String(initialData.stock_location_id) : "",
    adjustment_date: initialData?.adjustment_date || todayIsoDate(),
    adjustment_reason: initialData?.adjustment_reason || defaultReason,
    remarks: initialData?.remarks || "",
    post_immediately: true,
  }));

  const [lines, setLines] = useState(() => {
    if (isEdit && Array.isArray(initialData?.items) && initialData.items.length > 0) {
      return initialData.items.map((it, idx) => ({
        key: `adj-edit-${it.id || idx}`,
        product_id: String(it.product_id),
        variant_id: String(it.variant_id),
        adjustment_type: it.adjustment_type || "decrease",
        quantity: String(it.quantity ?? 1),
        unit_cost: String(it.unit_cost ?? 0),
        remarks: it.remarks || "",
      }));
    }
    return [createEmptyLine(defaultAdjDir)];
  });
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

  const handleVariantSelect = (index, variantIdStr) => {
    const picked = variants.find((v) => String(v.id) === String(variantIdStr));
    setLines((prev) =>
      prev.map((row, idx) =>
        idx !== index
          ? row
          : {
              ...row,
              variant_id: variantIdStr,
              product_id: picked ? String(picked.product_id) : "",
              unit_cost: picked
                ? String(picked.active_cost_price ?? picked.active_purchase_price ?? 0)
                : row.unit_cost,
            }
      )
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!form.stock_location_id) {
      setError("Please select a stock location.");
      return;
    }

    const validItems = lines.filter((l) => l.product_id && l.variant_id && Number(l.quantity) > 0);
    if (validItems.length === 0) {
      setError("Add at least one SKU adjustment line.");
      return;
    }

    const mappedItems = validItems.map((l) => ({
      product_id: Number(l.product_id),
      variant_id: Number(l.variant_id),
      adjustment_type: l.adjustment_type,
      quantity: Number(l.quantity),
      unit_cost: Number(l.unit_cost || 0),
      remarks: l.remarks?.trim() || null,
    }));

    const payload = isEdit
      ? {
          stock_location_id: Number(form.stock_location_id),
          adjustment_date: form.adjustment_date || undefined,
          adjustment_reason: form.adjustment_reason,
          remarks: form.remarks?.trim() || null,
          items: mappedItems,
        }
      : {
          ...(canSelectCompany && form.company_id ? { company_id: Number(form.company_id) } : {}),
          ...(form.branch_id ? { branch_id: Number(form.branch_id) } : {}),
          stock_location_id: Number(form.stock_location_id),
          adjustment_date: form.adjustment_date || undefined,
          adjustment_reason: form.adjustment_reason,
          remarks: form.remarks?.trim() || null,
          post_immediately: Boolean(form.post_immediately),
          items: mappedItems,
        };

    await onSubmit?.(payload, handleClose);
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col flex-1 min-h-0">
      <div className="px-6 py-4 bg-gradient-to-r from-amber-500/10 via-rose-500/5 to-transparent border-b border-base-200 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-2xl bg-gradient-to-br from-amber-500 to-rose-500 text-white shadow-md">
            <SlidersHorizontal className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-base font-black text-base-content">
                {isEdit ? "Edit Draft Adjustment" : "Record Stock Adjustment"}
              </h3>
              {!isEdit && (
                <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-lg bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300 border border-amber-200/60">
                  <Lock className="w-3 h-3" /> Auto Adjustment #
                </span>
              )}
            </div>
            <p className="text-xs text-base-content/60">
              Write off damaged / missing cloth, record excess stock, or correct discrepancies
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

      <div className="p-6 overflow-y-auto space-y-5 flex-1">
        {error && (
          <div className="p-3 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-rose-600 text-xs font-semibold flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {canSelectCompany && !isEdit && (
            <CompanySelect
              value={form.company_id}
              onChange={(val) =>
                setForm((p) => ({ ...p, company_id: val, branch_id: "", stock_location_id: "" }))
              }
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
            label="Adjustment Reason"
            value={form.adjustment_reason}
            onChange={(val) => setForm((p) => ({ ...p, adjustment_reason: val }))}
            options={Object.entries(STOCK_ADJUSTMENT_REASON_LABELS).map(([value, label]) => ({
              value,
              label,
            }))}
            required
            size="sm"
          />

          <DatePicker
            label="Adjustment Date"
            value={form.adjustment_date}
            onChange={(val) => setForm((p) => ({ ...p, adjustment_date: val }))}
            size="sm"
          />

          {!isEdit && (
            <label className="flex items-center gap-3 px-3.5 py-2 rounded-xl border border-emerald-500/25 bg-emerald-500/5 cursor-pointer self-end">
              <input
                type="checkbox"
                checked={form.post_immediately}
                onChange={(e) =>
                  setForm((p) => ({ ...p, post_immediately: e.target.checked }))
                }
                className="toggle toggle-success toggle-sm"
              />
              <span className="text-xs font-bold">Post to Stock Immediately</span>
            </label>
          )}

          <div className="md:col-span-3">
            <input
              type="text"
              value={form.remarks}
              onChange={(e) => setForm((p) => ({ ...p, remarks: e.target.value }))}
              placeholder="Audit reason, manager approval remarks..."
              className="input input-bordered input-sm w-full rounded-xl"
            />
          </div>
        </div>

        <div className="rounded-2xl border border-base-300 bg-base-200/25">
          <div className="px-4 py-3 bg-base-200/60 border-b border-base-200 rounded-t-2xl flex items-center justify-between">
            <h4 className="text-sm font-extrabold text-base-content">
              Adjustment Items ({lines.length})
            </h4>
            <Button
              type="button"
              variant="outline"
              size="xs"
              icon={Plus}
              onClick={() => setLines((p) => [...p, createEmptyLine(defaultAdjDir)])}
            >
              Add Line
            </Button>
          </div>

          <div className="p-3 sm:p-4 space-y-3">
            {lines.map((line, index) => (
              <div
                key={line.key}
                className="rounded-2xl border border-base-300 bg-base-100 p-3.5 space-y-3 shadow-2xs"
              >
                <div className="flex items-center gap-2">
                  <span className="shrink-0 w-7 h-7 rounded-xl bg-amber-500/10 text-amber-600 font-mono text-xs font-black flex items-center justify-center">
                    #{index + 1}
                  </span>
                  <div className="flex-1 min-w-0">
                    <FormSelect
                      value={line.variant_id}
                      onChange={(val) => handleVariantSelect(index, val)}
                      options={variantOptions}
                      placeholder="Search product / SKU..."
                      searchable
                      size="sm"
                    />
                  </div>
                  <button
                    type="button"
                    disabled={lines.length <= 1}
                    onClick={() => setLines((p) => p.filter((_, i) => i !== index))}
                    className="btn btn-ghost btn-xs btn-circle text-rose-500 disabled:opacity-30"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-2 border-t border-base-200/70">
                  <FormSelect
                    label="Direction"
                    value={line.adjustment_type}
                    onChange={(val) =>
                      setLines((p) =>
                        p.map((r, i) => (i === index ? { ...r, adjustment_type: val } : r))
                      )
                    }
                    options={[
                      { value: "increase", label: "Increase (+)" },
                      { value: "decrease", label: "Decrease (-)" },
                    ]}
                    size="sm"
                  />
                  <StockNumberInput
                    label="Qty"
                    required
                    stepper
                    min={0.001}
                    tone={line.adjustment_type === "increase" ? "emerald" : "rose"}
                    size="sm"
                    value={line.quantity}
                    onChange={(val) =>
                      setLines((p) =>
                        p.map((r, i) => (i === index ? { ...r, quantity: val } : r))
                      )
                    }
                  />
                  <StockNumberInput
                    label="Unit Cost (₹)"
                    min={0}
                    step="0.01"
                    prefix="₹"
                    size="sm"
                    value={line.unit_cost}
                    onChange={(val) =>
                      setLines((p) =>
                        p.map((r, i) => (i === index ? { ...r, unit_cost: val } : r))
                      )
                    }
                  />
                  <StockTextInput
                    label="Line Note"
                    size="sm"
                    value={line.remarks}
                    onChange={(val) =>
                      setLines((p) =>
                        p.map((r, i) => (i === index ? { ...r, remarks: val } : r))
                      )
                    }
                    placeholder="Defect / reason..."
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="px-6 py-4 bg-base-200/40 border-t border-base-200 flex items-center justify-end gap-2">
        <Button variant="ghost" size="sm" onClick={handleClose} disabled={saving}>
          Cancel
        </Button>
        <Button type="submit" variant="clip-six" size="sm" icon={Save} loading={saving}>
          {isEdit
            ? "Update Adjustment"
            : form.post_immediately
            ? "Save & Post to Stock"
            : "Save Draft"}
        </Button>
      </div>
    </form>
  );
}
