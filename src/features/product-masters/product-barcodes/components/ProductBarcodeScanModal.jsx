import React, { useState, useEffect, useRef } from "react";
import { useSelector } from "react-redux";
import { X, ScanLine, Search, Printer, CheckCircle2, AlertCircle, Package } from "lucide-react";
import { Button } from "../../../../common/components/ui/buttons/index.js";
import { useModalAnimation } from "../../../../common/hooks/useModalAnimation.js";
import { CompanySelect } from "../../../company/components/index.js";
import BarcodePreviewBadge from "../../product-variants/components/BarcodePreviewBadge.jsx";
import { useScanBarcodeMutation } from "../hooks/useProductBarcodes.js";
import { printBarcodeTag, getBarcodeErrorMessage } from "../utils/barcodeHelper.js";

export default function ProductBarcodeScanModal({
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
  const [codeInput, setCodeInput] = useState("");
  const [scannedResult, setScannedResult] = useState(null);
  const [scanError, setScanError] = useState("");
  const [copiedKey, setCopiedKey] = useState(null);
  const inputRef = useRef(null);

  const scanMutation = useScanBarcodeMutation();

  useEffect(() => {
    if (isOpen) {
      setCompanyId(String(userCompanyId || defaultCompanyId || ""));
      setCodeInput("");
      setScannedResult(null);
      setScanError("");
      setTimeout(() => inputRef.current?.focus(), 120);
    }
  }, [isOpen, userCompanyId, defaultCompanyId]);

  const handleScan = async (e) => {
    e?.preventDefault();
    const targetCompany = canSelectCompany ? companyId : userCompanyId;
    if (!targetCompany) {
      setScanError("Please select a company before scanning a POS barcode.");
      return;
    }
    if (!codeInput.trim()) {
      setScanError("Enter or scan a barcode value.");
      return;
    }
    setScanError("");
    try {
      const resp = await scanMutation.mutateAsync({
        companyId: targetCompany,
        barcode: codeInput.trim(),
      });
      setScannedResult(resp?.data !== undefined ? resp.data : resp);
    } catch (err) {
      setScannedResult(null);
      setScanError(getBarcodeErrorMessage(err, "No matching active barcode found in this company"));
    }
  };

  const handleCopy = async (text, key) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1500);
    } catch {
      // ignore
    }
  };

  if (!isRendered) return null;

  return (
    <div className={backdropClasses} onClick={handleClose} role="dialog" aria-modal="true">
      <div
        className={`relative w-full max-w-lg rounded-3xl bg-base-100 border border-base-300 shadow-2xl overflow-hidden flex flex-col max-h-[92vh] ${cardClasses}`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-base-200 bg-gradient-to-r from-primary/5 via-base-100 to-base-200/30 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-primary/10 text-primary border border-primary/20 flex items-center justify-center shrink-0">
              <ScanLine className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-black text-base-content">POS Barcode Scanner Test</h3>
              <p className="text-xs text-base-content/60">
                Test live checkout resolution via <span className="font-mono">/scan/:companyId/:barcode</span>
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

        {/* Form & Output */}
        <div className="p-6 space-y-4 overflow-y-auto text-xs">
          <form onSubmit={handleScan} className="space-y-3">
            {canSelectCompany && (
              <CompanySelect
                value={companyId}
                onChange={setCompanyId}
                required
                label="Store / Company"
                placeholder="Select store company..."
              />
            )}

            <div className="space-y-1">
              <label className="text-[11px] font-bold uppercase tracking-wider text-base-content/60">
                Scan or Enter Barcode <span className="text-error">*</span>
              </label>
              <div className="flex items-center gap-2">
                <input
                  ref={inputRef}
                  type="text"
                  value={codeInput}
                  onChange={(e) => setCodeInput(e.target.value)}
                  placeholder="Scan handheld barcode or paste 890..."
                  className="input input-sm input-bordered w-full rounded-xl font-mono"
                />
                <Button
                  type="submit"
                  variant="clip-six"
                  size="sm"
                  icon={Search}
                  loading={scanMutation.isPending}
                >
                  Scan
                </Button>
              </div>
            </div>
          </form>

          {scanError && (
            <div className="p-3.5 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-rose-700 dark:text-rose-300 flex items-center gap-2 font-semibold">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{scanError}</span>
            </div>
          )}

          {scannedResult && (
            <div className="p-4 rounded-2xl bg-emerald-500/5 border border-emerald-500/20 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-300 font-bold">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>POS Match Resolved</span>
                </div>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-base-100 border border-base-300">
                  {scannedResult.barcode_type}
                </span>
              </div>

              <BarcodePreviewBadge
                barcode={scannedResult.barcode}
                barcodeType={scannedResult.barcode_type}
                isPrimary={scannedResult.is_primary}
                size="lg"
                copiedKey={copiedKey}
                copyId="scan-preview"
                onCopy={handleCopy}
                onPrint={() =>
                  printBarcodeTag({
                    barcode: scannedResult.barcode,
                    barcodeType: scannedResult.barcode_type,
                    sku: scannedResult.variant?.sku || "",
                    productName: scannedResult.product?.name || "",
                    variantName: scannedResult.variant?.name || "",
                    sizeName: scannedResult.variant?.size?.name || "",
                  })
                }
              />

              <div className="p-3.5 rounded-2xl bg-base-100 border border-base-200 space-y-2">
                <div className="flex items-center gap-2">
                  <Package className="w-4 h-4 text-primary shrink-0" />
                  <span className="font-extrabold text-sm text-base-content">
                    {scannedResult.product?.name || `Product #${scannedResult.product_id}`}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2 text-[11px] pt-1">
                  <div>
                    <span className="text-base-content/50 block">Variant</span>
                    <span className="font-semibold text-base-content">
                      {scannedResult.variant?.name || `Variant #${scannedResult.variant_id}`}
                    </span>
                  </div>
                  <div>
                    <span className="text-base-content/50 block">SKU</span>
                    <span className="font-mono font-bold text-primary">
                      {scannedResult.variant?.sku || "—"}
                    </span>
                  </div>
                  {scannedResult.variant?.size?.name && (
                    <div>
                      <span className="text-base-content/50 block">Size</span>
                      <span className="font-semibold">{scannedResult.variant.size.name}</span>
                    </div>
                  )}
                  {scannedResult.variant?.color?.name && (
                    <div>
                      <span className="text-base-content/50 block">Color</span>
                      <span className="inline-flex items-center gap-1.5 font-semibold">
                        {scannedResult.variant.color.hex_code && (
                          <span
                            className="w-2.5 h-2.5 rounded-full border border-base-300"
                            style={{ backgroundColor: scannedResult.variant.color.hex_code }}
                          />
                        )}
                        {scannedResult.variant.color.name}
                      </span>
                    </div>
                  )}
                </div>
              </div>

              <div className="flex justify-end">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  icon={Printer}
                  onClick={() =>
                    printBarcodeTag({
                      barcode: scannedResult.barcode,
                      barcodeType: scannedResult.barcode_type,
                      sku: scannedResult.variant?.sku || "",
                      productName: scannedResult.product?.name || "",
                      variantName: scannedResult.variant?.name || "",
                      sizeName: scannedResult.variant?.size?.name || "",
                    })
                  }
                >
                  Print Hang-Tag
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
