import React from "react";
import { AlertTriangle, Trash2, X } from "lucide-react";
import { Button } from "../../../../common/components/ui/buttons/index.js";
import { useModalAnimation } from "../../../../common/hooks/useModalAnimation.js";
import VariantThumb from "./VariantThumb.jsx";
import { formatVariantName } from "../utils/variantHelper.js";

/**
 * Variant Delete Confirmation Modal
 * Uses variant="clip-four" destructive confirmation button.
 */
export default function VariantDeleteModal({
  isOpen = false,
  onClose,
  variant = null,
  onConfirm,
  isDeleting = false,
}) {
  const { isRendered, handleClose, backdropClasses, cardClasses } = useModalAnimation(
    isOpen && Boolean(variant),
    onClose
  );

  if (!isRendered || !variant) return null;

  const name = formatVariantName(variant.variant_name || variant.sku || `Variant #${variant.id}`);
  const code = variant.sku || variant.variant_code || "";
  const productName = variant.product?.name || variant.product_name;
  const priceCount = Number(variant.price_count || 0);

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center p-4 ${backdropClasses}`}
      onClick={handleClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-variant-title"
    >
      <div
        className={`w-full max-w-md rounded-3xl bg-base-100 border border-base-300 shadow-2xl overflow-hidden ${cardClasses}`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 pt-6 pb-2">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-rose-500/10 text-rose-600 flex items-center justify-center shrink-0">
              <Trash2 className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 id="delete-variant-title" className="text-base font-bold text-base-content">
                  Delete Variant?
                </h3>
                <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-rose-100 text-rose-700 dark:bg-rose-950/50 dark:text-rose-400">
                  Destructive
                </span>
              </div>
              <p className="text-xs text-base-content/60 mt-0.5">
                Removes this style/color variant and its barcodes.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleClose}
            disabled={isDeleting}
            className="p-1.5 rounded-xl text-base-content/40 hover:text-base-content hover:bg-base-200 transition-colors cursor-pointer"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="px-6 py-4 space-y-4">
          <p className="text-sm text-base-content/80 leading-relaxed">
            Are you sure you want to delete variant{" "}
            <strong className="text-base-content font-bold">{name}</strong>?
          </p>

          <div className="p-3.5 rounded-2xl bg-base-200/50 border border-base-300 flex items-center gap-3">
            <VariantThumb
              url={variant.default_image}
              name={name}
              colorHex={variant.color_hex_code || variant.color?.hex_code}
              size="md"
            />
            <div className="flex flex-col min-w-0">
              <span className="font-bold text-sm text-base-content truncate">{name}</span>
              <div className="flex flex-wrap items-center gap-1.5 text-xs text-base-content/60 mt-0.5">
                <span className="font-mono font-semibold text-primary">{code || `ID: ${variant.id}`}</span>
                {productName && <span>• {productName}</span>}
              </div>
            </div>
          </div>

          <div className="p-3 rounded-2xl bg-amber-500/10 border border-amber-500/20 flex items-start gap-2.5 text-xs text-amber-800 dark:text-amber-300">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>
              {priceCount > 0
                ? `Note: This variant has ${priceCount} active price tier(s). Variants with pricing/audit history cannot be hard-deleted — deactivate it instead.`
                : "Associated unused SKUs and barcodes will be cleaned up. If billing/price logs exist, deactivation is recommended."}
            </span>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 bg-base-200/40 border-t border-base-300 flex items-center justify-end gap-2.5">
          <Button variant="ghost" size="sm" onClick={handleClose} disabled={isDeleting}>
            Cancel
          </Button>
          <Button
            variant="clip-four"
            size="sm"
            icon={Trash2}
            onClick={onConfirm}
            loading={isDeleting}
          >
            {isDeleting ? "Deleting..." : "Delete Variant"}
          </Button>
        </div>
      </div>
    </div>
  );
}
