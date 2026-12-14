import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ScanBarcode,
  Sparkles,
  Plus,
  Edit2,
  Trash2,
  Star,
  CheckCircle2,
  X,
  Search,
  AlertCircle,
  Lock,
  RefreshCw,
  Printer,
} from "lucide-react";
import { ROUTES } from "../../../../constants/routes.js";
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
  useUpdateBarcode,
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
  const navigate = useNavigate();
  const [copiedKey, setCopiedKey] = useState(null);
  const [customModalOpen, setCustomModalOpen] = useState(false);
  const [editingBarcode, setEditingBarcode] = useState(null);
  const [customForm, setCustomForm] = useState({
    barcode: "",
    barcode_type: "INTERNAL",
    is_primary: true,
    regenerate_backend: false,
  });
  const [scanTestCode, setScanTestCode] = useState("");
  const [scanTestResult, setScanTestResult] = useState(null);

  const primaryBarcode = barcodes.find((b) => b.is_primary) || barcodes[0] || null;
  const visibleBarcodes = primaryBarcode ? [primaryBarcode] : [];
  const legacyExtraBarcodes = primaryBarcode
    ? barcodes.filter((b) => b.id !== primaryBarcode.id)
    : [];

  const { isRendered, handleClose, backdropClasses, cardClasses } = useModalAnimation(
    customModalOpen,
    () => {
      setCustomModalOpen(false);
      setEditingBarcode(null);
    }
  );

  const autoGenMutation = useAutoGenerateBarcode();
  const createMutation = useCreateBarcode();
  const updateMutation = useUpdateBarcode();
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
    if (barcodes.length > 0) {
      toast.info("This variant already has its unique barcode. One barcode per variant is enforced.");
      return;
    }
    try {
      const res = await autoGenMutation.mutateAsync({
        company_id: Number(variant.company_id),
        product_id: Number(variant.product_id),
        variant_id: Number(variant.id),
        barcode_type: "INTERNAL",
        is_primary: true,
      });
      const created = res?.data || res;
      toast.success(`Backend auto-generated GS1 barcode: ${created?.barcode}`);
      onRefresh?.();
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to generate automatic barcode.");
    }
  };

  const openEditBarcodeModal = (bc) => {
    setEditingBarcode(bc);
    setCustomForm({
      barcode: bc?.barcode || "",
      barcode_type: bc?.barcode_type || "INTERNAL",
      is_primary: bc?.is_primary !== false,
      regenerate_backend: false,
    });
    setCustomModalOpen(true);
  };

  const openCreateBarcodeModal = () => {
    if (barcodes.length > 0) {
      openEditBarcodeModal(primaryBarcode);
      return;
    }
    setEditingBarcode(null);
    setCustomForm({
      barcode: "",
      barcode_type: "EAN13",
      is_primary: true,
      regenerate_backend: false,
    });
    setCustomModalOpen(true);
  };

  const isInternalFormat = (customForm.barcode_type || "INTERNAL") === "INTERNAL";
  const willAutoGenerate =
    (!editingBarcode && isInternalFormat) ||
    Boolean(customForm.regenerate_backend) ||
    (Boolean(editingBarcode) && isInternalFormat && editingBarcode.barcode_type !== "INTERNAL");

  const handleCreateCustom = async (e) => {
    e.preventDefault();
    try {
      const fmt = customForm.barcode_type || "INTERNAL";
      const code = customForm.barcode?.trim() || "";
      if (editingBarcode?.id) {
        if (willAutoGenerate) {
          const res = await autoGenMutation.mutateAsync({
            company_id: Number(variant.company_id),
            product_id: Number(variant.product_id),
            variant_id: Number(variant.id),
            ...(editingBarcode.variant_item_id
              ? { variant_item_id: Number(editingBarcode.variant_item_id) }
              : {}),
            barcode_type: "INTERNAL",
            is_primary: Boolean(customForm.is_primary),
          });
          const created = res?.data || res;
          if (created?.id && Number(created.id) !== Number(editingBarcode.id)) {
            await deleteMutation.mutateAsync(editingBarcode.id);
          }
          toast.success(`Backend generated new GS1 barcode: ${created?.barcode || ""}`);
        } else if (fmt === "INTERNAL") {
          await updateMutation.mutateAsync({
            id: editingBarcode.id,
            data: {
              barcode: editingBarcode.barcode,
              barcode_type: "INTERNAL",
              is_primary: Boolean(customForm.is_primary),
            },
          });
          toast.success("Variant barcode settings updated.");
        } else {
          if (!code) {
            toast.error("Enter a barcode value for this manufacturer/custom format.");
            return;
          }
          await updateMutation.mutateAsync({
            id: editingBarcode.id,
            data: {
              barcode: code,
              barcode_type: fmt,
              is_primary: Boolean(customForm.is_primary),
            },
          });
          toast.success(`Updated variant barcode to ${code}.`);
        }
      } else {
        if (barcodes.length > 0) {
          toast.error("This variant already has a barcode. Only one barcode per variant is allowed.");
          return;
        }
        if (fmt === "INTERNAL") {
          const res = await autoGenMutation.mutateAsync({
            company_id: Number(variant.company_id),
            product_id: Number(variant.product_id),
            variant_id: Number(variant.id),
            barcode_type: "INTERNAL",
            is_primary: Boolean(customForm.is_primary),
          });
          const created = res?.data || res;
          toast.success(`Backend auto-generated GS1 barcode ${created?.barcode}.`);
        } else {
          if (!code) {
            toast.error("Enter a manufacturer/custom barcode or select INTERNAL (Auto).");
            return;
          }
          const res = await createMutation.mutateAsync({
            company_id: Number(variant.company_id),
            product_id: Number(variant.product_id),
            variant_id: Number(variant.id),
            barcode: code,
            auto_generate: false,
            barcode_type: fmt,
            is_primary: Boolean(customForm.is_primary),
            is_active: true,
          });
          const created = res?.data || res;
          toast.success(`Registered barcode ${created?.barcode}.`);
        }
      }
      setCustomModalOpen(false);
      setEditingBarcode(null);
      setCustomForm({
        barcode: "",
        barcode_type: "INTERNAL",
        is_primary: true,
        regenerate_backend: false,
      });
      onRefresh?.();
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to save barcode.");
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
      {/* Header & Single-Barcode-Per-Variant Rule */}
      <div className="p-4 sm:p-5 rounded-2xl border border-emerald-500/25 bg-emerald-500/5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
            <Sparkles className="w-4 h-4" />
            <span>Single Variant Barcode (1 Barcode Per Variant)</span>
          </div>
          <p className="text-xs text-base-content/75 max-w-xl">
            Each variant maintains strictly <strong>1 unique POS barcode</strong> (`890...` GS1 India auto-generated or manufacturer EAN/UPC).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {!primaryBarcode ? (
            <>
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
                onClick={openCreateBarcodeModal}
              >
                Add Manufacturer EAN
              </Button>
            </>
          ) : (
            <>
              <Button
                variant="clip-six"
                size="sm"
                icon={Printer}
                onClick={() =>
                  navigate(
                    `${ROUTES.PRINT_LABELS}?variant_id=${variant.id}&barcode=${encodeURIComponent(
                      primaryBarcode.barcode
                    )}`
                  )
                }
              >
                Print Labels
              </Button>
              <Button
                variant="outline"
                size="sm"
                icon={Edit2}
                onClick={() => openEditBarcodeModal(primaryBarcode)}
              >
                Edit / Replace Barcode
              </Button>
            </>
          )}
        </div>
      </div>

      {/* Barcodes SVG Cards Grid */}
      {visibleBarcodes.length === 0 ? (
        <div className="p-12 text-center rounded-2xl border border-base-300 bg-base-200/30">
          <ScanBarcode className="w-9 h-9 text-base-content/30 mx-auto mb-2" />
          <h4 className="text-sm font-bold text-base-content">No barcode assigned yet</h4>
          <p className="text-xs text-base-content/60 mt-1 mb-4">
            Click "Auto-Generate Barcode" above to issue this variant&apos;s unique GS1-13 POS scanner code.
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
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {visibleBarcodes.map((bc) => (
              <div
                key={bc.id}
                className="rounded-2xl border border-primary/40 bg-primary/5 p-4 space-y-3 transition-all"
              >
                <BarcodePreviewBadge
                  barcode={bc.barcode}
                  barcodeType={bc.barcode_type}
                  isPrimary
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
                    <div className="tooltip tooltip-top" data-tip="Edit Barcode">
                      <button
                        type="button"
                        onClick={() => openEditBarcodeModal(bc)}
                        className="p-1.5 rounded-lg text-base-content/55 hover:text-primary hover:bg-primary/10 cursor-pointer"
                        aria-label="Edit Barcode"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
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

          {legacyExtraBarcodes.length > 0 && (
            <div className="rounded-2xl border border-amber-500/30 bg-amber-500/5 p-3.5 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="text-amber-800 dark:text-amber-200 font-medium">
                {legacyExtraBarcodes.length} extra duplicate barcode record(s) found on this variant:{" "}
                <span className="font-mono font-bold">
                  {legacyExtraBarcodes.map((b) => b.barcode).join(", ")}
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                {legacyExtraBarcodes.map((extra) => (
                  <button
                    key={extra.id}
                    type="button"
                    onClick={() => handleDelete(extra.id)}
                    className="px-2.5 py-1 rounded-lg bg-rose-500/10 text-rose-600 font-bold hover:bg-rose-500/20 cursor-pointer inline-flex items-center gap-1"
                  >
                    <Trash2 className="w-3 h-3" />
                    Remove {extra.barcode}
                  </button>
                ))}
              </div>
            </div>
          )}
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
              <h3 className="text-base font-extrabold text-base-content">
                {editingBarcode ? "Edit Variant Barcode" : "Register Custom / EAN Barcode"}
              </h3>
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
                <label className="text-xs font-bold text-base-content/75">Barcode Format</label>
                <select
                  value={customForm.barcode_type}
                  onChange={(e) => {
                    const nextFmt = e.target.value;
                    setCustomForm((p) => {
                      const switchingFromInternal =
                        p.barcode_type === "INTERNAL" && nextFmt !== "INTERNAL";
                      const switchingToInternal =
                        nextFmt === "INTERNAL" && editingBarcode?.barcode_type !== "INTERNAL";
                      return {
                        ...p,
                        barcode_type: nextFmt,
                        barcode:
                          switchingFromInternal &&
                          editingBarcode?.barcode_type === "INTERNAL" &&
                          p.barcode === editingBarcode.barcode
                            ? ""
                            : nextFmt === "INTERNAL" && editingBarcode?.barcode_type === "INTERNAL"
                            ? editingBarcode.barcode || ""
                            : p.barcode,
                        regenerate_backend: Boolean(editingBarcode) && switchingToInternal,
                      };
                    });
                  }}
                  className="select select-sm select-bordered w-full rounded-xl text-xs"
                >
                  {BARCODE_TYPE_OPTIONS.map((b) => (
                    <option key={b.value} value={b.value}>
                      {b.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-xs font-bold text-base-content/75">
                    Barcode Value {!isInternalFormat && <span className="text-rose-500">*</span>}
                  </label>
                  {isInternalFormat && editingBarcode && (
                    editingBarcode.barcode_type === "INTERNAL" ? (
                      <button
                        type="button"
                        onClick={() =>
                          setCustomForm((p) => ({
                            ...p,
                            regenerate_backend: !p.regenerate_backend,
                          }))
                        }
                        className="inline-flex items-center gap-1 text-[11px] font-bold text-primary hover:underline cursor-pointer"
                      >
                        <RefreshCw className="w-3 h-3" />
                        {customForm.regenerate_backend ? "Keep Current Code" : "Generate New Code"}
                      </button>
                    ) : (
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-700 dark:text-emerald-300">
                        Backend Auto-Gen
                      </span>
                    )
                  )}
                </div>

                {isInternalFormat ? (
                  <>
                    <div className="w-full px-3.5 py-2.5 rounded-xl border border-base-300 bg-base-200/55 text-xs font-mono font-bold flex items-center justify-between gap-2 select-none">
                      {willAutoGenerate ? (
                        <span className="text-emerald-700 dark:text-emerald-300 font-sans font-semibold flex items-center gap-1.5">
                          <Sparkles className="w-3.5 h-3.5 shrink-0" />
                          Auto-generated by backend (GS1 EAN-13)
                        </span>
                      ) : (
                        <span className="text-primary">{editingBarcode?.barcode || "—"}</span>
                      )}
                      <Lock className="w-3.5 h-3.5 text-base-content/45 shrink-0" />
                    </div>
                    <p className="text-[11px] text-base-content/55">
                      {willAutoGenerate
                        ? "Server generates a unique collision-free GS1 India (890...) barcode on save."
                        : "Locked to backend-generated GS1 code. Click 'Generate New Code' to replace it."}
                    </p>
                  </>
                ) : (
                  <input
                    type="text"
                    required
                    value={customForm.barcode}
                    onChange={(e) => setCustomForm((p) => ({ ...p, barcode: e.target.value }))}
                    placeholder="Scan or enter manufacturer EAN-13 / UPC barcode"
                    className="w-full px-3.5 py-2 text-xs rounded-xl bg-base-200/50 border border-base-300 font-mono focus:outline-none focus:border-primary"
                  />
                )}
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
                  loading={
                    createMutation.isPending ||
                    updateMutation.isPending ||
                    autoGenMutation.isPending ||
                    deleteMutation.isPending
                  }
                >
                  {willAutoGenerate
                    ? editingBarcode
                      ? "Regenerate & Save"
                      : "Auto-Generate & Save"
                    : editingBarcode
                    ? "Update Barcode"
                    : "Save Barcode"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
