import React, { useState, useEffect, useMemo } from "react";
import { useSelector } from "react-redux";
import { X, Tag, Save, Plus, AlertCircle, Star } from "lucide-react";
import { Button } from "../../../../common/components/ui/buttons/index.js";
import { useModalAnimation } from "../../../../common/hooks/useModalAnimation.js";
import { CompanySelect } from "../../../company/components/index.js";
import FormSelect from "../../products/components/FormSelect.jsx";
import { useProducts } from "../../products/hooks/useProducts.js";
import { useProductVariants } from "../../product-variants/hooks/useProductVariants.js";
import { useAllDiscounts } from "../../discounts/hooks/useDiscounts.js";
import { DiscountCampaignPicker } from "../../discounts/components/index.js";
import {
  useCreateProductDiscount,
  useUpdateProductDiscount,
} from "../hooks/useProductDiscounts.js";
import { getDiscountErrorMessage } from "../utils/productDiscountHelper.js";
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
  discount_id: "",
  is_primary: false,
  is_active: true,
};

export default function ProductDiscountFormModal({
  isOpen = false,
  initialData = null,
  defaultCompanyId = "",
  defaultProductId = "",
  defaultVariantId = "",
  defaultDiscountId = "",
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
        discount_id: initialData.discount_id ? String(initialData.discount_id) : "",
        is_primary: Boolean(initialData.is_primary),
        is_active: initialData.is_active !== false,
      });
    } else {
      setForm({
        ...EMPTY_FORM,
        company_id: String(userCompanyId || defaultCompanyId || ""),
        product_id: String(defaultProductId || ""),
        variant_id: String(defaultVariantId || ""),
        discount_id: String(defaultDiscountId || ""),
      });
    }
  }, [
    isOpen,
    initialData,
    userCompanyId,
    defaultCompanyId,
    defaultProductId,
    defaultVariantId,
    defaultDiscountId,
  ]);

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
    { enabled: Boolean(isOpen && !isEdit && form.product_id) }
  );

  const { data: discountsResp, isLoading: discountsLoading } = useAllDiscounts(
    {
      ...(effectiveCompanyId ? { company_id: effectiveCompanyId } : {}),
    },
    { enabled: isOpen }
  );

  const products = useMemo(() => extractArray(productsResp, ["products", "items"]), [productsResp]);
  const variants = useMemo(() => extractArray(variantsResp, ["variants", "items"]), [variantsResp]);
  const discounts = useMemo(
    () => extractArray(discountsResp, ["discounts", "items"]),
    [discountsResp]
  );

  const createMutation = useCreateProductDiscount();
  const updateMutation = useUpdateProductDiscount();
  const isSaving = createMutation.isPending || updateMutation.isPending;

  const productOptions = useMemo(
    () =>
      products.map((p) => ({
        value: String(p.id),
        label: p.product_name || p.name || `Product #${p.id}`,
        sub: p.product_code || "",
      })),
    [products]
  );

  const variantOptions = useMemo(
    () => [
      { value: "", label: "Product-Wide (Applies to all variants)" },
      ...variants.map((v) => ({
        value: String(v.id),
        label: v.variant_name || v.name || v.sku || `Variant #${v.id}`,
        sub: [v.sku, v.color_name, v.size_name].filter(Boolean).join(" · "),
      })),
    ],
    [variants]
  );

  const handleField = (field, val) => {
    setForm((prev) => {
      const next = { ...prev, [field]: val };
      if (field === "company_id") {
        next.product_id = "";
        next.variant_id = "";
        next.discount_id = "";
      } else if (field === "product_id") {
        next.variant_id = "";
      }
      return next;
    });
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: "" }));
  };

  const validate = () => {
    const errs = {};
    if (!isEdit && canSelectCompany && !form.company_id) {
      errs.company_id = "Target company is required.";
    }
    if (!isEdit && !form.product_id) {
      errs.product_id = "Select a target product.";
    }
    if (!form.discount_id) {
      errs.discount_id = "Select a discount campaign.";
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
            discount_id: String(form.discount_id),
            is_primary: Boolean(form.is_primary),
            is_active: Boolean(form.is_active),
          },
        });
        toast.success("Product discount mapping updated");
      } else {
        await createMutation.mutateAsync({
          ...(effectiveCompanyId ? { company_id: String(effectiveCompanyId) } : {}),
          product_id: String(form.product_id),
          ...(form.variant_id ? { variant_id: String(form.variant_id) } : { variant_id: null }),
          discount_id: String(form.discount_id),
          is_primary: Boolean(form.is_primary),
          is_active: Boolean(form.is_active),
        });
        toast.success("Discount assigned to product successfully");
      }
      handleClose();
    } catch (err) {
      const msg = getDiscountErrorMessage(
        err,
        `Failed to ${isEdit ? "update" : "assign"} product discount`
      );
      setSubmitError(msg);
      toast.error(msg);
    }
  };

  if (!isRendered) return null;

  return (
    <div className={backdropClasses} onClick={handleClose} role="dialog" aria-modal="true">
      <div
        className={`relative w-full max-w-4xl rounded-3xl bg-base-100 border border-base-300 shadow-2xl overflow-hidden flex flex-col max-h-[92vh] ${cardClasses}`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-base-200 bg-gradient-to-r from-primary/5 via-base-100 to-base-200/30 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-primary/10 text-primary border border-primary/20 flex items-center justify-center shrink-0">
              <Tag className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-black text-base-content">
                {isEdit ? `Edit Mapping #${initialData.id}` : "Assign Discount to Product"}
              </h3>
              <p className="text-xs text-base-content/60">
                {isEdit
                  ? `${initialData.product_name || "Product"} ${
                      initialData.variant_name ? `· ${initialData.variant_name}` : "(Product-Wide)"
                    }`
                  : "Link a promotional campaign at Product-Wide or Variant Override scope."}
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

        {/* Form Body */}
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
                  required
                  error={errors.company_id}
                  label="Company Scope"
                  placeholder="Select company..."
                />
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <FormSelect
                  label="Target Product"
                  required
                  value={form.product_id}
                  options={productOptions}
                  onChange={(val) => handleField("product_id", val)}
                  error={errors.product_id}
                  searchable
                  size="sm"
                  placeholder="Select product..."
                />

                <FormSelect
                  label="Variant Override (Optional)"
                  value={form.variant_id}
                  options={variantOptions}
                  onChange={(val) => handleField("variant_id", val)}
                  disabled={!form.product_id}
                  searchable={variants.length > 5}
                  size="sm"
                  placeholder={
                    form.product_id ? "Product-Wide or choose variant..." : "Select product first"
                  }
                />
              </div>
            </div>
          )}

          <DiscountCampaignPicker
            label="Discount Campaign"
            required
            discounts={discounts}
            value={form.discount_id}
            onChange={(val) => handleField("discount_id", val)}
            error={errors.discount_id}
            loading={discountsLoading}
            placeholder="Search coupons by code, name, or % / ₹ offer..."
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            <label className="flex items-center justify-between gap-2 p-3 rounded-2xl bg-base-200/50 border border-base-200 cursor-pointer">
              <div className="flex items-center gap-2">
                <Star className="w-4 h-4 text-amber-500" />
                <div>
                  <span className="font-semibold text-base-content block">Primary Offer</span>
                  <span className="text-[10px] text-base-content/55">
                    Auto-selected first at POS
                  </span>
                </div>
              </div>
              <input
                type="checkbox"
                checked={form.is_primary}
                onChange={(e) => handleField("is_primary", e.target.checked)}
                className="toggle toggle-warning toggle-sm"
              />
            </label>

            <label className="flex items-center justify-between gap-2 p-3 rounded-2xl bg-base-200/50 border border-base-200 cursor-pointer">
              <div>
                <span className="font-semibold text-base-content block">Active Mapping</span>
                <span className="text-[10px] text-base-content/55">
                  Enabled for checkout
                </span>
              </div>
              <input
                type="checkbox"
                checked={form.is_active}
                onChange={(e) => handleField("is_active", e.target.checked)}
                className="toggle toggle-success toggle-sm"
              />
            </label>
          </div>

          <div className="pt-3 border-t border-base-200 flex items-center justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleClose}
              disabled={isSaving}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="clip-six"
              size="sm"
              icon={isEdit ? Save : Plus}
              loading={isSaving}
            >
              {isEdit ? "Save Changes" : "Assign Discount"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}

