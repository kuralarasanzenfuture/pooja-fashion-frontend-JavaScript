import React, { useState, useMemo, useEffect } from "react";
import { X, Calculator, CheckCircle2, AlertCircle, Search } from "lucide-react";
import { Button } from "../../../../common/components/ui/buttons/index.js";
import { useModalAnimation } from "../../../../common/hooks/useModalAnimation.js";
import FormSelect from "../../products/components/FormSelect.jsx";
import { useProducts } from "../../products/hooks/useProducts.js";
import { useProductVariants, useVariantItems } from "../../product-variants/hooks/useProductVariants.js";
import { useResolveCurrentPrice } from "../hooks/useProductPricesMaster.js";
import {
  PRICE_TYPE_OPTIONS,
  PRICE_TYPE_STYLES,
  formatCurrency,
  formatDateTimeDisplay,
  fromLocalDateTimeInput,
  getPriceErrorMessage,
} from "../utils/priceHelper.js";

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

/**
 * ProductPriceResolverModal
 * Tests GET /api/product-master/product-prices/current (live POS price resolution).
 */
export default function ProductPriceResolverModal({ isOpen = false, onClose }) {
  const { isRendered, handleClose, backdropClasses, cardClasses } = useModalAnimation(
    isOpen,
    onClose
  );

  const [productId, setProductId] = useState("");
  const [variantId, setVariantId] = useState("");
  const [variantItemId, setVariantItemId] = useState("");
  const [priceType, setPriceType] = useState("RETAIL");
  const [asOfLocal, setAsOfLocal] = useState("");
  const [resolved, setResolved] = useState(null);
  const [errorMsg, setErrorMsg] = useState("");

  const { data: productsResp } = useProducts({ limit: 100 }, { enabled: isOpen });
  const { data: variantsResp } = useProductVariants(
    { limit: 100, ...(productId ? { product_id: productId } : {}) },
    { enabled: isOpen }
  );
  const { data: itemsResp } = useVariantItems(variantId, {
    enabled: Boolean(isOpen && variantId),
  });

  const resolveMutation = useResolveCurrentPrice();

  const products = useMemo(() => extractArray(productsResp, ["products", "items"]), [productsResp]);
  const variants = useMemo(() => extractArray(variantsResp, ["variants", "items"]), [variantsResp]);
  const items = useMemo(() => extractArray(itemsResp, ["items"]), [itemsResp]);

  useEffect(() => {
    if (isOpen) {
      setResolved(null);
      setErrorMsg("");
    }
  }, [isOpen]);

  const handleResolve = async (e) => {
    e?.preventDefault();
    if (!variantId && !variantItemId) {
      setErrorMsg("Please select a product variant to resolve active checkout price.");
      return;
    }
    setErrorMsg("");
    try {
      const asOfIso = fromLocalDateTimeInput(asOfLocal);
      const resp = await resolveMutation.mutateAsync({
        ...(variantId ? { variant_id: variantId } : {}),
        ...(variantItemId ? { variant_item_id: variantItemId } : {}),
        price_type: priceType,
        ...(asOfIso ? { as_of: asOfIso } : {}),
      });
      setResolved(resp?.data !== undefined ? resp.data : resp);
    } catch (err) {
      setErrorMsg(getPriceErrorMessage(err, "Failed to resolve active price"));
      setResolved(null);
    }
  };

  if (!isRendered) return null;

  return (
    <div className={backdropClasses} onClick={handleClose} role="dialog" aria-modal="true">
      <div
        className={`relative w-full max-w-xl rounded-3xl bg-base-100 border border-base-300 shadow-2xl overflow-hidden flex flex-col max-h-[92vh] ${cardClasses}`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-base-200 bg-gradient-to-r from-base-200/50 via-base-100 to-base-200/30 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-primary/10 text-primary border border-primary/20 flex items-center justify-center">
              <Calculator className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-black text-base-content">POS Active Price Resolver</h3>
              <p className="text-[11px] text-base-content/60">
                Simulate real-time billing counter price resolution by tier, SKU & timestamp
              </p>
            </div>
          </div>

          <div className="tooltip tooltip-left" data-tip="Close">
            <button
              type="button"
              onClick={handleClose}
              className="p-1.5 rounded-xl text-base-content/40 hover:text-base-content hover:bg-base-200 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <form onSubmit={handleResolve} className="p-6 overflow-y-auto space-y-4">
          <FormSelect
            label="Filter by Product (Optional)"
            value={productId}
            placeholder="All products..."
            options={products.map((p) => ({
              value: String(p.id),
              label: p.product_name || p.productName,
              sub: p.product_code || p.productCode,
            }))}
            onChange={(val) => {
              setProductId(val);
              setVariantId("");
              setVariantItemId("");
              setResolved(null);
            }}
            searchable
          />

          <FormSelect
            label="Product Variant *"
            required
            value={variantId}
            placeholder="Choose variant..."
            options={variants.map((v) => ({
              value: String(v.id),
              label: `${v.product_name ? `${v.product_name} — ` : ""}${v.variant_name || v.color_name || `Variant #${v.id}`}`,
              sub: v.sku || v.variant_code || "",
            }))}
            onChange={(val) => {
              setVariantId(val);
              setVariantItemId("");
              setResolved(null);
            }}
            searchable
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <FormSelect
              label="Size / Unit SKU (Optional)"
              value={variantItemId}
              placeholder="Default Variant Price"
              options={items.map((it) => ({
                value: String(it.id),
                label: `${it.sku}${it.size?.name ? ` (${it.size.name})` : ""}`,
                sub: it.unit?.name || "",
              }))}
              onChange={(val) => {
                setVariantItemId(val);
                setResolved(null);
              }}
              searchable
              disabled={!variantId}
            />

            <FormSelect
              label="Price Tier"
              value={priceType}
              options={PRICE_TYPE_OPTIONS.map((t) => ({ value: t.value, label: t.label }))}
              onChange={(val) => {
                setPriceType(val || "RETAIL");
                setResolved(null);
              }}
              required
            />
          </div>

          <div>
            <label className="text-xs font-bold text-base-content/75 block mb-1">
              Resolve As-Of Timestamp (Optional)
            </label>
            <input
              type="datetime-local"
              value={asOfLocal}
              onChange={(e) => setAsOfLocal(e.target.value)}
              className="w-full px-3.5 py-2 rounded-xl bg-base-200/50 border border-base-300 font-mono text-xs focus:outline-none focus:border-primary"
            />
          </div>

          {errorMsg && (
            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-xs text-rose-600 font-semibold flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {resolved === null && resolveMutation.isSuccess && (
            <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/25 text-xs text-amber-700 dark:text-amber-300 font-semibold flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>No active price tier matches this variant and date window.</span>
            </div>
          )}

          {resolved && (
            <div className="p-4 rounded-2xl bg-primary/5 border border-primary/20 space-y-3 text-xs">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 font-extrabold text-primary">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                  Resolved POS Checkout Price (#{resolved.id})
                </span>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                    PRICE_TYPE_STYLES[resolved.price_type] || "bg-base-200"
                  }`}
                >
                  {resolved.price_type}
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2 font-mono">
                <div className="p-2.5 rounded-xl bg-base-100 border border-primary/25">
                  <span className="text-[10px] font-sans text-primary font-bold block">Selling</span>
                  <span className="text-base font-black text-primary">
                    {formatCurrency(resolved.selling_price, resolved.currency_code)}
                  </span>
                </div>
                <div className="p-2.5 rounded-xl bg-base-100 border border-base-200">
                  <span className="text-[10px] font-sans text-base-content/50 block">MRP</span>
                  <span className="text-sm font-bold text-base-content">
                    {formatCurrency(resolved.mrp, resolved.currency_code)}
                  </span>
                </div>
                <div className="p-2.5 rounded-xl bg-base-100 border border-base-200">
                  <span className="text-[10px] font-sans text-base-content/50 block">Min Floor</span>
                  <span className="text-sm font-bold text-base-content">
                    {formatCurrency(resolved.min_selling_price, resolved.currency_code)}
                  </span>
                </div>
              </div>

              <p className="text-[11px] text-base-content/60 font-mono">
                Effective: {formatDateTimeDisplay(resolved.effective_from)} →{" "}
                {resolved.effective_to ? formatDateTimeDisplay(resolved.effective_to) : "Open-ended"}
              </p>
            </div>
          )}

          <div className="pt-2 flex justify-end gap-2">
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
              Resolve Active Price
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
