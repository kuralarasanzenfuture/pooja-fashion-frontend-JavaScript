import React, { useState } from "react";
import {
  ScanBarcode,
  Sparkles,
  Plus,
  Trash2,
  Star,
  CheckCircle2,
  X,
  Search,
  AlertCircle,
} from "lucide-react";
import { Button } from "../../../../common/components/ui/buttons/index.js";
import { useModalAnimation } from "../../../../common/hooks/useModalAnimation.js";
import { toast } from "../../../../common/components/toast/index.js";
import BarcodePreviewBadge from "./BarcodePreviewBadge.jsx";
import {
  BARCODE_TYPE_OPTIONS,
  formatCurrency,
  printBarcodeTag,
} from "../utils/variantHelper.js";
import {
  useAutoGenerateBarcode,
  useCreateBarcode,
  useSetPrimaryBarcode,
  useUpdateBarcodeStatus,
  useDeleteBarcode,
  useScanBarcodeLookup,
} from "../hooks/useProductVariants.js";

/**
 * Automatic GS1 Barcode Management & Live POS Checkout Scan Verification Panel.
 */
export default function VariantBarcodesPanel({
  variant,
  barcodes = [],
  onRefresh,
}) {
  const [copiedKey, setCopiedKey] = useState(null);
  const [customModalOpen, setCustomModalOpen] = useState(false);
  const [customForm, setCustomForm] = useState({
    barcode: "",
    barcode_type: "EAN13",
    is_primary: true,
  });
  const [scanTestCode, setScanTestCode] = useState("");
  const [scanTestResult, setScanTestResult] = useState(null);

  const { isRendered, handleClose, backdropClasses, cardClasses } = useModalAnimation(
    customModalOpen,
    () => setCustomModalOpen(false)
  );

  const autoGenMutation = useAutoGenerateBarcode();
  const createMutation = useCreateBarcode();
  const setPrimaryMutation = useSetPrimaryBarcode();
  const statusMutation = useUpdateBarcodeStatus();
  const deleteMutation = useDeleteBarcode();
  const scanLookupMutation = useScanBarcodeLookup();

  const handleCopy = (val, key) => {
    navigator.clipboard?.writeText(val);
    setCopiedKey(key);
    toast.success(`Copied ${val}`);
    setTimeout(() => setCopiedKey((p) => (p === key ? null : p)), 1500);
  };

  const handleOneClickAutoGenerate = async () => {
    try {
      const res = await autoGenMutation.mutateAsync({
        company_id: Number(variant.company_id),
        product_id: Number(variant.product_id),
        variant_id: Number(variant.id),
        barcode_type: "INTERNAL",
        is_primary: barcodes.length === 0,
      });
      const created = res?.data || res;
      toast.success(`Backend auto-generated GS1 barcode: ${created?.barcode}`);
      onRefresh?.();
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to generate automatic barcode.");
    }
  };

  const handleCreateCustom = async (e) => {
    e.preventDefault();
    try {
      const code = customForm.barcode?.trim() || undefined;
      const res = await createMutation.mutateAsync({
        company_id: Number(variant.company_id),
        product_id: Number(variant.product_id),
        variant_id: Number(variant.id),
        barcode: code,
        auto_generate: !code,
        barcode_type: customForm.barcode_type || "INTERNAL",
        is_primary: Boolean(customForm.is_primary),
        is_active: true,
      });
      const created = res?.data || res;
      toast.success(
        code
          ? `Registered barcode ${created?.barcode}.`
          : `Backend auto-generated GS1 barcode ${created?.barcode}.`
      );
      setCustomModalOpen(false);
      setCustomForm({ barcode: "", barcode_type: "EAN13", is_primary: false });
      onRefresh?.();
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to register barcode.");
    }
  };

  const handleSetPrimary = async (id) => {
    try {
      await setPrimaryMutation.mutateAsync(id);
      toast.success("Primary POS barcode updated.");
      onRefresh?.();
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to set primary barcode.");
    }
  };

  const handleToggleStatus = async (bc) => {
    try {
      await statusMutation.mutateAsync({ id: bc.id, is_active: !bc.is_active });
      toast.success(`Barcode ${!bc.is_active ? "activated" : "deactivated"}.`);
      onRefresh?.();
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to toggle barcode status.");
    }
  };

  const handleDelete = async (id) => {
    try {
      await deleteMutation.mutateAsync(id);
      toast.success("Barcode removed.");
      onRefresh?.();
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to delete barcode.");
    }
  };

  const handleTestScan = async (e, explicitCode = null) => {
    e?.preventDefault();
    const target = (explicitCode || scanTestCode).trim();
    if (!target) return;
    setScanTestCode(target);
    setScanTestResult(null);
    try {
      const res = await scanLookupMutation.mutateAsync({
        companyId: variant.company_id,
        barcode: target,
      });
      setScanTestResult({ ok: true, payload: res?.data || res });
    } catch (err) {
      setScanTestResult({
        ok: false,
        error: err?.response?.data?.message || `Barcode "${target}" not active or not found.`,
      });
    }
  };

  return (
    <div className="space-y-6">
      {/* Header & Auto-Gen CTA */}
      <div className="p-4 sm:p-5 rounded-2xl border border-emerald-500/25 bg-emerald-500/5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
            <Sparkles className="w-4 h-4" />
            <span>Automatic Backend GS1-13 Barcode Engine</span>
          </div>
          <p className="text-xs text-base-content/75 max-w-xl">
            Pooja Fashion backend automatically generates collision-free 13-digit GS1 India (`890...`) barcodes with Modulo-10 check digits. You can also register brand-printed EAN/UPC labels.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Button
            variant="clip-six"
            size="sm"
            icon={Sparkles}
            loading={autoGenMutation.isPending}
            onClick={handleOneClickAutoGenerate}
          >
            Auto-Generate Barcode
          </Button>
          <Button
            variant="outline"
            size="sm"
            icon={Plus}
            onClick={() => setCustomModalOpen(true)}
          >
            Add Manufacturer EAN
          </Button>
        </div>
      </div>

      {/* Barcodes SVG Cards Grid */}
      {barcodes.length === 0 ? (
        <div className="p-12 text-center rounded-2xl border border-base-300 bg-base-200/30">
          <ScanBarcode className="w-9 h-9 text-base-content/30 mx-auto mb-2" />
          <h4 className="text-sm font-bold text-base-content">No barcodes registered yet</h4>
          <p className="text-xs text-base-content/60 mt-1 mb-4">
            Click "Auto-Generate Barcode" above to let the backend issue a verified GS1-13 scanner code immediately.
          </p>
          <Button
            variant="clip-six"
            size="sm"
            icon={Sparkles}
            loading={autoGenMutation.isPending}
            onClick={handleOneClickAutoGenerate}
          >
            Generate GS1 Barcode Now
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {barcodes.map((bc) => (
            <div
              key={bc.id}
              className={`rounded-2xl border p-4 space-y-3 transition-all ${
                bc.is_primary
                  ? "border-primary/40 bg-primary/5"
                  : "border-base-300 bg-base-100"
              }`}
            >
              <BarcodePreviewBadge
                barcode={bc.barcode}
                barcodeType={bc.barcode_type}
                isPrimary={bc.is_primary}
                copiedKey={copiedKey}
                copyId={`vbc-${bc.id}`}
                onCopy={handleCopy}
                onPrint={() =>
                  printBarcodeTag({
                    barcode: bc.barcode,
                    barcodeType: bc.barcode_type,
                    sku: variant.sku || variant.variant_code,
                    productName: variant.product?.name || variant.product_name,
                    variantName: variant.variant_name,
                    sizeName: variant.size_name || "",
                    mrp: variant.active_mrp,
                    sellingPrice: variant.active_retail_price,
                  })
                }
                size="lg"
              />

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleToggleStatus(bc)}
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold border cursor-pointer ${
                      bc.is_active
                        ? "bg-emerald-500/10 text-emerald-700 border-emerald-500/25"
                        : "bg-base-200 text-base-content/50 border-base-300"
                    }`}
                  >
                    {bc.is_active ? "Active" : "Inactive"}
                  </button>
                  {!bc.is_primary && (
                    <button
                      type="button"
                      onClick={() => handleSetPrimary(bc.id)}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-base-200 hover:bg-primary/10 text-base-content/75 hover:text-primary cursor-pointer"
                    >
                      <Star className="w-2.5 h-2.5" />
                      Set Primary
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => handleTestScan(null, bc.barcode)}
                    className="px-2 py-1 rounded-lg text-[10px] font-bold text-primary hover:bg-primary/10 cursor-pointer"
                  >
                    Test Scan
                  </button>
                  <div className="tooltip tooltip-left tooltip-error" data-tip="Delete Barcode">
                    <button
                      type="button"
                      onClick={() => handleDelete(bc.id)}
                      className="p-1.5 rounded-lg text-base-content/45 hover:text-rose-600 hover:bg-rose-500/10 cursor-pointer"
                      aria-label="Delete Barcode"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Live POS Scan Verification Tester */}
      <div className="rounded-2xl border border-base-300 bg-base-200/35 p-4 space-y-3">
        <div className="flex items-center gap-2 text-xs font-extrabold text-base-content">
          <Search className="w-4 h-4 text-primary" />
          <span>Verify Live POS Checkout Scan Resolution</span>
        </div>
        <form onSubmit={handleTestScan} className="flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            value={scanTestCode}
            onChange={(e) => setScanTestCode(e.target.value)}
            placeholder="Scan or click 'Test Scan' on any barcode above..."
            className="flex-1 px-3.5 py-2 text-xs rounded-xl bg-base-100 border border-base-300 font-mono focus:outline-none focus:border-primary"
          />
          <Button type="submit" variant="outline" size="sm" loading={scanLookupMutation.isPending}>
            Verify POS Lookup
          </Button>
        </form>

        {scanTestResult && (
          <div
            className={`p-3 rounded-xl border text-xs ${
              scanTestResult.ok
                ? "bg-emerald-500/10 border-emerald-500/25 text-emerald-800 dark:text-emerald-200"
                : "bg-rose-500/10 border-rose-500/25 text-rose-700 dark:text-rose-300"
            }`}
          >
            {scanTestResult.ok ? (
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 font-bold">
                  <CheckCircle2 className="w-4 h-4" />
                  Verified: Resolves to {scanTestResult.payload?.variant?.name} (SKU:{" "}
                  {scanTestResult.payload?.variant?.sku})
                </span>
                {variant.active_retail_price != null && (
                  <span className="font-mono font-extrabold">
                    POS Retail Rate: {formatCurrency(variant.active_retail_price)}
                  </span>
                )}
              </div>
            ) : (
              <div className="flex items-center gap-1.5 font-semibold">
                <AlertCircle className="w-4 h-4" />
                <span>{scanTestResult.error}</span>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Add Manufacturer Barcode Modal */}
      {isRendered && (
        <div
          className={backdropClasses}
          onClick={handleClose}
          role="dialog"
          aria-modal="true"
        >
          <div
            className={`w-full max-w-md rounded-3xl bg-base-100 border border-base-300 shadow-2xl overflow-hidden ${cardClasses}`}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-base-200 flex items-center justify-between">
              <h3 className="text-base font-extrabold text-base-content">Register Custom / EAN Barcode</h3>
              <div className="tooltip tooltip-left" data-tip="Close">
                <button
                  type="button"
                  onClick={handleClose}
                  className="p-1.5 rounded-xl text-base-content/40 hover:text-base-content hover:bg-base-200 cursor-pointer"
                  aria-label="Close"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            <form onSubmit={handleCreateCustom} className="p-6 space-y-4">
              <div className="space-y-1">
                <label className="text-xs font-bold text-base-content/75">
                  Barcode String (optional — blank auto-generates GS1)
                </label>
                <input
                  type="text"
                  value={customForm.barcode}
                  onChange={(e) => setCustomForm((p) => ({ ...p, barcode: e.target.value }))}
                  placeholder="Scan manufacturer EAN-13 / UPC or leave blank"
                  className="w-full px-3.5 py-2 text-xs rounded-xl bg-base-200/50 border border-base-300 font-mono focus:outline-none focus:border-primary"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-bold text-base-content/75">Barcode Format</label>
                <select
                  value={customForm.barcode_type}
                  onChange={(e) => setCustomForm((p) => ({ ...p, barcode_type: e.target.value }))}
                  className="select select-sm select-bordered w-full rounded-xl text-xs"
                >
                  {BARCODE_TYPE_OPTIONS.map((b) => (
                    <option key={b.value} value={b.value}>
                      {b.label}
                    </option>
                  ))}
                </select>
              </div>
              <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
                <input
                  type="checkbox"
                  checked={customForm.is_primary}
                  onChange={(e) => setCustomForm((p) => ({ ...p, is_primary: e.target.checked }))}
                  className="checkbox checkbox-primary checkbox-xs"
                />
                <span>Set as Primary POS Label for this Variant</span>
              </label>

              <div className="pt-2 flex justify-end gap-2">
                <Button variant="ghost" size="sm" onClick={handleClose}>
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="clip-six"
                  size="sm"
                  loading={createMutation.isPending}
                >
                  Save Barcode
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
