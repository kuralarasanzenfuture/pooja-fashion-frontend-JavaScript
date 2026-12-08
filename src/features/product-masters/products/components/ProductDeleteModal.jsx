import React from "react";
import { AlertTriangle, Trash2, X, Package, Layers } from "lucide-react";
import { Button } from "../../../../common/components/ui/buttons/index.js";
import { useModalAnimation } from "../../../../common/hooks/useModalAnimation.js";
import ProductThumb from "./ProductThumb.jsx";
import { formatProductName } from "../utils/productHelper.js";

/**
 * Product Delete Confirmation Modal
 * Uses variant="clip-four" for signature destructive swipe button.
 */
export default function ProductDeleteModal({
  isOpen = false,
  onClose,
  product = null,
  onConfirm,
  isDeleting = false,
}) {
  const { isRendered, handleClose, backdropClasses, cardClasses } = useModalAnimation(
    isOpen && Boolean(product),
    onClose
  );

  if (!isRendered || !product) return null;

  const name = formatProductName(product.product_name || product.productName);
  const code = product.product_code || product.productCode || "";
  const variantCount = Number(product.variant_count || 0);
  const companyName = product.company?.name || product.company_name;

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center p-4 ${backdropClasses}`}
      onClick={handleClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-product-title"
    >
      <div
        className={`w-full max-w-md rounded-3xl bg-base-100 border border-base-300 shadow-2xl overflow-hidden ${cardClasses}`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between px-6 pt-6 pb-2">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-rose-500/10 text-rose-600 flex items-center justify-center shrink-0">
              <Trash2 className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 id="delete-product-title" className="text-base font-bold text-base-content">
                  Delete Product?
                </h3>
                <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-rose-100 text-rose-700 dark:bg-rose-950/50 dark:text-rose-400">
                  Destructive
                </span>
              </div>
              <p className="text-xs text-base-content/60 mt-0.5">
                This action will delete the master product record.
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

        {/* Modal Body */}
        <div className="px-6 py-4 space-y-4">
          <p className="text-sm text-base-content/80 leading-relaxed">
            Are you sure you want to permanently delete the product{" "}
            <strong className="text-base-content font-bold">{name}</strong>?
          </p>

          {/* Product Snapshot Card */}
          <div className="p-3.5 rounded-2xl bg-base-200/50 border border-base-300 flex items-center gap-3">
            <ProductThumb
              url={product.default_image}
              name={name}
              size="md"
            />
            <div className="flex flex-col min-w-0">
              <span className="font-bold text-sm text-base-content truncate">{name}</span>
              <div className="flex items-center gap-2 text-xs text-base-content/60 mt-0.5">
                <span className="font-mono font-semibold text-primary">{code || `ID: ${product.id}`}</span>
                {variantCount > 0 && (
                  <span>• {variantCount} {variantCount === 1 ? "SKU" : "SKUs"}</span>
                )}
                {companyName && <span>• {companyName}</span>}
              </div>
            </div>
          </div>

          {/* Warning Banner */}
          <div className="p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-amber-800 dark:text-amber-300 flex items-start gap-3 text-xs leading-relaxed">
            <AlertTriangle className="w-4 h-4 shrink-0 text-amber-600 mt-0.5" />
            <span>
              If this product or any of its SKUs are bound to sales invoices, purchase inwards, or inventory ledgers, deletion may be rejected by the server to preserve audit integrity.
            </span>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-end gap-2.5 px-6 py-4 border-t border-base-200 bg-base-200/30">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleClose}
            disabled={isDeleting}
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant="clip-four"
            size="sm"
            loading={isDeleting}
            icon={Trash2}
            onClick={onConfirm}
          >
            Permanently Delete
          </Button>
        </div>
      </div>
    </div>
  );
}

