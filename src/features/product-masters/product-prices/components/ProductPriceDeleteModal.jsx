import React from "react";
import { AlertTriangle, Trash2, X } from "lucide-react";
import { Button } from "../../../../common/components/ui/buttons/index.js";
import { useModalAnimation } from "../../../../common/hooks/useModalAnimation.js";
import { formatCurrency, PRICE_TYPE_STYLES } from "../utils/priceHelper.js";

export default function ProductPriceDeleteModal({
  isOpen = false,
  price = null,
  onClose,
  onConfirm,
  isDeleting = false,
}) {
  const { isRendered, handleClose, backdropClasses, cardClasses } = useModalAnimation(
    isOpen,
    onClose
  );

  if (!isRendered || !price) return null;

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
              <h3 className="text-base font-black text-base-content">Delete Price Tier</h3>
              <p className="text-xs text-base-content/60">Permanently remove price #{price.id}</p>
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
            Removing this price record will revoke its rate from future POS checkouts.
          </p>

          <div className="p-4 rounded-2xl bg-base-200/50 border border-base-200 space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="font-bold text-base-content truncate">
                {price.product_name || `Product #${price.product_id}`}
              </span>
              <span
                className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                  PRICE_TYPE_STYLES[price.price_type] || "bg-base-200"
                }`}
              >
                {price.price_type}
              </span>
            </div>
            <p className="text-base-content/60 truncate">
              {price.variant_name || `Variant #${price.variant_id}`} ·{" "}
              <span className="font-mono">{price.variant_item_sku || price.variant_sku || "SKU"}</span>
            </p>
            <p className="font-mono font-black text-primary text-sm pt-1">
              Selling: {formatCurrency(price.selling_price, price.currency_code)} · MRP:{" "}
              {formatCurrency(price.mrp, price.currency_code)}
            </p>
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
            onClick={() => onConfirm?.(price.id)}
          >
            Delete Price
          </Button>
        </div>
      </div>
    </div>
  );
}
