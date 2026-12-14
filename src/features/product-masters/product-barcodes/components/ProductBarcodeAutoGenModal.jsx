import React, { useState, useEffect, useMemo } from "react";
import { useSelector } from "react-redux";
import { X, Wand2, AlertCircle, Star } from "lucide-react";
import { Button } from "../../../../common/components/ui/buttons/index.js";
import { useModalAnimation } from "../../../../common/hooks/useModalAnimation.js";
import { CompanySelect } from "../../../company/components/index.js";
import FormSelect from "../../products/components/FormSelect.jsx";
import { useProducts } from "../../products/hooks/useProducts.js";
import { useProductVariants } from "../../product-variants/hooks/useProductVariants.js";
import {
  useProductBarcodesList,
  useAutoGenerateBarcodeMutation,
} from "../hooks/useProductBarcodes.js";
import { BARCODE_TYPE_OPTIONS, getBarcodeErrorMessage } from "../utils/barcodeHelper.js";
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

export default function ProductBarcodeAutoGenModal({
  isOpen = false,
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

  const [companyId, setCompanyId] = useState("");
  const [productId, setProductId] = useState("");
  const [variantId, setVariantId] = useState("");
  const [barcodeType, setBarcodeType] = useState("INTERNAL");
  const [isPrimary, setIsPrimary] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    if (isOpen) {
      setCompanyId(String(userCompanyId || defaultCompanyId || ""));
      setProductId("");
      setVariantId("");
      setBarcodeType("INTERNAL");
      setIsPrimary(true);
      setErrorMsg("");
    }
  }, [isOpen, userCompanyId, defaultCompanyId]);

  const effectiveCompanyId = canSelectCompany ? companyId : userCompanyId;

  const { data: productsResp } = useProducts(
    { limit: 100, ...(effectiveCompanyId ? { company_id: effectiveCompanyId } : {}) },
    { enabled: isOpen }
  );
  const { data: variantsResp } = useProductVariants(
    {
      limit: 100,
      ...(effectiveCompanyId ? { company_id: effectiveCompanyId } : {}),
      ...(productId ? { product_id: productId } : {}),
    },
    { enabled: isOpen }
  );

  const products = useMemo(() => extractArray(productsResp, ["products", "items"]), [productsResp]);
  const variants = useMemo(() => extractArray(variantsResp, ["variants", "items"]), [variantsResp]);

  const { data: existingBcResp } = useProductBarcodesList(
    { variant_id: variantId, limit: 5 },
    { enabled: Boolean(isOpen && variantId) }
  );
  const existingBarcodes = useMemo(
    () => extractArray(existingBcResp, ["barcodes", "items"]),
    [existingBcResp]
  );
  const existingVariantBarcode =
    existingBarcodes.find((b) => b.is_primary) || existingBarcodes[0] || null;

  const autoGenMutation = useAutoGenerateBarcodeMutation();

  const handleGenerate = async (e) => {
    e.preventDefault();
    if (!variantId) {
      setErrorMsg("Select a variant SKU to generate a barcode.");
      return;
    }
    if (existingVariantBarcode) {
      setErrorMsg(
        `Variant already has barcode "${existingVariantBarcode.barcode}". Only one barcode per variant is allowed.`
      );
      return;
    }
    setErrorMsg("");
    try {
      const resp = await autoGenMutation.mutateAsync({
        ...(effectiveCompanyId ? { company_id: Number(effectiveCompanyId) } : {}),
        ...(productId ? { product_id: Number(productId) } : {}),
        variant_id: Number(variantId),
        barcode_type: barcodeType || "INTERNAL",
        is_primary: Boolean(isPrimary),
      });
      const created = resp?.data || resp;
      toast.success(`Generated barcode ${created?.barcode || ""}`);
      handleClose();
    } catch (err) {
      const msg = getBarcodeErrorMessage(err, "Auto-generation failed");
      setErrorMsg(msg);
      toast.error(msg);
    }
  };

  if (!isRendered) return null;

  return (
    <div className={backdropClasses} onClick={handleClose} role="dialog" aria-modal="true">
      <div
        className={`relative w-full max-w-md rounded-3xl bg-base-100 border border-base-300 shadow-2xl overflow-hidden flex flex-col max-h-[92vh] ${cardClasses}`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-base-200 bg-gradient-to-r from-indigo-500/10 via-base-100 to-base-200/30 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-indigo-500/10 text-indigo-600 border border-indigo-500/20 flex items-center justify-center shrink-0">
              <Wand2 className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-black text-base-content">Auto-Generate Barcode</h3>
              <p className="text-xs text-base-content/60">
                Instantly mint a unique GS1 / Internal code for any variant.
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

        <form onSubmit={handleGenerate} className="p-6 space-y-4 overflow-y-auto text-xs">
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
              label="Company"
              placeholder="Infer from Variant"
            />
          )}

          <FormSelect
            label="Filter by Product"
            value={productId}
            options={[
              { value: "", label: "All Products" },
              ...products.map((p) => ({
                value: String(p.id),
                label: p.product_name || p.name || `Product #${p.id}`,
                sub: p.product_code || "",
              })),
            ]}
            onChange={(val) => {
              setProductId(val);
              setVariantId("");
            }}
            searchable
            size="sm"
          />

          <FormSelect
            label="Target Variant"
            required
            value={variantId}
            options={variants.map((v) => ({
              value: String(v.id),
              label: v.variant_name || v.name || v.sku || `Variant #${v.id}`,
              sub: [
                v.sku,
                v.color_name,
                v.primary_barcode ? `Has barcode: ${v.primary_barcode}` : null,
              ]
                .filter(Boolean)
                .join(" · "),
            }))}
            onChange={(val) => {
              setVariantId(val);
              setErrorMsg("");
              const picked = variants.find((v) => String(v.id) === String(val));
              if (picked?.product_id && !productId) setProductId(String(picked.product_id));
            }}
            searchable
            size="sm"
            placeholder="Select variant SKU..."
          />

          {existingVariantBarcode && (
            <div className="p-3 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-800 dark:text-amber-200 text-[11px] font-semibold">
              This variant already has barcode{" "}
              <span className="font-mono font-bold">{existingVariantBarcode.barcode}</span>. Only one barcode per variant is allowed.
            </div>
          )}

          <FormSelect
            label="Barcode Format"
            value={barcodeType}
            options={BARCODE_TYPE_OPTIONS}
            onChange={(val) => setBarcodeType(val || "INTERNAL")}
            searchable={false}
            size="sm"
          />

          <label className="flex items-center justify-between gap-2 p-3 rounded-2xl bg-base-200/50 border border-base-200 cursor-pointer">
            <div className="flex items-center gap-2">
              <Star className="w-4 h-4 text-amber-500" />
              <span className="font-semibold text-base-content">Promote as Primary POS Label</span>
            </div>
            <input
              type="checkbox"
              checked={isPrimary}
              onChange={(e) => setIsPrimary(e.target.checked)}
              className="toggle toggle-warning toggle-sm"
            />
          </label>

          <div className="pt-3 border-t border-base-200 flex items-center justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleClose}
              disabled={autoGenMutation.isPending}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="clip-six"
              size="sm"
              icon={Wand2}
              loading={autoGenMutation.isPending}
              disabled={Boolean(existingVariantBarcode)}
            >
              Generate Now
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
