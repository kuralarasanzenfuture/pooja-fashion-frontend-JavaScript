import { useState, useMemo } from "react";
import { useSelector } from "react-redux";
import { X, ClipboardCheck, Plus, Trash2, Lock, Save, AlertCircle, Sparkles } from "lucide-react";
import { Button } from "../../../common/components/ui/buttons/index.js";
import { DatePicker } from "../../../common/components/ui/date/index.js";
import { useModalAnimation } from "../../../common/hooks/useModalAnimation.js";
import { CompanySelect } from "../../company/components/index.js";
import FormSelect from "../../product-masters/products/components/FormSelect.jsx";
import { useProductVariants } from "../../product-masters/product-variants/hooks/useProductVariants.js";
import { useAllStockLocations } from "../hooks/useStockLocations.js";
import { useBranchesByCompany } from "../../purchases/hooks/usePurchaseLookups.js";
import { StockNumberInput, StockTextInput } from "./StockFormInput.jsx";
import { extractList, formatVariantOption, todayIsoDate } from "../utils/stockHelper.js";

const createEmptyLine = () => ({
  key: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
  product_id: "",
  variant_id: "",
  counted_quantity: "0",
  unit_cost: "",
  remarks: "",
});

export default function StockCountModal(props) {
  const { isOpen = false, initialData = null, onClose } = props;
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
        <StockCountFormBody
          key={initialData?.id ? `edit-cnt-${initialData.id}` : `new-cnt-${props.defaultCompanyId || ""}`}
          {...props}
          handleClose={handleClose}
        />
      </div>
    </div>
  );
}

function StockCountFormBody({
  initialData = null,
  defaultCompanyId = "",
  saving = false,
  handleClose,
  onSubmit,
}) {
  const user = useSelector((state) => state.auth?.user);
  const roleCode = String(user?.roleCode || user?.role || "").toUpperCase();
  const userCompanyId = user?.companyId || user?.company_id || "";
  const isSuperAdmin =
    (roleCode === "SUPERADMIN" || roleCode === "SUPER_ADMIN" || roleCode === "ADMIN") &&
    !userCompanyId;
  const isEdit = Boolean(initialData?.id);

  const initialItems = useMemo(() => {
    if (Array.isArray(initialData?.items) && initialData.items.length > 0) {
      return initialData.items.map((it, idx) => ({
        key: `item-${it.id || it.variant_id || idx}-${idx}`,
        product_id: String(it.product_id || ""),
        variant_id: String(it.variant_id || ""),
        counted_quantity: String(it.counted_quantity ?? it.system_quantity ?? 0),
        unit_cost: it.unit_cost !== null && it.unit_cost !== undefined ? String(it.unit_cost) : "",
        remarks: it.remarks || "",
      }));
    }
    return [createEmptyLine()];
  }, [initialData]);

  const [companyId, setCompanyId] = useState(
    initialData?.company_id
      ? String(initialData.company_id)
      : defaultCompanyId
      ? String(defaultCompanyId)
      : userCompanyId
      ? String(userCompanyId)
      : ""
  );
  const [branchId, setBranchId] = useState(initialData?.branch_id ? String(initialData.branch_id) : "");
  const [stockLocationId, setStockLocationId] = useState(
    initialData?.stock_location_id ? String(initialData.stock_location_id) : ""
  );
  const [countDate, setCountDate] = useState(
    initialData?.count_date ? String(initialData.count_date).slice(0, 10) : todayIsoDate()
  );
  const [notes, setNotes] = useState(initialData?.notes || "");
  const [populateFromLocation, setPopulateFromLocation] = useState(
    isEdit ? !(Array.isArray(initialData?.items) && initialData.items.length > 0) : true
  );
  const [lines, setLines] = useState(initialItems);
  const [error, setError] = useState("");

  const effectiveCompanyId = companyId || userCompanyId || "";

  const { data: locRes } = useAllStockLocations({
    is_active: true,
    ...(effectiveCompanyId ? { company_id: effectiveCompanyId } : {}),
  });
  const locations = useMemo(() => extractList(locRes), [locRes]);

  const { data: branchRes } = useBranchesByCompany(effectiveCompanyId, {
    enabled: Boolean(effectiveCompanyId),
  });
  const branches = useMemo(() => {
    const raw = extractList(branchRes, ["branches"]);
    return raw;
  }, [branchRes]);

  const { data: varRes } = useProductVariants({
    limit: 500,
    ...(effectiveCompanyId ? { company_id: effectiveCompanyId } : {}),
  });
  const variants = useMemo(() => extractList(varRes, ["variants", "product_variants"]), [varRes]);

  const locationOptions = useMemo(
    () =>
      locations.map((loc) => ({
        value: String(loc.id),
        label: `${loc.location_name}${loc.location_code ? ` (${loc.location_code})` : ""}`,
        sub: loc.branch_name ? `Branch: ${loc.branch_name} • ${loc.location_type}` : loc.location_type,
      })),
    [locations]
  );

  const branchOptions = useMemo(
    () =>
      branches.map((b) => ({
        value: String(b.id),
        label: b.branch_name || b.name || `Branch #${b.id}`,
        sub: b.branch_code ? `Code: ${b.branch_code}` : undefined,
      })),
    [branches]
  );

  const variantOptions = useMemo(() => variants.map(formatVariantOption), [variants]);

  const handleLocationChange = (val) => {
    setStockLocationId(val);
    const chosen = locations.find((l) => String(l.id) === String(val));
    if (chosen?.branch_id) {
      setBranchId(String(chosen.branch_id));
    }
  };

  const handleVariantSelect = (index, variantIdVal) => {
    const matched = variants.find((v) => String(v.id) === String(variantIdVal));
    setLines((prev) =>
      prev.map((row, idx) =>
        idx === index
          ? {
              ...row,
              variant_id: variantIdVal,
              product_id: matched?.product_id ? String(matched.product_id) : row.product_id,
              unit_cost:
                row.unit_cost !== ""
                  ? row.unit_cost
                  : matched?.active_purchase_price ?? matched?.active_cost_price ?? "",
            }
          : row
      )
    );
  };

  const handleLineChange = (index, field, val) => {
    setLines((prev) => prev.map((row, idx) => (idx === index ? { ...row, [field]: val } : row)));
  };

  const addLine = () => setLines((prev) => [...prev, createEmptyLine()]);
  const removeLine = (index) =>
    setLines((prev) => (prev.length > 1 ? prev.filter((_, i) => i !== index) : prev));

  const handleFormSubmit = (e) => {
    e.preventDefault();
    setError("");

    if (!isEdit && !stockLocationId) {
      setError("Please select the stock location for this audit count.");
      return;
    }

    let formattedItems = [];
    if (!populateFromLocation) {
      const seen = new Set();
      for (let i = 0; i < lines.length; i += 1) {
        const line = lines[i];
        if (!line.variant_id) continue;
        if (seen.has(line.variant_id)) {
          setError("Duplicate variants detected in manual audit list. Keep each SKU once.");
          return;
        }
        seen.add(line.variant_id);
        const qty = Number(line.counted_quantity);
        if (Number.isNaN(qty) || qty < 0) {
          setError(`Line #${i + 1}: Counted quantity must be zero or greater.`);
          return;
        }
        formattedItems.push({
          product_id: Number(line.product_id),
          variant_id: Number(line.variant_id),
          counted_quantity: qty,
          ...(line.unit_cost !== "" ? { unit_cost: Number(line.unit_cost) } : {}),
          ...(line.remarks.trim() ? { remarks: line.remarks.trim() } : {}),
        });
      }

      if (formattedItems.length === 0) {
        setError(
          "Add at least one variant to count, or enable 'Snapshot all current location stock automatically'."
        );
        return;
      }
    }

    const payload = isEdit
      ? {
          ...(countDate ? { count_date: countDate } : {}),
          notes: notes.trim() || null,
          ...(!populateFromLocation && formattedItems.length > 0 ? { items: formattedItems } : {}),
        }
      : {
          ...(effectiveCompanyId ? { company_id: Number(effectiveCompanyId) } : {}),
          ...(branchId ? { branch_id: Number(branchId) } : {}),
          stock_location_id: Number(stockLocationId),
          ...(countDate ? { count_date: countDate } : {}),
          ...(notes.trim() ? { notes: notes.trim() } : {}),
          populate_from_location: Boolean(populateFromLocation),
          ...(!populateFromLocation ? { items: formattedItems } : {}),
        };

    onSubmit?.(payload, handleClose);
  };

  return (
    <>
      <div className="px-6 py-4 bg-gradient-to-r from-violet-600/10 via-indigo-500/5 to-transparent border-b border-base-300 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-violet-600/15 text-violet-600 dark:text-violet-300 flex items-center justify-center border border-violet-500/20">
            <ClipboardCheck className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-lg font-extrabold text-base-content">
              {isEdit ? "Edit Draft Stock Count" : "New Physical Stock Count"}
            </h3>
            <p className="text-xs text-base-content/60">
              Create a cycle audit count sheet and reconcile physical shelves vs system ledger
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleClose}
          className="p-2 rounded-xl hover:bg-base-200 text-base-content/60 hover:text-base-content transition-colors"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <form onSubmit={handleFormSubmit} className="overflow-y-auto flex-1 p-6 space-y-5">
        {error && (
          <div className="p-3.5 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-700 dark:text-rose-300 text-xs font-semibold flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {isSuperAdmin && !isEdit && (
            <div className="lg:col-span-1">
              <CompanySelect
                label="Company"
                value={companyId}
                onChange={(val) => {
                  setCompanyId(val);
                  setBranchId("");
                  setStockLocationId("");
                }}
              />
            </div>
          )}

          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-base-content/60 mb-1.5">
              Count Sheet Number
            </label>
            <div className="h-11 px-3.5 rounded-xl bg-base-200/70 border border-base-300 flex items-center justify-between text-xs text-base-content/70 font-mono">
              <span>{initialData?.count_number || "Auto-generated (CNT-...)"}</span>
              <Lock className="w-3.5 h-3.5 text-base-content/40" />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-base-content/60 mb-1.5">
              Count Date
            </label>
            <DatePicker value={countDate} onChange={setCountDate} clearable={false} />
          </div>

          {!isEdit && (
            <div className="md:col-span-2 lg:col-span-2">
              <label className="block text-[11px] font-bold uppercase tracking-wider text-base-content/60 mb-1.5">
                Audit Location <span className="text-rose-500">*</span>
              </label>
              <FormSelect
                options={locationOptions}
                value={stockLocationId}
                onChange={handleLocationChange}
                placeholder="Select showroom or warehouse location..."
                searchable
              />
            </div>
          )}

          {!isEdit && branchOptions.length > 0 && (
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-base-content/60 mb-1.5">
                Branch (Auto / Optional)
              </label>
              <FormSelect
                options={branchOptions}
                value={branchId}
                onChange={setBranchId}
                placeholder="Auto from location"
                searchable
              />
            </div>
          )}
        </div>

        <StockTextInput
          label="Audit Notes / Scope"
          value={notes}
          onChange={setNotes}
          placeholder="E.g. Monthly silk saree rack audit or Diwali pre-season physical verify..."
        />

        {/* Auto snapshot toggle */}
        <label className="flex items-start gap-3 p-4 rounded-2xl border border-indigo-500/20 bg-indigo-500/5 cursor-pointer select-none hover:bg-indigo-500/10 transition-colors">
          <input
            type="checkbox"
            checked={populateFromLocation}
            onChange={(e) => setPopulateFromLocation(e.target.checked)}
            className="checkbox checkbox-primary checkbox-sm mt-0.5"
          />
          <div className="flex-1">
            <div className="flex items-center gap-2 text-sm font-bold text-base-content">
              <Sparkles className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
              Snapshot all current location stock automatically
            </div>
            <p className="text-xs text-base-content/60 mt-0.5">
              Loads every SKU currently stored at the selected location with its exact system on-hand quantity so staff can enter physical counts immediately.
            </p>
          </div>
        </label>

        {/* Manual variant list when snapshot toggle is off */}
        {!populateFromLocation && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h4 className="text-sm font-extrabold text-base-content">Selected SKUs to Count</h4>
                <p className="text-xs text-base-content/60">
                  Add specific variants for spot cycle checking
                </p>
              </div>
              <Button type="button" variant="secondary" size="sm" onClick={addLine}>
                <Plus className="w-4 h-4" />
                Add SKU
              </Button>
            </div>

            <div className="space-y-3">
              {lines.map((line, index) => (
                <div
                  key={line.key}
                  className="p-4 rounded-2xl bg-base-200/40 border border-base-300 space-y-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                      Item #{index + 1}
                    </span>
                    <button
                      type="button"
                      onClick={() => removeLine(index)}
                      disabled={lines.length <= 1}
                      className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-500/10 disabled:opacity-30 transition-colors"
                      title="Remove line"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
                    <div className="md:col-span-6">
                      <label className="block text-[11px] font-bold text-base-content/60 mb-1">
                        Product Variant (SKU) *
                      </label>
                      <FormSelect
                        options={variantOptions}
                        value={line.variant_id}
                        onChange={(val) => handleVariantSelect(index, val)}
                        placeholder="Search product or SKU..."
                        searchable
                      />
                    </div>
                    <div className="md:col-span-3">
                      <StockNumberInput
                        label="Initial Counted Qty"
                        stepper
                        min={0}
                        step="0.001"
                        size="sm"
                        value={line.counted_quantity}
                        onChange={(val) => handleLineChange(index, "counted_quantity", val)}
                      />
                    </div>
                    <div className="md:col-span-3">
                      <StockNumberInput
                        label="Unit Cost (Optional)"
                        min={0}
                        step="0.01"
                        prefix="₹"
                        placeholder="Auto"
                        size="sm"
                        value={line.unit_cost}
                        onChange={(val) => handleLineChange(index, "unit_cost", val)}
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="pt-4 border-t border-base-300 flex items-center justify-end gap-3">
          <Button type="button" variant="ghost" onClick={handleClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" variant="clip-six" disabled={saving}>
            <Save className="w-4 h-4" />
            {saving ? "Saving..." : isEdit ? "Update Draft Count" : "Create Stock Count"}
          </Button>
        </div>
      </form>
    </>
  );
}
