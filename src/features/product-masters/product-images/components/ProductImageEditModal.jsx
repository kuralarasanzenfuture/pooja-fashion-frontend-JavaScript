import React, { useState, useEffect } from "react";
import { X, Save, AlertCircle, Star, Image as ImageIcon } from "lucide-react";
import { Button } from "../../../../common/components/ui/buttons/index.js";
import { useModalAnimation } from "../../../../common/hooks/useModalAnimation.js";
import { useUpdateImageMutation } from "../hooks/useProductImages.js";
import {
  normalizeVariantImageUrl,
  formatFileSize,
  formatDimensions,
  getImageErrorMessage,
} from "../utils/imageHelper.js";
import { toast } from "../../../../common/components/toast/index.js";

export default function ProductImageEditModal({
  isOpen = false,
  image = null,
  onClose,
}) {
  const { isRendered, handleClose, backdropClasses, cardClasses } = useModalAnimation(
    isOpen,
    onClose
  );

  const [altText, setAltText] = useState("");
  const [displayOrder, setDisplayOrder] = useState("0");
  const [isPrimary, setIsPrimary] = useState(false);
  const [isActive, setIsActive] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    if (isOpen && image) {
      setAltText(image.alt_text || "");
      setDisplayOrder(String(image.display_order ?? 0));
      setIsPrimary(Boolean(image.is_primary));
      setIsActive(image.is_active !== false);
      setErrorMsg("");
    }
  }, [isOpen, image]);

  const updateMutation = useUpdateImageMutation();

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!image?.id) return;
    setErrorMsg("");
    try {
      await updateMutation.mutateAsync({
        id: image.id,
        data: {
          alt_text: altText.trim() || null,
          display_order: Math.max(0, Number(displayOrder) || 0),
          is_primary: Boolean(isPrimary),
          is_active: Boolean(isActive),
        },
      });
      toast.success("Image metadata updated");
      handleClose();
    } catch (err) {
      const msg = getImageErrorMessage(err, "Failed to update image details");
      setErrorMsg(msg);
      toast.error(msg);
    }
  };

  if (!isRendered || !image) return null;

  const src = normalizeVariantImageUrl(image.image_url);

  return (
    <div className={backdropClasses} onClick={handleClose} role="dialog" aria-modal="true">
      <div
        className={`relative w-full max-w-md rounded-3xl bg-base-100 border border-base-300 shadow-2xl overflow-hidden flex flex-col max-h-[92vh] ${cardClasses}`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-base-200 bg-gradient-to-r from-primary/5 via-base-100 to-base-200/30 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-primary/10 text-primary border border-primary/20 flex items-center justify-center shrink-0">
              <ImageIcon className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-black text-base-content">Edit Photo #{image.id}</h3>
              <p className="text-xs text-base-content/60 truncate max-w-[230px]">
                {image.product?.name || `Product #${image.product_id}`}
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

        <form onSubmit={handleSubmit} className="p-6 space-y-4 overflow-y-auto text-xs">
          {errorMsg && (
            <div className="p-3 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-rose-700 dark:text-rose-300 flex items-center gap-2 font-semibold">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          <div className="flex items-center gap-3 p-3 rounded-2xl bg-base-200/50 border border-base-200">
            <div className="w-20 h-20 rounded-xl bg-base-100 border border-base-300 overflow-hidden flex items-center justify-center shrink-0">
              {src ? (
                <img
                  src={src}
                  alt={image.alt_text || "Preview"}
                  className="w-full h-full object-cover"
                />
              ) : (
                <ImageIcon className="w-6 h-6 text-base-content/30" />
              )}
            </div>
            <div className="min-w-0 space-y-1 text-[11px]">
              <p className="font-bold text-base-content truncate">
                {image.original_file_name || "Hosted Image URL"}
              </p>
              <p className="font-mono text-base-content/60">
                {formatDimensions(image.width, image.height)} · {formatFileSize(image.file_size)}
              </p>
              {image.variant?.name && (
                <span className="inline-block px-2 py-0.5 rounded-full text-[10px] font-semibold bg-base-100 border border-base-300">
                  Variant: {image.variant.name}
                </span>
              )}
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-[11px] font-semibold text-base-content/70">
              Alt Text / Caption
            </label>
            <input
              type="text"
              maxLength={255}
              value={altText}
              onChange={(e) => setAltText(e.target.value)}
              placeholder="e.g., Front drape silk saree studio shot"
              className="input input-sm input-bordered w-full rounded-xl"
            />
          </div>

          <div className="space-y-1">
            <label className="text-[11px] font-semibold text-base-content/70">
              Display Order (0 = first)
            </label>
            <input
              type="number"
              min="0"
              value={displayOrder}
              onChange={(e) => setDisplayOrder(e.target.value)}
              className="input input-sm input-bordered w-full rounded-xl font-mono"
            />
          </div>

          <div className="grid grid-cols-2 gap-3 pt-1">
            <label className="flex items-center justify-between gap-2 p-3 rounded-2xl bg-base-200/50 border border-base-200 cursor-pointer">
              <div className="flex items-center gap-1.5">
                <Star className="w-4 h-4 text-amber-500" />
                <span className="font-semibold">Cover Photo</span>
              </div>
              <input
                type="checkbox"
                checked={isPrimary}
                onChange={(e) => setIsPrimary(e.target.checked)}
                className="toggle toggle-warning toggle-sm"
              />
            </label>

            <label className="flex items-center justify-between gap-2 p-3 rounded-2xl bg-base-200/50 border border-base-200 cursor-pointer">
              <span className="font-semibold">Active</span>
              <input
                type="checkbox"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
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
              disabled={updateMutation.isPending}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="clip-six"
              size="sm"
              icon={Save}
              loading={updateMutation.isPending}
            >
              Save Photo
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
