import React from "react";
import { AlertTriangle, Trash2, X, Image as ImageIcon } from "lucide-react";
import { Button } from "../../../../common/components/ui/buttons/index.js";
import { useModalAnimation } from "../../../../common/hooks/useModalAnimation.js";
import { normalizeVariantImageUrl, formatFileSize } from "../utils/imageHelper.js";

export default function ProductImageDeleteModal({
  isOpen = false,
  image = null,
  onClose,
  onConfirm,
  isDeleting = false,
}) {
  const { isRendered, handleClose, backdropClasses, cardClasses } = useModalAnimation(
    isOpen,
    onClose
  );

  if (!isRendered || !image) return null;

  const src = normalizeVariantImageUrl(image.image_url);

  return (
    <div className={backdropClasses} onClick={handleClose} role="dialog" aria-modal="true">
      <div
        className={`relative w-full max-w-md rounded-3xl bg-base-100 border border-base-300 shadow-2xl overflow-hidden flex flex-col ${cardClasses}`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-5 border-b border-base-200 bg-rose-500/5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-rose-500/10 text-rose-600 border border-rose-500/20 flex items-center justify-center shrink-0">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-base font-black text-base-content">Delete Product Image</h3>
              <p className="text-xs text-base-content/60">Permanently remove image #{image.id}</p>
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

        <div className="p-6 space-y-4 text-xs">
          <p className="text-base-content/80 leading-relaxed">
            This will remove the image from the catalog gallery and delete its stored file from disk.
          </p>

          <div className="p-3.5 rounded-2xl bg-base-200/50 border border-base-200 flex items-center gap-3">
            <div className="w-16 h-16 rounded-xl bg-base-100 border border-base-300 overflow-hidden flex items-center justify-center shrink-0">
              {src ? (
                <img
                  src={src}
                  alt={image.alt_text || "Product photo"}
                  className="w-full h-full object-cover"
                />
              ) : (
                <ImageIcon className="w-6 h-6 text-base-content/30" />
              )}
            </div>
            <div className="min-w-0 flex-1 space-y-1">
              <p className="font-bold text-base-content truncate">
                {image.product?.name || `Product #${image.product_id || "—"}`}
              </p>
              <p className="text-base-content/60 truncate">
                {image.variant?.name || (image.variant_id ? `Variant #${image.variant_id}` : "Product-wide photo")}
              </p>
              <p className="text-[10px] font-mono text-base-content/50 truncate">
                {image.original_file_name || "External URL"}
                {image.file_size ? ` · ${formatFileSize(image.file_size)}` : ""}
              </p>
            </div>
          </div>
        </div>

        <div className="px-6 py-4 bg-base-200/60 border-t border-base-200 flex items-center justify-end gap-2">
          <Button type="button" variant="outline" size="sm" onClick={handleClose} disabled={isDeleting}>
            Cancel
          </Button>
          <Button
            type="button"
            variant="clip-four"
            size="sm"
            icon={Trash2}
            loading={isDeleting}
            onClick={() => onConfirm?.(image.id)}
          >
            Delete Image
          </Button>
        </div>
      </div>
    </div>
  );
}
