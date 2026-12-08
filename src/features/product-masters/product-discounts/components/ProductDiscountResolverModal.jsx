import React, { useState, useEffect, useMemo } from "react";
import { useSelector } from "react-redux";
import { X, Calculator, CheckCircle2, AlertCircle, Search } from "lucide-react";
import { Button } from "../../../../common/components/ui/buttons/index.js";
import { useModalAnimation } from "../../../../common/hooks/useModalAnimation.js";
import { CompanySelect } from "../../../company/components/index.js";
import FormSelect from "../../products/components/FormSelect.jsx";
import { useProducts } from "../../products/hooks/useProducts.js";
import { useProductVariants } from "../../product-variants/hooks/useProductVariants.js";
import { useResolveProductDiscount } from "../hooks/useProductDiscounts.js";
import {
  formatCurrency,
  formatDiscountValue,
  fromLocalDateTimeInput,
  getDiscountErrorMessage,
} from "../utils/productDiscountHelper.js";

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

export default function ProductDiscountResolverModal({
  isOpen = false,
  defaultCompanyId = "",
  defaultProductId = "",
  defaultVariantId = "",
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

  const [companyId, setCompanyId] = useState("");
  const [productId, setProductId] = useState("");
  const [variantId, setVariantId] = useState("");
  const [amount, setAmount] = useState("2500");
  const [quantity, setQuantity] = useState("1");
  const [asOfLocal, setAsOfLocal] = useState("");
  const [resolved, setResolved] = useState(null);
  const [searchedEmpty, setSearchedEmpty] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    if (isOpen) {
      setCompanyId(String(userCompanyId || defaultCompanyId || ""));
      setProductId(String(defaultProductId || ""));
      setVariantId(String(defaultVariantId || ""));
      setResolved(null);
      setSearchedEmpty(false);
      setErrorMsg("");
    }
  }, [isOpen, userCompanyId, defaultCompanyId, defaultProductId, defaultVariantId]);

  const effectiveCompanyId = canSelectCompany ? companyId : userCompanyId;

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
      ...(productId ? { product_id: productId } : {}),
    },
    { enabled: Boolean(isOpen && productId) }
  );

  const products = useMemo(() => extractArray(productsResp, ["products", "items"]), [productsResp]);
  const variants = useMemo(() => extractArray(variantsResp, ["variants", "items"]), [variantsResp]);

  const resolveMutation = useResolveProductDiscount();

  const handleResolve = async (e) => {
    e.preventDefault();
    if (!productId) {
      setErrorMsg("Please select a product to resolve its effective checkout discount.");
      return;
    }
    setErrorMsg("");
    setSearchedEmpty(false);

    try {
      const asOfIso = fromLocalDateTimeInput(asOfLocal);
      const resp = await resolveMutation.mutateAsync({
        ...(effectiveCompanyId ? { company_id: String(effectiveCompanyId) } : {}),
        product_id: String(productId),
        ...(variantId ? { variant_id: String(variantId) } : {}),
        ...(amount !== "" && Number(amount) > 0 ? { amount: Number(amount) } : {}),
        quantity: Math.max(1, Number(quantity) || 1),
        ...(asOfIso ? { as_of: asOfIso } : {}),
      });
      const data = resp?.data !== undefined ? resp.data : resp;
      setResolved(data);
      if (!data) setSearchedEmpty(true);
    } catch (err) {
      setResolved(null);
      setErrorMsg(getDiscountErrorMessage(err, "Failed to resolve effective product discount"));
    }
  };

  if (!isRendered) return null;

  return (
    <div className={backdropClasses} onClick={handleClose} role="dialog" aria-modal="true">
      <div
        className={`relative w-full max-w-3xl rounded-3xl bg-base-100 border border-base-300 shadow-2xl overflow-hidden flex flex-col max-h-[92vh] ${cardClasses}`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-base-200 bg-gradient-to-r from-primary/5 via-base-100 to-base-200/30 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-primary/10 text-primary border border-primary/20 flex items-center justify-center shrink-0">
              <Calculator className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-black text-base-content">POS Discount Resolver</h3>
              <p className="text-xs text-base-content/60">
                Verify winning Variant-Override vs Product-Wide rule via{" "}
                <span className="font-mono">/resolve</span>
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

        <form onSubmit={handleResolve} className="p-6 space-y-4 overflow-y-auto text-xs">
          {errorMsg && (
            <div className="p-3 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-rose-700 dark:text-rose-300 flex items-center gap-2 font-semibold">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {canSelectCompany && (
            <CompanySelect
              value={companyId}
              onChange={(val) => {
                setCompanyId(val);
                setProductId("");
                setVariantId("");
              }}
              label="Store / Company"
              placeholder="Select company..."
            />
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <FormSelect
              label="Product"
              required
              value={productId}
              options={products.map((p) => ({
                value: String(p.id),
                label: p.product_name || p.name || `Product #${p.id}`,
                sub: p.product_code || "",
              }))}
              onChange={(val) => {
                setProductId(val);
                setVariantId("");
              }}
              searchable
              size="sm"
              placeholder="Select product..."
            />

            <FormSelect
              label="Variant (Optional)"
              value={variantId}
              options={[
                { value: "", label: "None (Test Product-Wide fallback)" },
                ...variants.map((v) => ({
                  value: String(v.id),
                  label: v.variant_name || v.name || v.sku || `Variant #${v.id}`,
                  sub: [v.sku, v.color_name].filter(Boolean).join(" · "),
                })),
              ]}
              onChange={setVariantId}
              disabled={!productId}
              searchable={variants.length > 5}
              size="sm"
              placeholder="Optional variant..."
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-base-content/70">
                Bill Amount (₹)
              </label>
              <input
                type="number"
                step="0.01"
                min="1"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="input input-sm input-bordered w-full rounded-xl font-mono"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-base-content/70">Quantity</label>
              <input
                type="number"
                min="1"
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                className="input input-sm input-bordered w-full rounded-xl font-mono"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-base-content/70">As Of Time</label>
              <input
                type="datetime-local"
                value={asOfLocal}
                onChange={(e) => setAsOfLocal(e.target.value)}
                className="input input-sm input-bordered w-full rounded-xl"
              />
            </div>
          </div>

          {searchedEmpty && !resolved && (
            <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-amber-800 dark:text-amber-300 font-semibold text-center">
              No active promotional discount is currently assigned to this product / variant window.
            </div>
          )}

          {resolved && (
            <div className="p-4 rounded-2xl bg-emerald-500/5 border border-emerald-500/20 space-y-3">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-300 font-bold">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>
                    {resolved.variant_id
                      ? "Variant-Specific Override Matched"
                      : "Product-Wide Rule Matched"}
                  </span>
                </div>
                <span className="font-mono font-black px-2.5 py-0.5 rounded-full bg-primary/10 text-primary border border-primary/20">
                  {resolved.discount_code} (
                  {formatDiscountValue(resolved.discount_type, resolved.discount_value)})
                </span>
              </div>

              <div className="text-[11px] text-base-content/70">
                <strong className="text-base-content">{resolved.discount_name}</strong> · Priority P
                {resolved.priority ?? 0} {resolved.is_primary ? "· Primary" : ""}
              </div>

              {resolved.is_applicable === false && resolved.reason_inapplicable && (
                <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-800 dark:text-amber-300 font-semibold">
                  Not Applicable: {resolved.reason_inapplicable}
                </div>
              )}

              {resolved.final_amount !== null && resolved.final_amount !== undefined && (
                <div className="grid grid-cols-3 gap-2 pt-1 font-mono">
                  <div className="p-2.5 rounded-xl bg-base-100 border border-base-200">
                    <span className="text-[9px] font-sans uppercase text-base-content/50 block">
                      Original
                    </span>
                    <span className="font-bold text-base-content">
                      {formatCurrency(resolved.original_amount)}
                    </span>
                  </div>
                  <div className="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20">
                    <span className="text-[9px] font-sans uppercase text-emerald-700 block">
                      Discount ({resolved.savings_percentage ?? 0}%)
                    </span>
                    <span className="font-black text-emerald-700 dark:text-emerald-300">
                      -{formatCurrency(resolved.applied_discount)}
                    </span>
                  </div>
                  <div className="p-2.5 rounded-xl bg-primary/10 border border-primary/20">
                    <span className="text-[9px] font-sans uppercase text-primary block">
                      Final Payable
                    </span>
                    <span className="font-black text-primary">
                      {formatCurrency(resolved.final_amount)}
                    </span>
                  </div>
                </div>
              )}
            </div>
          )}

          <div className="pt-2 border-t border-base-200 flex justify-end gap-2">
            <Button type="button" variant="outline" size="sm" onClick={handleClose}>
              Close
            </Button>
            <Button
              type="submit"
              variant="clip-six"
              size="sm"
              icon={Search}
              loading={resolveMutation.isPending}
            >
              Resolve Discount
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}

