import React, { useState, useEffect, useMemo } from "react";
import { useSelector } from "react-redux";
import { X, ScanBarcode, Save, Plus, AlertCircle, Sparkles, Star } from "lucide-react";
import { Button } from "../../../../common/components/ui/buttons/index.js";
import { useModalAnimation } from "../../../../common/hooks/useModalAnimation.js";
import { CompanySelect } from "../../../company/components/index.js";
import FormSelect from "../../products/components/FormSelect.jsx";
import { useProducts } from "../../products/hooks/useProducts.js";
import { useProductVariants } from "../../product-variants/hooks/useProductVariants.js";
import BarcodePreviewBadge from "../../product-variants/components/BarcodePreviewBadge.jsx";
import {
  useCreateBarcodeMutation,
  useUpdateBarcodeMutation,
} from "../hooks/useProductBarcodes.js";
import {
  BARCODE_TYPE_OPTIONS,
  BARCODE_REGEX,
  getBarcodeErrorMessage,
} from "../utils/barcodeHelper.js";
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
  barcode: "",
  auto_generate: true,
  barcode_type: "INTERNAL",
  is_primary: false,
  is_active: true,
};

export default function ProductBarcodeFormModal({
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
        barcode: initialData.barcode || "",
        auto_generate: false,
        barcode_type: initialData.barcode_type || "INTERNAL",
        is_primary: Boolean(initialData.is_primary),
        is_active: initialData.is_active !== false,
      });
    } else {
      setForm({
        ...EMPTY_FORM,
        company_id: String(userCompanyId || defaultCompanyId || ""),
      });
    }
  }, [isOpen, initialData, userCompanyId, defaultCompanyId]);

  const effectiveCompanyId = canSelectCompany ? form.company_id : userCompanyId;

  const { data: productsResp } = useProducts(
    {
      limit: 100,
      ...(effectiveCompanyId ? { company_id: effectiveCompanyId } : {}),
    },
    { enabled: Boolean(isOpen && !isEdit) }
  );

  const { data: variantsResp } = useProductVariants(
    {
      limit: 100,
      ...(effectiveCompanyId ? { company_id: effectiveCompanyId } : {}),
      ...(form.product_id ? { product_id: form.product_id } : {}),
    },
    { enabled: Boolean(isOpen && !isEdit) }
  );

  const products = useMemo(() => extractArray(productsResp, ["products", "items"]), [productsResp]);
  const variants = useMemo(() => extractArray(variantsResp, ["variants", "items"]), [variantsResp]);

  const createMutation = useCreateBarcodeMutation();
  const updateMutation = useUpdateBarcodeMutation();
  const isSaving = createMutation.isPending || updateMutation.isPending;

  const productOptions = useMemo(
    () => [
      { value: "", label: "All Products" },
      ...products.map((p) => ({
        value: String(p.id),
        label: p.product_name || p.name || `Product #${p.id}`,
        sub: p.product_code || "",
      })),
    ],
    [products]
  );

  const variantOptions = useMemo(
    () =>
      variants.map((v) => ({
        value: String(v.id),
        label: v.variant_name || v.name || v.sku || `Variant #${v.id}`,
        sub: [v.sku, v.color_name, v.size_name].filter(Boolean).join(" · "),
      })),
    [variants]
  );

  const handleField = (field, val) => {
    setForm((prev) => {
      const next = { ...prev, [field]: val };
      if (field === "company_id") {
        next.product_id = "";
        next.variant_id = "";
      } else if (field === "product_id") {
        next.variant_id = "";
      } else if (field === "variant_id") {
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
    if (!isEdit && !form.variant_id) {
      errs.variant_id = "Select a product variant.";
    }
    const cleanCode = form.barcode.trim();
    if (!isEdit && !form.auto_generate && !cleanCode) {
      errs.barcode = "Enter a barcode string or enable Auto-Generate.";
    } else if (isEdit && !cleanCode) {
      errs.barcode = "Barcode value cannot be empty.";
    } else if (cleanCode && !BARCODE_REGEX.test(cleanCode)) {
      errs.barcode = "Only letters, digits, '.', '_', '-' allowed (no spaces).";
    }
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitError("");
    if (!validate()) return;

    try {
      if (isEdit) {
        await updateMutation.mutateAsync({
          id: initialData.id,
          data: {
            barcode: form.barcode.trim(),
            barcode_type: form.barcode_type,
            is_primary: Boolean(form.is_primary),
            is_active: Boolean(form.is_active),
          },
        });
        toast.success("Barcode updated successfully");
      } else {
        const cleanCode = form.barcode.trim();
        await createMutation.mutateAsync({
          ...(effectiveCompanyId ? { company_id: Number(effectiveCompanyId) } : {}),
          ...(form.product_id ? { product_id: Number(form.product_id) } : {}),
          variant_id: Number(form.variant_id),
          barcode: form.auto_generate && !cleanCode ? null : cleanCode || null,
          auto_generate: Boolean(form.auto_generate),
          barcode_type: form.barcode_type || "INTERNAL",
          is_primary: Boolean(form.is_primary),
          is_active: Boolean(form.is_active),
        });
        toast.success("Barcode assigned successfully");
      }
      handleClose();
    } catch (err) {
      const msg = getBarcodeErrorMessage(err, `Failed to ${isEdit ? "update" : "create"} barcode`);
      setSubmitError(msg);
      toast.error(msg);
    }
  };

  if (!isRendered) return null;

  return (
    <div className={backdropClasses} onClick={handleClose} role="dialog" aria-modal="true">
      <div
        className={`relative w-full max-w-xl rounded-3xl bg-base-100 border border-base-300 shadow-2xl overflow-hidden flex flex-col max-h-[92vh] ${cardClasses}`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-base-200 bg-gradient-to-r from-primary/5 via-base-100 to-base-200/30 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-primary/10 text-primary border border-primary/20 flex items-center justify-center shrink-0">
              <ScanBarcode className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-black text-base-content">
                {isEdit ? `Edit Barcode #${initialData.id}` : "Add / Assign Barcode"}
              </h3>
              <p className="text-xs text-base-content/60">
                {isEdit
                  ? `${initialData.product?.name || "Product"} · ${initialData.variant?.sku || ""}`
                  : "Assign an EAN-13, Code 128, QR, or auto-generated POS label."}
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
        <form onSubmit={handleSubmit} className="p-6 space-y-4 overflow-y-auto text-xs">
          {submitError && (
            <div className="p-3 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-rose-700 dark:text-rose-300 flex items-center gap-2 font-semibold">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{submitError}</span>
            </div>
          )}

          {!isEdit && (
            <div className="p-4 rounded-2xl bg-base-200/40 border border-base-200 space-y-3">
              {canSelectCompany && (
                <CompanySelect
                  value={form.company_id}
                  onChange={(val) => handleField("company_id", val)}
                  label="Company Scope"
                  placeholder="Infer from Product Variant"
                />
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <FormSelect
                  label="Filter by Product"
                  value={form.product_id}
                  options={productOptions}
                  onChange={(val) => handleField("product_id", val)}
                  searchable
                  size="sm"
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
                  placeholder="Select variant SKU..."
                />
              </div>
            </div>
          )}

          <FormSelect
            label="Symbology / Barcode Format"
            required
            value={form.barcode_type}
            options={BARCODE_TYPE_OPTIONS}
            onChange={(val) => handleField("barcode_type", val || "INTERNAL")}
            searchable={false}
            size="sm"
          />

          {!isEdit && (
            <label className="flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-primary/5 border border-primary/15 cursor-pointer">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-primary shrink-0" />
                <div>
                  <span className="font-bold text-base-content block">Auto-Generate Barcode</span>
                  <span className="text-[11px] text-base-content/60">
                    Leave code blank to let server generate a conflict-free GS1 / internal code.
                  </span>
                </div>
              </div>
              <input
                type="checkbox"
                checked={form.auto_generate}
                onChange={(e) => handleField("auto_generate", e.target.checked)}
                className="toggle toggle-primary toggle-sm"
              />
            </label>
          )}

          {(!form.auto_generate || isEdit || form.barcode.trim()) && (
            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-base-content/70">
                Barcode Value {!form.auto_generate || isEdit ? <span className="text-error">*</span> : "(Optional override)"}
              </label>
              <input
                type="text"
                maxLength={100}
                value={form.barcode}
                onChange={(e) => handleField("barcode", e.target.value)}
                placeholder="e.g., 8901234567890"
                className={`input input-sm input-bordered w-full rounded-xl font-mono ${
                  errors.barcode ? "input-error" : ""
                }`}
              />
              {errors.barcode && (
                <p className="text-[10px] text-error font-semibold">{errors.barcode}</p>
              )}
            </div>
          )}

          {/* Live Vector Preview */}
          {form.barcode.trim() && (
            <div className="pt-1">
              <BarcodePreviewBadge
                barcode={form.barcode.trim()}
                barcodeType={form.barcode_type}
                isPrimary={form.is_primary}
                size="lg"
              />
            </div>
          )}

          {/* Flags */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            <label className="flex items-center justify-between gap-2 p-3 rounded-2xl bg-base-200/50 border border-base-200 cursor-pointer">
              <div className="flex items-center gap-2">
                <Star className="w-4 h-4 text-amber-500" />
                <span className="font-semibold text-base-content">Primary POS Label</span>
              </div>
              <input
                type="checkbox"
                checked={form.is_primary}
                onChange={(e) => handleField("is_primary", e.target.checked)}
                className="toggle toggle-warning toggle-sm"
              />
            </label>

            <label className="flex items-center justify-between gap-2 p-3 rounded-2xl bg-base-200/50 border border-base-200 cursor-pointer">
              <span className="font-semibold text-base-content">Active for Scanning</span>
              <input
                type="checkbox"
                checked={form.is_active}
                onChange={(e) => handleField("is_active", e.target.checked)}
                className="toggle toggle-success toggle-sm"
              />
            </label>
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
              {isEdit ? "Save Changes" : "Create Barcode"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
