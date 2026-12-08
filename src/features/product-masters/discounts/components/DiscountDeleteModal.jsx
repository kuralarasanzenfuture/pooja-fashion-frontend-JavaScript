import React from "react";
import { AlertTriangle, Trash2, X } from "lucide-react";
import { Button } from "../../../../common/components/ui/buttons/index.js";
import { useModalAnimation } from "../../../../common/hooks/useModalAnimation.js";
import DiscountThumb from "./DiscountThumb.jsx";
import { formatDiscountValue } from "../utils/discountHelper.js";

/**
 * DiscountDeleteModal Component
 * Confirmation dialog before permanently deleting a promotional discount rule.
 */
export default function DiscountDeleteModal({
  isOpen = false,
  discount = null,
  onClose,
  onConfirm,
  isDeleting = false,
}) {
  const { isRendered, handleClose, backdropClasses, cardClasses } = useModalAnimation(
    isOpen,
    onClose
  );

  if (!isRendered || !discount) return null;

  return (
    <div
      className={backdropClasses}
      onClick={handleClose}
      role="dialog"
      aria-modal="true"
    >
      <div
        className={`relative w-full max-w-md p-0 rounded-3xl bg-base-100 border border-base-300 shadow-2xl overflow-hidden flex flex-col ${cardClasses}`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="relative px-6 py-5 border-b border-base-200 bg-rose-500/5 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-rose-500/10 text-rose-600 border border-rose-500/20 flex items-center justify-center shrink-0">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-base font-black text-base-content tracking-tight">
                Delete Discount Campaign
              </h3>
              <p className="text-xs text-base-content/60 font-medium">
                This action is permanent and cannot be undone.
              </p>
            </div>
          </div>

          <div className="tooltip tooltip-left" data-tip="Close">
            <button
              type="button"
              onClick={handleClose}
              className="p-2 rounded-xl text-base-content/40 hover:text-base-content hover:bg-base-200 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="p-6 space-y-4">
          <p className="text-xs text-base-content/80 leading-relaxed">
            Are you sure you want to permanently remove this promotional discount rule? Campaigns
            currently linked to products cannot be deleted unless unlinked first.
          </p>

          <div className="p-3.5 rounded-2xl bg-base-200/50 border border-base-200 flex items-center gap-3">
            <DiscountThumb discount={discount} size="md" />
            <div className="min-w-0 flex-1">
              <h4 className="text-xs font-black text-base-content truncate">
                {discount.discount_name}
              </h4>
              <p className="text-[11px] font-mono text-base-content/60 mt-0.5 truncate">
                {discount.discount_code} ·{" "}
                {formatDiscountValue(discount.discount_type, discount.discount_value)}
              </p>
            </div>
          </div>

          <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-700 dark:text-amber-300 text-[11px] leading-relaxed">
            <span className="font-bold">Tip:</span> To temporarily stop a promotion without losing
            audit history or product links, toggle it to <span className="font-bold">Paused</span>{" "}
            instead.
          </div>
        </div>

        <div className="px-6 py-4 bg-base-200/60 border-t border-base-200 flex items-center justify-end gap-3 shrink-0">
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
            onClick={() => onConfirm?.(discount.id)}
            loading={isDeleting}
            icon={Trash2}
          >
            Delete Discount
          </Button>
        </div>
      </div>
    </div>
  );
}
