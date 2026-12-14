import React, { useState, useEffect, useMemo, useRef } from "react";
import { useSelector } from "react-redux";
import {
  X,
  Upload,
  ImagePlus,
  Link2,
  Star,
  Trash2,
  AlertCircle,
  ArrowUp,
  ArrowDown,
} from "lucide-react";
import { Button } from "../../../../common/components/ui/buttons/index.js";
import { useModalAnimation } from "../../../../common/hooks/useModalAnimation.js";
import { CompanySelect } from "../../../company/components/index.js";
import FormSelect from "../../products/components/FormSelect.jsx";
import { useProducts } from "../../products/hooks/useProducts.js";
import { useProductVariants } from "../../product-variants/hooks/useProductVariants.js";
import { useUploadImageMutation } from "../hooks/useProductImages.js";
import { formatFileSize, getImageErrorMessage } from "../utils/imageHelper.js";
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

export default function ProductImageUploadModal({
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

  const [mode, setMode] = useState("file"); // "file" | "url"
  const [companyId, setCompanyId] = useState("");
  const [productId, setProductId] = useState("");
  const [variantId, setVariantId] = useState("");
  const [queuedFiles, setQueuedFiles] = useState([]);
  const [primaryIdx, setPrimaryIdx] = useState(0);
  const [externalUrl, setExternalUrl] = useState("");
  const [urlAltText, setUrlAltText] = useState("");
  const [urlIsPrimary, setUrlIsPrimary] = useState(false);
  const [startOrder, setStartOrder] = useState("0");
  const [isDragging, setIsDragging] = useState(false);
  const [uploadProgress, setUploadProgress] = useState({ current: 0, total: 0 });
  const [errorMsg, setErrorMsg] = useState("");

  const fileInputRef = useRef(null);
  const uploadMutation = useUploadImageMutation();

  const clearPreviews = (items) => {
    items.forEach((it) => {
      if (it.previewUrl && it.previewUrl.startsWith("blob:")) {
        URL.revokeObjectURL(it.previewUrl);
      }
    });
  };

  useEffect(() => {
    if (isOpen) {
      setMode("file");
      setCompanyId(String(userCompanyId || defaultCompanyId || ""));
      setProductId(String(defaultProductId || ""));
      setVariantId(String(defaultVariantId || ""));
      setQueuedFiles((prev) => {
        clearPreviews(prev);
        return [];
      });
      setPrimaryIdx(-1);
      setExternalUrl("");
      setUrlAltText("");
      setUrlIsPrimary(false);
      setStartOrder("0");
      setUploadProgress({ current: 0, total: 0 });
      setErrorMsg("");
    }
  }, [isOpen, userCompanyId, defaultCompanyId, defaultProductId, defaultVariantId]);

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
    { enabled: Boolean(isOpen && productId) }
  );

  const products = useMemo(() => extractArray(productsResp, ["products", "items"]), [productsResp]);
  const variants = useMemo(() => extractArray(variantsResp, ["variants", "items"]), [variantsResp]);

  const handleFilesAdded = (fileList) => {
    const picked = Array.from(fileList || []).filter((f) => f.type.startsWith("image/"));
    if (picked.length === 0) {
      setErrorMsg("Please select valid image files (PNG, JPG, WebP, etc.).");
      return;
    }
    setErrorMsg("");
    const mapped = picked.map((f) => ({
      file: f,
      previewUrl: URL.createObjectURL(f),
      alt_text: f.name.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " "),
    }));
    setQueuedFiles((prev) => [...prev, ...mapped]);
  };

  const handleRemoveFile = (idx) => {
    setQueuedFiles((prev) => {
      const removed = prev[idx];
      if (removed?.previewUrl?.startsWith("blob:")) URL.revokeObjectURL(removed.previewUrl);
      return prev.filter((_, i) => i !== idx);
    });
    if (primaryIdx === idx) setPrimaryIdx(-1);
    else if (primaryIdx > idx) setPrimaryIdx((p) => p - 1);
  };

  const handleMoveFile = (idx, dir) => {
    const target = idx + dir;
    if (target < 0 || target >= queuedFiles.length) return;
    setQueuedFiles((prev) => {
      const copy = [...prev];
      const temp = copy[idx];
      copy[idx] = copy[target];
      copy[target] = temp;
      return copy;
    });
    if (primaryIdx === idx) setPrimaryIdx(target);
    else if (primaryIdx === target) setPrimaryIdx(idx);
  };

  const handleProductChange = (val) => {
    setProductId(val);
    setVariantId("");
    const picked = products.find((p) => String(p.id) === String(val));
    if (canSelectCompany && picked?.company_id && !companyId) {
      setCompanyId(String(picked.company_id));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg("");

    const selectedProd = products.find((p) => String(p.id) === String(productId));
    const finalCompanyId = effectiveCompanyId || selectedProd?.company_id || "";

    if (!finalCompanyId) {
      setErrorMsg("Company is required. Please select a company.");
      return;
    }
    if (!productId) {
      setErrorMsg("Product is required.");
      return;
    }

    if (mode === "url") {
      if (!externalUrl.trim()) {
        setErrorMsg("Please enter a valid external image URL.");
        return;
      }
      try {
        await uploadMutation.mutateAsync({
          company_id: Number(finalCompanyId),
          product_id: Number(productId),
          variant_id: variantId ? Number(variantId) : null,
          image_url: externalUrl.trim(),
          alt_text: urlAltText.trim(),
          display_order: Math.max(0, Number(startOrder) || 0),
          is_primary: Boolean(urlIsPrimary),
          is_active: true,
        });
        toast.success("Image URL registered to gallery");
        handleClose();
      } catch (err) {
        const msg = getImageErrorMessage(err, "Failed to register image URL");
        setErrorMsg(msg);
        toast.error(msg);
      }
      return;
    }

    if (queuedFiles.length === 0) {
      setErrorMsg("Add at least one photo to upload.");
      return;
    }

    setUploadProgress({ current: 0, total: queuedFiles.length });
    const baseOrder = Math.max(0, Number(startOrder) || 0);

    try {
      for (let i = 0; i < queuedFiles.length; i++) {
        setUploadProgress({ current: i + 1, total: queuedFiles.length });
        const item = queuedFiles[i];
        await uploadMutation.mutateAsync({
          company_id: Number(finalCompanyId),
          product_id: Number(productId),
          variant_id: variantId ? Number(variantId) : null,
          file: item.file,
          alt_text: item.alt_text,
          display_order: baseOrder + i,
          is_primary: primaryIdx === i,
          is_active: true,
        });
      }
      toast.success(
        `${queuedFiles.length} photo${queuedFiles.length > 1 ? "s" : ""} uploaded to catalog`
      );
      clearPreviews(queuedFiles);
      setQueuedFiles([]);
      handleClose();
    } catch (err) {
      const msg = getImageErrorMessage(err, "Failed during image upload");
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      setUploadProgress({ current: 0, total: 0 });
    }
  };

  if (!isRendered) return null;

  const isUploading = uploadMutation.isPending || uploadProgress.total > 0;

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
              <ImagePlus className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-black text-base-content">Upload Product Media</h3>
              <p className="text-xs text-base-content/60">
                Upload multi-angle product / variant photography or register an external image URL.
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
          {errorMsg && (
            <div className="p-3 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-rose-700 dark:text-rose-300 flex items-center gap-2 font-semibold">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Product / Variant Assignment */}
          <div className="p-4 rounded-2xl bg-base-200/40 border border-base-200 space-y-3">
            {canSelectCompany && (
              <CompanySelect
                value={companyId}
                onChange={(val) => {
                  setCompanyId(val);
                  setProductId("");
                  setVariantId("");
                }}
                required
                label="Company"
              />
            )}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <FormSelect
                label="Target Product"
                required
                value={productId}
                options={products.map((p) => ({
                  value: String(p.id),
                  label: p.product_name || p.name || `Product #${p.id}`,
                  sub: p.product_code || "",
                }))}
                onChange={handleProductChange}
                searchable
                size="sm"
                placeholder="Select product..."
              />
              <FormSelect
                label="Variant / Colorway (Optional)"
                value={variantId}
                options={[
                  { value: "", label: "All / General Product Photo" },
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
                placeholder={productId ? "Optional variant..." : "Select product first"}
              />
            </div>
          </div>

          {/* Mode Toggle Pills */}
          <div className="flex items-center gap-2 p-1 rounded-2xl bg-base-200/70 w-fit">
            <button
              type="button"
              onClick={() => setMode("file")}
              className={`px-3.5 py-1.5 rounded-xl font-bold flex items-center gap-1.5 cursor-pointer transition-all ${
                mode === "file"
                  ? "bg-base-100 text-primary shadow-xs"
                  : "text-base-content/60 hover:text-base-content"
              }`}
            >
              <Upload className="w-3.5 h-3.5" />
              Upload Photos
            </button>
            <button
              type="button"
              onClick={() => setMode("url")}
              className={`px-3.5 py-1.5 rounded-xl font-bold flex items-center gap-1.5 cursor-pointer transition-all ${
                mode === "url"
                  ? "bg-base-100 text-primary shadow-xs"
                  : "text-base-content/60 hover:text-base-content"
              }`}
            >
              <Link2 className="w-3.5 h-3.5" />
              Image URL
            </button>
          </div>

          {mode === "file" ? (
            <div className="space-y-3">
              {/* Dropzone */}
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setIsDragging(false);
                  handleFilesAdded(e.dataTransfer.files);
                }}
                onClick={() => fileInputRef.current?.click()}
                className={`p-6 rounded-2xl border-2 border-dashed transition-all cursor-pointer flex flex-col items-center justify-center text-center gap-2 ${
                  isDragging
                    ? "border-primary bg-primary/10"
                    : "border-base-300 hover:border-primary/60 bg-base-200/30"
                }`}
              >
                <div className="w-11 h-11 rounded-2xl bg-primary/10 text-primary flex items-center justify-center">
                  <Upload className="w-5 h-5" />
                </div>
                <p className="font-bold text-base-content">
                  Drop photos here or <span className="text-primary underline">browse files</span>
                </p>
                <p className="text-[11px] text-base-content/50">
                  PNG, JPG, WebP supported · Uploaded with sequential display order
                </p>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  multiple
                  className="hidden"
                  onChange={(e) => {
                    handleFilesAdded(e.target.files);
                    e.target.value = "";
                  }}
                />
              </div>

              {/* Queued Files List */}
              {queuedFiles.length > 0 && (
                <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                  {queuedFiles.map((item, idx) => (
                    <div
                      key={`${item.file.name}-${idx}`}
                      className="p-2.5 rounded-2xl bg-base-200/50 border border-base-200 flex items-center gap-3"
                    >
                      <img
                        src={item.previewUrl}
                        alt={item.alt_text || "Preview"}
                        className="w-12 h-12 rounded-xl object-cover border border-base-300 shrink-0"
                      />
                      <div className="flex-1 min-w-0 space-y-1">
                        <input
                          type="text"
                          value={item.alt_text}
                          onChange={(e) =>
                            setQueuedFiles((prev) =>
                              prev.map((q, i) => (i === idx ? { ...q, alt_text: e.target.value } : q))
                            )
                          }
                          placeholder="Alt text caption..."
                          className="input input-xs input-bordered w-full rounded-lg"
                        />
                        <p className="text-[10px] font-mono text-base-content/50 truncate">
                          #{Number(startOrder || 0) + idx} · {item.file.name} ({formatFileSize(item.file.size)})
                        </p>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <div className="tooltip tooltip-top" data-tip="Set as Cover Photo">
                          <button
                            type="button"
                            onClick={() => setPrimaryIdx(primaryIdx === idx ? -1 : idx)}
                            className={`p-1.5 rounded-lg cursor-pointer transition-colors ${
                              primaryIdx === idx
                                ? "text-amber-500 bg-amber-500/15"
                                : "text-base-content/40 hover:text-amber-500 hover:bg-base-100"
                            }`}
                          >
                            <Star
                              className={`w-3.5 h-3.5 ${primaryIdx === idx ? "fill-amber-500" : ""}`}
                            />
                          </button>
                        </div>
                        <div className="tooltip tooltip-top" data-tip="Move Up">
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => handleMoveFile(idx, -1)}
                            className="p-1.5 rounded-lg text-base-content/50 hover:bg-base-100 disabled:opacity-30 cursor-pointer"
                          >
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <div className="tooltip tooltip-top" data-tip="Move Down">
                          <button
                            type="button"
                            disabled={idx === queuedFiles.length - 1}
                            onClick={() => handleMoveFile(idx, 1)}
                            className="p-1.5 rounded-lg text-base-content/50 hover:bg-base-100 disabled:opacity-30 cursor-pointer"
                          >
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <div className="tooltip tooltip-left tooltip-error" data-tip="Remove">
                          <button
                            type="button"
                            onClick={() => handleRemoveFile(idx)}
                            className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-500/10 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-3">
              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-base-content/70">
                  Image URL <span className="text-error">*</span>
                </label>
                <input
                  type="url"
                  value={externalUrl}
                  onChange={(e) => setExternalUrl(e.target.value)}
                  placeholder="https://cdn.example.com/saree-front.webp"
                  className="input input-sm input-bordered w-full rounded-xl font-mono"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-base-content/70">Alt Text</label>
                <input
                  type="text"
                  maxLength={255}
                  value={urlAltText}
                  onChange={(e) => setUrlAltText(e.target.value)}
                  placeholder="e.g., Festive Kanjivaram front drape"
                  className="input input-sm input-bordered w-full rounded-xl"
                />
              </div>
              <label className="flex items-center justify-between p-3 rounded-2xl bg-base-200/50 border border-base-200 cursor-pointer">
                <div className="flex items-center gap-2">
                  <Star className="w-4 h-4 text-amber-500" />
                  <span className="font-semibold">Set as Cover Photo</span>
                </div>
                <input
                  type="checkbox"
                  checked={urlIsPrimary}
                  onChange={(e) => setUrlIsPrimary(e.target.checked)}
                  className="toggle toggle-warning toggle-sm"
                />
              </label>
            </div>
          )}

          {/* Starting Display Order */}
          <div className="flex items-center justify-between gap-4 pt-1">
            <label className="text-[11px] font-semibold text-base-content/70">
              Starting Display Order
            </label>
            <input
              type="number"
              min="0"
              value={startOrder}
              onChange={(e) => setStartOrder(e.target.value)}
              className="input input-sm input-bordered w-28 rounded-xl font-mono text-left tabular-nums"
            />
          </div>

          {uploadProgress.total > 0 && (
            <div className="p-3 rounded-2xl bg-primary/5 border border-primary/20 space-y-1.5">
              <div className="flex justify-between text-[11px] font-bold text-primary">
                <span>Uploading photo {uploadProgress.current} of {uploadProgress.total}...</span>
                <span>{Math.round((uploadProgress.current / uploadProgress.total) * 100)}%</span>
              </div>
              <progress
                className="progress progress-primary w-full"
                value={uploadProgress.current}
                max={uploadProgress.total}
              />
            </div>
          )}

          {/* Footer */}
          <div className="pt-3 border-t border-base-200 flex items-center justify-end gap-2">
            <Button type="button" variant="outline" size="sm" onClick={handleClose} disabled={isUploading}>
              Cancel
            </Button>
            <Button
              type="submit"
              variant="clip-six"
              size="sm"
              icon={Upload}
              loading={isUploading}
            >
              {mode === "url"
                ? "Register Image URL"
                : `Upload ${queuedFiles.length || ""} Photo${queuedFiles.length === 1 ? "" : "s"}`}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
