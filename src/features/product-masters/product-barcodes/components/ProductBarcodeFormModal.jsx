import React, { useState, useEffect, useMemo } from "react";
import { useSelector } from "react-redux";
import { X, ScanBarcode, Save, Plus, AlertCircle, Sparkles, Star, Lock, RefreshCw } from "lucide-react";
import { Button } from "../../../../common/components/ui/buttons/index.js";
import { useModalAnimation } from "../../../../common/hooks/useModalAnimation.js";
import { CompanySelect } from "../../../company/components/index.js";
import FormSelect from "../../products/components/FormSelect.jsx";
import { useProducts } from "../../products/hooks/useProducts.js";
import { useProductVariants } from "../../product-variants/hooks/useProductVariants.js";
import BarcodePreviewBadge from "../../product-variants/components/BarcodePreviewBadge.jsx";
import {
  useProductBarcodesList,
  useAutoGenerateBarcodeMutation,
  useCreateBarcodeMutation,
  useUpdateBarcodeMutation,
  useDeleteBarcodeMutation,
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
  regenerate_backend: false,
};

export default function ProductBarcodeFormModal({
  isOpen = false,
  initialData = null,
  defaultCompanyId = "",
  onClose,
}) {
  const { isRendered, handleClose, backdropClasses, cardClasses } = useModalAnimation(
    isOpen,
    onClose
  );

  const user = useSelector((state) => state.auth.user);
  const roleCode = String(user?.roleCode || user?.role || "").toUpperCase();
  const userCompanyId = user?.companyId || user?.company_id || "";
  const canSelectCompany = (roleCode === "SUPERADMIN" || roleCode === "ADMIN") && !userCompanyId;

  const [form, setForm] = useState(EMPTY_FORM);
  const [replaceTarget, setReplaceTarget] = useState(null);
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState("");
  const effectiveEditDoc = initialData?.id ? initialData : replaceTarget;
  const effectiveIsEdit = Boolean(effectiveEditDoc?.id);

  useEffect(() => {
    if (!isOpen) return;
    setErrors({});
    setSubmitError("");
    setReplaceTarget(null);
    if (initialData) {
      setForm({
        company_id: initialData.company_id ? String(initialData.company_id) : "",
        product_id: initialData.product_id ? String(initialData.product_id) : "",
        variant_id: initialData.variant_id ? String(initialData.variant_id) : "",
        barcode: initialData.barcode || "",
        auto_generate: (initialData.barcode_type || "INTERNAL") === "INTERNAL",
        barcode_type: initialData.barcode_type || "INTERNAL",
        is_primary: Boolean(initialData.is_primary),
        is_active: initialData.is_active !== false,
        regenerate_backend: false,
      });
    } else {
      setForm({
        ...EMPTY_FORM,
        is_primary: true,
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
    { enabled: Boolean(isOpen && !effectiveIsEdit) }
  );

  const { data: variantsResp } = useProductVariants(
    {
      limit: 100,
      ...(effectiveCompanyId ? { company_id: effectiveCompanyId } : {}),
      ...(form.product_id ? { product_id: form.product_id } : {}),
    },
    { enabled: Boolean(isOpen && !effectiveIsEdit) }
  );

  const { data: existingBcResp } = useProductBarcodesList(
    {
      variant_id: form.variant_id,
      limit: 5,
    },
    { enabled: Boolean(isOpen && !effectiveIsEdit && form.variant_id) }
  );
  const existingBarcodesForVariant = useMemo(
    () => extractArray(existingBcResp, ["barcodes", "items"]),
    [existingBcResp]
  );
  const existingVariantBarcode =
    existingBarcodesForVariant.find((b) => b.is_primary) ||
    existingBarcodesForVariant[0] ||
    null;

  const products = useMemo(() => extractArray(productsResp, ["products", "items"]), [productsResp]);
  const variants = useMemo(() => extractArray(variantsResp, ["variants", "items"]), [variantsResp]);

  const autoGenMutation = useAutoGenerateBarcodeMutation();
  const createMutation = useCreateBarcodeMutation();
  const updateMutation = useUpdateBarcodeMutation();
  const deleteMutation = useDeleteBarcodeMutation();
  const isSaving =
    autoGenMutation.isPending ||
    createMutation.isPending ||
    updateMutation.isPending ||
    deleteMutation.isPending;

  const isInternalFormat = (form.barcode_type || "INTERNAL") === "INTERNAL";
  const willAutoGenerate =
    (!effectiveIsEdit && (isInternalFormat || Boolean(form.auto_generate))) ||
    Boolean(form.regenerate_backend) ||
    (effectiveIsEdit && isInternalFormat && effectiveEditDoc?.barcode_type !== "INTERNAL");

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
        sub: [
          v.sku,
          v.color_name,
          v.primary_barcode ? `Has barcode: ${v.primary_barcode}` : null,
        ]
          .filter(Boolean)
          .join(" · "),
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
      } else if (field === "barcode_type") {
        const nextFmt = val || "INTERNAL";
        if (nextFmt === "INTERNAL") {
          next.auto_generate = true;
          if (!effectiveIsEdit) {
            next.barcode = "";
          } else {
            next.regenerate_backend = effectiveEditDoc?.barcode_type !== "INTERNAL";
            next.barcode =
              effectiveEditDoc?.barcode_type === "INTERNAL" ? effectiveEditDoc.barcode || "" : "";
          }
        } else {
          next.auto_generate = false;
          next.regenerate_backend = false;
          if (
            effectiveIsEdit &&
            effectiveEditDoc?.barcode_type === "INTERNAL" &&
            prev.barcode === effectiveEditDoc.barcode
          ) {
            next.barcode = "";
          }
        }
      }
      return next;
    });
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: "" }));
    if (field === "barcode_type" && errors.barcode) {
      setErrors((prev) => ({ ...prev, barcode: "" }));
    }
  };

  const validate = () => {
    const errs = {};
    if (!effectiveIsEdit && !form.variant_id) {
      errs.variant_id = "Select a product variant.";
    }
    if (!effectiveIsEdit && existingVariantBarcode) {
      errs.variant_id = `Variant already has barcode ${existingVariantBarcode.barcode}. Only one barcode per variant is allowed.`;
    }
    const cleanCode = form.barcode.trim();
    if (!willAutoGenerate) {
      if (!effectiveIsEdit && !form.auto_generate && !cleanCode) {
        errs.barcode = "Enter a barcode string or enable Auto-Generate.";
      } else if (effectiveIsEdit && !isInternalFormat && !cleanCode) {
        errs.barcode = "Barcode value cannot be empty.";
      } else if (cleanCode && !BARCODE_REGEX.test(cleanCode)) {
        errs.barcode = "Only letters, digits, '.', '_', '-' allowed (no spaces).";
      }
    }
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitError("");
    if (!validate()) return;

    try {
      if (effectiveIsEdit) {
        if (willAutoGenerate) {
          const resp = await autoGenMutation.mutateAsync({
            ...(effectiveEditDoc.company_id || effectiveCompanyId
              ? { company_id: Number(effectiveEditDoc.company_id || effectiveCompanyId) }
              : {}),
            ...(effectiveEditDoc.product_id ? { product_id: Number(effectiveEditDoc.product_id) } : {}),
            variant_id: Number(effectiveEditDoc.variant_id),
            ...(effectiveEditDoc.variant_item_id
              ? { variant_item_id: Number(effectiveEditDoc.variant_item_id) }
              : {}),
            barcode_type: "INTERNAL",
            is_primary: Boolean(form.is_primary),
          });
          const created = resp?.data || resp;
          if (created?.id && Number(created.id) !== Number(effectiveEditDoc.id)) {
            await deleteMutation.mutateAsync(effectiveEditDoc.id);
          }
          toast.success(`Backend generated new GS1 barcode: ${created?.barcode || ""}`);
        } else {
          await updateMutation.mutateAsync({
            id: effectiveEditDoc.id,
            data: {
              barcode: isInternalFormat ? effectiveEditDoc.barcode : form.barcode.trim(),
              barcode_type: form.barcode_type || "INTERNAL",
              is_primary: Boolean(form.is_primary),
              is_active: Boolean(form.is_active),
            },
          });
          toast.success("Barcode updated successfully");
        }
      } else {
        const cleanCode = form.barcode.trim();
        if (isInternalFormat) {
          const resp = await autoGenMutation.mutateAsync({
            ...(effectiveCompanyId ? { company_id: Number(effectiveCompanyId) } : {}),
            ...(form.product_id ? { product_id: Number(form.product_id) } : {}),
            variant_id: Number(form.variant_id),
            barcode_type: "INTERNAL",
            is_primary: Boolean(form.is_primary),
          });
          const created = resp?.data || resp;
          toast.success(`Backend auto-generated GS1 barcode: ${created?.barcode || ""}`);
        } else {
          const resp = await createMutation.mutateAsync({
            ...(effectiveCompanyId ? { company_id: Number(effectiveCompanyId) } : {}),
            ...(form.product_id ? { product_id: Number(form.product_id) } : {}),
            variant_id: Number(form.variant_id),
            barcode: form.auto_generate && !cleanCode ? null : cleanCode || null,
            auto_generate: Boolean(form.auto_generate),
            barcode_type: form.barcode_type || "EAN13",
            is_primary: Boolean(form.is_primary),
            is_active: Boolean(form.is_active),
          });
          const created = resp?.data || resp;
          toast.success(`Barcode ${created?.barcode || ""} assigned successfully`);
        }
      }
      handleClose();
    } catch (err) {
      const msg = getBarcodeErrorMessage(
        err,
        `Failed to ${effectiveIsEdit ? "update" : "create"} barcode`
      );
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
                {effectiveIsEdit ? `Edit Barcode #${effectiveEditDoc.id}` : "Add / Assign Barcode"}
              </h3>
              <p className="text-xs text-base-content/60">
                {effectiveIsEdit
                  ? `${effectiveEditDoc.product?.name || "Product"} · ${effectiveEditDoc.variant?.sku || ""}`
                  : "One barcode per variant — assign an EAN-13, Code 128, QR, or auto-generated POS label."}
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

          {!effectiveIsEdit && (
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

              {existingVariantBarcode && (
                <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 flex flex-wrap items-center justify-between gap-2 text-amber-800 dark:text-amber-200">
                  <div className="text-[11px] font-semibold">
                    Variant already has barcode{" "}
                    <span className="font-mono font-bold">{existingVariantBarcode.barcode}</span>.
                    Only 1 barcode per variant is allowed.
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setReplaceTarget(existingVariantBarcode);
                      setForm({
                        company_id: existingVariantBarcode.company_id
                          ? String(existingVariantBarcode.company_id)
                          : form.company_id,
                        product_id: existingVariantBarcode.product_id
                          ? String(existingVariantBarcode.product_id)
                          : form.product_id,
                        variant_id: String(existingVariantBarcode.variant_id),
                        barcode: existingVariantBarcode.barcode || "",
                        auto_generate:
                          (existingVariantBarcode.barcode_type || "INTERNAL") === "INTERNAL",
                        barcode_type: existingVariantBarcode.barcode_type || "INTERNAL",
                        is_primary: existingVariantBarcode.is_primary !== false,
                        is_active: existingVariantBarcode.is_active !== false,
                        regenerate_backend: false,
                      });
                      setErrors({});
                    }}
                    className="px-2.5 py-1 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-[11px] font-bold cursor-pointer"
                  >
                    Edit Existing Barcode
                  </button>
                </div>
              )}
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

          {isInternalFormat ? (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <label className="text-[11px] font-semibold text-base-content/70">
                  Barcode Value
                </label>
                {effectiveIsEdit &&
                  (effectiveEditDoc?.barcode_type === "INTERNAL" ? (
                    <button
                      type="button"
                      onClick={() =>
                        setForm((p) => ({
                          ...p,
                          regenerate_backend: !p.regenerate_backend,
                        }))
                      }
                      className="inline-flex items-center gap-1 text-[11px] font-bold text-primary hover:underline cursor-pointer"
                    >
                      <RefreshCw className="w-3 h-3" />
                      {form.regenerate_backend ? "Keep Current Code" : "Generate New Code"}
                    </button>
                  ) : (
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-700 dark:text-emerald-300">
                      Backend Auto-Gen
                    </span>
                  ))}
              </div>
              <div className="w-full px-3.5 py-2.5 rounded-xl border border-base-300 bg-base-200/55 text-xs font-mono font-bold flex items-center justify-between gap-2 select-none">
                {willAutoGenerate ? (
                  <span className="text-emerald-700 dark:text-emerald-300 font-sans font-semibold flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 shrink-0" />
                    Auto-generated by backend (GS1 EAN-13)
                  </span>
                ) : (
                  <span className="text-primary">{effectiveEditDoc?.barcode || "—"}</span>
                )}
                <Lock className="w-3.5 h-3.5 text-base-content/45 shrink-0" />
              </div>
              <p className="text-[11px] text-base-content/55">
                {willAutoGenerate
                  ? "Backend automatically generates a conflict-free 13-digit GS1 barcode (890...) when saved."
                  : "Locked to backend-generated GS1 code. Click 'Generate New Code' to replace it."}
              </p>
            </div>
          ) : (
            <>
              {!effectiveIsEdit && (
                <label className="flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-primary/5 border border-primary/15 cursor-pointer">
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-primary shrink-0" />
                    <div>
                      <span className="font-bold text-base-content block">Auto-Generate Barcode</span>
                      <span className="text-[11px] text-base-content/60">
                        Let server generate a conflict-free code instead of scanning one manually.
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

              {(!form.auto_generate || effectiveIsEdit || form.barcode.trim()) && (
                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-base-content/70">
                    Barcode Value{" "}
                    {!form.auto_generate || effectiveIsEdit ? (
                      <span className="text-error">*</span>
                    ) : (
                      "(Optional override)"
                    )}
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
            </>
          )}

          {/* Live Vector Preview */}
          {((!willAutoGenerate && form.barcode.trim()) ||
            (isInternalFormat && effectiveIsEdit && !willAutoGenerate && effectiveEditDoc?.barcode)) && (
            <div className="pt-1">
              <BarcodePreviewBadge
                barcode={
                  isInternalFormat && effectiveIsEdit
                    ? effectiveEditDoc.barcode
                    : form.barcode.trim()
                }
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
              icon={effectiveIsEdit ? Save : Plus}
              loading={isSaving}
              disabled={!effectiveIsEdit && Boolean(existingVariantBarcode)}
            >
              {effectiveIsEdit ? "Save Changes" : "Create Barcode"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
