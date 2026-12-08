import React, { useState, useEffect, useMemo } from "react";
import { useSelector } from "react-redux";
import { X, IndianRupee, Save, Plus, AlertCircle, Calendar, Sparkles } from "lucide-react";
import { Button } from "../../../../common/components/ui/buttons/index.js";
import { useModalAnimation } from "../../../../common/hooks/useModalAnimation.js";
import { CompanySelect } from "../../../company/components/index.js";
import FormSelect from "../../products/components/FormSelect.jsx";
import { useProducts } from "../../products/hooks/useProducts.js";
import {
  useProductVariants,
  useVariantItems,
} from "../../product-variants/hooks/useProductVariants.js";
import {
  useCreatePriceMutation,
  useUpdatePriceMutation,
} from "../hooks/useProductPricesMaster.js";
import {
  PRICE_TYPE_OPTIONS,
  CURRENCY_OPTIONS,
  calculateMarginPercentage,
  calculateDiscountPercentage,
  toLocalDateTimeInput,
  fromLocalDateTimeInput,
  getPriceErrorMessage,
} from "../utils/priceHelper.js";
import { toast } from "../../../../common/components/toast/index.js";

const extractArray = (resp, keys = []) => {
  if (!resp) return [];
  if (Array.isArray(resp)) return resp;
  if (Array.isArray(resp.data)) return resp.data;
  for (const k of keys) {
    if (Array.isArray(resp?.[k])) return resp[k];
    if (Array.isArray(resp?.data?.[k])) return resp.data[k];
  }
  if (Array.isArray(resp?.data?.items)) return resp.data.items;
  return [];
};

const EMPTY_FORM = {
  company_id: "",
  product_id: "",
  variant_id: "",
  variant_item_id: "",
  price_type: "RETAIL",
  currency_code: "INR",
  purchase_price: "",
  cost_price: "",
  mrp: "",
  selling_price: "",
  min_selling_price: "",
  effective_from: "",
  effective_to: "",
  is_active: true,
  reason: "",
};

export default function ProductPriceFormModal({
  isOpen = false,
  initialData = null,
  defaultCompanyId = "",
  onClose,
}) {
  const isEdit = Boolean(initialData?.id);
  const { isRendered, handleClose, backdropClasses, cardClasses } = useModalAnimation(
    isOpen,
    onClose
  );

  const user = useSelector((state) => state.auth.user);
  const roleCode = String(user?.roleCode || user?.role || "").toUpperCase();
  const userCompanyId = user?.companyId || user?.company_id || "";
  const canSelectCompany = (roleCode === "SUPERADMIN" || roleCode === "ADMIN") && !userCompanyId;

  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState("");

  useEffect(() => {
    if (!isOpen) return;
    setErrors({});
    setSubmitError("");
    if (initialData) {
      setForm({
        company_id: initialData.company_id ? String(initialData.company_id) : "",
        product_id: initialData.product_id ? String(initialData.product_id) : "",
        variant_id: initialData.variant_id ? String(initialData.variant_id) : "",
        variant_item_id: initialData.variant_item_id ? String(initialData.variant_item_id) : "",
        price_type: initialData.price_type || "RETAIL",
        currency_code: initialData.currency_code || "INR",
        purchase_price:
          initialData.purchase_price !== null && initialData.purchase_price !== undefined
            ? String(initialData.purchase_price)
            : "",
        cost_price:
          initialData.cost_price !== null && initialData.cost_price !== undefined
            ? String(initialData.cost_price)
            : "",
        mrp:
          initialData.mrp !== null && initialData.mrp !== undefined
            ? String(initialData.mrp)
            : "",
        selling_price:
          initialData.selling_price !== null && initialData.selling_price !== undefined
            ? String(initialData.selling_price)
            : "",
        min_selling_price:
          initialData.min_selling_price !== null && initialData.min_selling_price !== undefined
            ? String(initialData.min_selling_price)
            : "",
        effective_from: toLocalDateTimeInput(initialData.effective_from),
        effective_to: toLocalDateTimeInput(initialData.effective_to),
        is_active: initialData.is_active !== false,
        reason: "",
      });
    } else {
      setForm({
        ...EMPTY_FORM,
        company_id: String(userCompanyId || defaultCompanyId || ""),
        effective_from: toLocalDateTimeInput(new Date().toISOString()),
      });
    }
  }, [isOpen, initialData, userCompanyId, defaultCompanyId]);

  const effectiveCompanyId = canSelectCompany ? form.company_id : userCompanyId;

  const { data: productsResp } = useProducts(
    {
      limit: 100,
      ...(effectiveCompanyId ? { company_id: effectiveCompanyId } : {}),
    },
    { enabled: isOpen }
  );

  const { data: variantsResp } = useProductVariants(
    {
      limit: 100,
      ...(effectiveCompanyId ? { company_id: effectiveCompanyId } : {}),
      ...(form.product_id ? { product_id: form.product_id } : {}),
    },
    { enabled: isOpen }
  );

  const { data: itemsResp } = useVariantItems(form.variant_id, {
    enabled: Boolean(isOpen && form.variant_id),
  });

  const products = useMemo(() => extractArray(productsResp, ["products", "items"]), [productsResp]);
  const variants = useMemo(() => extractArray(variantsResp, ["variants", "items"]), [variantsResp]);
  const variantItems = useMemo(() => extractArray(itemsResp, ["items"]), [itemsResp]);

  const createMutation = useCreatePriceMutation();
  const updateMutation = useUpdatePriceMutation();
  const isSaving = createMutation.isPending || updateMutation.isPending;

  const productOptions = useMemo(
    () =>
      products.map((p) => ({
        value: String(p.id),
        label: p.product_name || p.name || `Product #${p.id}`,
        sub: p.product_code || p.sku || "",
      })),
    [products]
  );

  const variantOptions = useMemo(
    () =>
      variants.map((v) => ({
        value: String(v.id),
        label: v.variant_name || v.name || v.sku || `Variant #${v.id}`,
        sub: [v.sku, v.color_name].filter(Boolean).join(" · "),
      })),
    [variants]
  );

  const itemOptions = useMemo(
    () => [
      { value: "", label: "Apply to entire variant (all sizes)" },
      ...variantItems.map((it) => ({
        value: String(it.id),
        label: it.size_name
          ? `${it.size_name}${it.unit_code ? ` (${it.unit_code})` : ""}`
          : it.sku || `SKU #${it.id}`,
        sub: it.sku || "",
      })),
    ],
    [variantItems]
  );

  const liveMargin = useMemo(
    () => calculateMarginPercentage(form.cost_price, form.selling_price),
    [form.cost_price, form.selling_price]
  );
  const liveDiscount = useMemo(
    () => calculateDiscountPercentage(form.mrp, form.selling_price),
    [form.mrp, form.selling_price]
  );

  const handleField = (field, val) => {
    setForm((prev) => {
      const next = { ...prev, [field]: val };
      if (field === "company_id") {
        next.product_id = "";
        next.variant_id = "";
        next.variant_item_id = "";
      } else if (field === "product_id") {
        next.variant_id = "";
        next.variant_item_id = "";
      } else if (field === "variant_id") {
        next.variant_item_id = "";
        const picked = variants.find((v) => String(v.id) === String(val));
        if (picked?.product_id && !prev.product_id) {
          next.product_id = String(picked.product_id);
        }
      }
      return next;
    });
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: "" }));
  };

  const validate = () => {
    const errs = {};
    if (!isEdit && !form.variant_id && !form.variant_item_id) {
      errs.variant_id = "Select a variant (or specific size SKU).";
    }
    const sellingNum = Number(form.selling_price);
    if (form.selling_price === "" || Number.isNaN(sellingNum) || sellingNum < 0) {
      errs.selling_price = "Enter a valid non-negative selling price.";
    }
    const mrpNum = form.mrp !== "" ? Number(form.mrp) : null;
    if (mrpNum !== null && (Number.isNaN(mrpNum) || mrpNum < 0)) {
      errs.mrp = "MRP must be non-negative.";
    } else if (mrpNum !== null && !Number.isNaN(sellingNum) && sellingNum > mrpNum) {
      errs.selling_price = "Selling price cannot exceed MRP.";
    }

    const minNum = form.min_selling_price !== "" ? Number(form.min_selling_price) : null;
    if (minNum !== null && (Number.isNaN(minNum) || minNum < 0)) {
      errs.min_selling_price = "Min floor must be non-negative.";
    } else if (minNum !== null && !Number.isNaN(sellingNum) && minNum > sellingNum) {
      errs.min_selling_price = "Min selling floor cannot exceed selling price.";
    }

    if (form.purchase_price !== "" && (Number.isNaN(Number(form.purchase_price)) || Number(form.purchase_price) < 0)) {
      errs.purchase_price = "Must be >= 0.";
    }
    if (form.cost_price !== "" && (Number.isNaN(Number(form.cost_price)) || Number(form.cost_price) < 0)) {
      errs.cost_price = "Must be >= 0.";
    }

    if (form.effective_from && form.effective_to) {
      const fromTs = new Date(form.effective_from).getTime();
      const toTs = new Date(form.effective_to).getTime();
      if (!Number.isNaN(fromTs) && !Number.isNaN(toTs) && toTs <= fromTs) {
        errs.effective_to = "Effective End must be after Effective Start.";
      }
    }

    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const toNullableNum = (val) => (val === "" || val === null || val === undefined ? null : Number(val));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitError("");
    if (!validate()) return;

    const payload = {
      ...(effectiveCompanyId ? { company_id: Number(effectiveCompanyId) } : {}),
      ...(form.product_id ? { product_id: Number(form.product_id) } : {}),
      ...(form.variant_id ? { variant_id: Number(form.variant_id) } : {}),
      variant_item_id: form.variant_item_id ? Number(form.variant_item_id) : null,
      price_type: form.price_type || "RETAIL",
      currency_code: form.currency_code || "INR",
      purchase_price: toNullableNum(form.purchase_price),
      cost_price: toNullableNum(form.cost_price),
      mrp: toNullableNum(form.mrp),
      selling_price: Number(form.selling_price),
      min_selling_price: toNullableNum(form.min_selling_price),
      effective_from: fromLocalDateTimeInput(form.effective_from),
      effective_to: fromLocalDateTimeInput(form.effective_to),
      is_active: Boolean(form.is_active),
      ...(form.reason.trim() ? { reason: form.reason.trim() } : {}),
    };

    try {
      if (isEdit) {
        await updateMutation.mutateAsync({ id: initialData.id, data: payload });
        toast.success("Price tier updated & logged in audit history");
      } else {
        await createMutation.mutateAsync(payload);
        toast.success("Price tier created successfully");
      }
      handleClose();
    } catch (err) {
      const msg = getPriceErrorMessage(err, `Failed to ${isEdit ? "update" : "create"} price tier`);
      setSubmitError(msg);
      toast.error(msg);
    }
  };

  if (!isRendered) return null;

  return (
    <div className={backdropClasses} onClick={handleClose} role="dialog" aria-modal="true">
      <div
        className={`relative w-full max-w-2xl rounded-3xl bg-base-100 border border-base-300 shadow-2xl overflow-hidden flex flex-col max-h-[92vh] ${cardClasses}`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-base-200 bg-gradient-to-r from-primary/5 via-base-100 to-base-200/30 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-primary/10 text-primary border border-primary/20 flex items-center justify-center shrink-0">
              <IndianRupee className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-black text-base-content">
                {isEdit ? `Edit Price Rule #${initialData.id}` : "Create Price Tier"}
              </h3>
              <p className="text-xs text-base-content/60">
                {isEdit
                  ? `${initialData.product_name || "Product"} · ${initialData.variant_name || initialData.variant_sku || "Variant"}`
                  : "Configure MRP, POS selling rate, wholesale/special tier, cost margin & schedule."}
              </p>
            </div>
          </div>
          <div className="tooltip tooltip-left" data-tip="Close">
            <button
              type="button"
              onClick={handleClose}
              className="p-2 rounded-xl text-base-content/40 hover:text-base-content hover:bg-base-200 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-5 overflow-y-auto text-xs">
          {submitError && (
            <div className="p-3 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-rose-700 dark:text-rose-300 flex items-center gap-2 font-semibold">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{submitError}</span>
            </div>
          )}

          {/* Target Selection */}
          {!isEdit && (
            <div className="p-4 rounded-2xl bg-base-200/40 border border-base-200 space-y-3">
              {canSelectCompany && (
                <CompanySelect
                  value={form.company_id}
                  onChange={(val) => handleField("company_id", val)}
                  label="Company Scope"
                  placeholder="All / Infer from Product Variant"
                />
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <FormSelect
                  label="Filter by Product"
                  value={form.product_id}
                  options={[{ value: "", label: "All Products" }, ...productOptions]}
                  onChange={(val) => handleField("product_id", val)}
                  searchable
                  size="sm"
                  placeholder="Optional product filter"
                />
                <FormSelect
                  label="Target Variant"
                  required
                  value={form.variant_id}
                  options={variantOptions}
                  onChange={(val) => handleField("variant_id", val)}
                  error={errors.variant_id}
                  searchable
                  size="sm"
                  placeholder="Select variant..."
                />
              </div>
              {form.variant_id && (
                <FormSelect
                  label="Specific Size / Unit SKU (Optional)"
                  value={form.variant_item_id}
                  options={itemOptions}
                  onChange={(val) => handleField("variant_item_id", val)}
                  searchable={itemOptions.length > 5}
                  size="sm"
                  placeholder="Apply to entire variant"
                />
              )}
            </div>
          )}

          {/* Tier & Currency */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <FormSelect
              label="Price Tier"
              required
              value={form.price_type}
              options={PRICE_TYPE_OPTIONS}
              onChange={(val) => handleField("price_type", val || "RETAIL")}
              searchable={false}
              size="sm"
            />
            <FormSelect
              label="Currency"
              value={form.currency_code}
              options={CURRENCY_OPTIONS}
              onChange={(val) => handleField("currency_code", val || "INR")}
              searchable={false}
              size="sm"
            />
          </div>

          {/* Numeric Rates */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-base-content/60">
                Pricing Matrix & Profitability
              </span>
              <div className="flex items-center gap-2">
                {liveMargin !== null && (
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                      Number(liveMargin) >= 20
                        ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/20"
                        : Number(liveMargin) >= 0
                        ? "bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/20"
                        : "bg-rose-500/10 text-rose-700 dark:text-rose-300 border-rose-500/20"
                    }`}
                  >
                    Margin: {liveMargin}%
                  </span>
                )}
                {liveDiscount !== null && liveDiscount > 0 && (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 border border-indigo-500/20">
                    {liveDiscount}% Off MRP
                  </span>
                )}
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-base-content/70">MRP</label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  placeholder="0.00"
                  value={form.mrp}
                  onChange={(e) => handleField("mrp", e.target.value)}
                  className={`input input-sm input-bordered w-full rounded-xl font-mono ${
                    errors.mrp ? "input-error" : ""
                  }`}
                />
                {errors.mrp && <p className="text-[10px] text-error font-semibold">{errors.mrp}</p>}
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-base-content/70">
                  Selling Price <span className="text-error">*</span>
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  required
                  placeholder="0.00"
                  value={form.selling_price}
                  onChange={(e) => handleField("selling_price", e.target.value)}
                  className={`input input-sm input-bordered w-full rounded-xl font-mono font-bold ${
                    errors.selling_price ? "input-error" : ""
                  }`}
                />
                {errors.selling_price && (
                  <p className="text-[10px] text-error font-semibold">{errors.selling_price}</p>
                )}
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-base-content/70">
                  Min Selling Floor
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  placeholder="0.00"
                  value={form.min_selling_price}
                  onChange={(e) => handleField("min_selling_price", e.target.value)}
                  className={`input input-sm input-bordered w-full rounded-xl font-mono ${
                    errors.min_selling_price ? "input-error" : ""
                  }`}
                />
                {errors.min_selling_price && (
                  <p className="text-[10px] text-error font-semibold">{errors.min_selling_price}</p>
                )}
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-base-content/70">
                  Purchase Price
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  placeholder="0.00"
                  value={form.purchase_price}
                  onChange={(e) => handleField("purchase_price", e.target.value)}
                  className={`input input-sm input-bordered w-full rounded-xl font-mono ${
                    errors.purchase_price ? "input-error" : ""
                  }`}
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-base-content/70">Cost Price</label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  placeholder="0.00"
                  value={form.cost_price}
                  onChange={(e) => handleField("cost_price", e.target.value)}
                  className={`input input-sm input-bordered w-full rounded-xl font-mono ${
                    errors.cost_price ? "input-error" : ""
                  }`}
                />
              </div>

              <div className="flex flex-col justify-end pb-1">
                <label className="flex items-center justify-between gap-2 px-3 py-1.5 rounded-xl bg-base-200/60 border border-base-200 cursor-pointer">
                  <span className="text-[11px] font-semibold text-base-content">Active Rule</span>
                  <input
                    type="checkbox"
                    checked={form.is_active}
                    onChange={(e) => handleField("is_active", e.target.checked)}
                    className="toggle toggle-success toggle-sm"
                  />
                </label>
              </div>
            </div>
          </div>

          {/* Validity Dates */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-base-content/70 flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5 text-primary" /> Effective From
              </label>
              <input
                type="datetime-local"
                value={form.effective_from}
                onChange={(e) => handleField("effective_from", e.target.value)}
                className="input input-sm input-bordered w-full rounded-xl"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-base-content/70 flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5 text-primary" /> Effective To (Leave empty for indefinite)
              </label>
              <input
                type="datetime-local"
                value={form.effective_to}
                onChange={(e) => handleField("effective_to", e.target.value)}
                className={`input input-sm input-bordered w-full rounded-xl ${
                  errors.effective_to ? "input-error" : ""
                }`}
              />
              {errors.effective_to && (
                <p className="text-[10px] text-error font-semibold">{errors.effective_to}</p>
              )}
            </div>
          </div>

          {/* Audit Reason */}
          <div className="space-y-1">
            <label className="text-[11px] font-semibold text-base-content/70 flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5 text-primary" /> Revision Note / Audit Reason
            </label>
            <input
              type="text"
              maxLength={255}
              placeholder="e.g., Festive season rate revision or supplier cost update"
              value={form.reason}
              onChange={(e) => handleField("reason", e.target.value)}
              className="input input-sm input-bordered w-full rounded-xl"
            />
          </div>

          {/* Footer */}
          <div className="pt-3 border-t border-base-200 flex items-center justify-end gap-2">
            <Button type="button" variant="outline" size="sm" onClick={handleClose} disabled={isSaving}>
              Cancel
            </Button>
            <Button
              type="submit"
              variant="clip-six"
              size="sm"
              icon={isEdit ? Save : Plus}
              loading={isSaving}
            >
              {isEdit ? "Save Price Changes" : "Create Price Tier"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
