import React from "react";
import {
  Eye,
  Edit2,
  Trash2,
  Calculator,
  Tag,
  ExternalLink,
} from "lucide-react";
import DiscountCouponTicket from "./DiscountCouponTicket.jsx";

/**
 * DiscountCardsView Component
 * Responsive promotional campaign card grid housing pure perforated coupon tickets
 * with distinct two-tone palettes, SVG serrated outlines, barcodes, and Copy Code pills.
 */
export default function DiscountCardsView({
  discounts = [],
  onInspect,
  onOpenPage,
  onEdit,
  onDelete,
  onToggleStatus,
  onCalculate,
  onCopyCode,
  copiedKey = null,
  statusUpdatingId = null,
}) {
  if (discounts.length === 0) {
    return (
      <div className="bg-base-100 rounded-2xl border border-base-200 p-12 text-center text-base-content/50">
        <div className="flex flex-col items-center justify-center gap-2">
          <Tag className="w-8 h-8 text-base-content/30" />
          <p className="font-semibold text-sm">No promotional discounts found</p>
          <p className="text-xs text-base-content/40">
            Adjust filters or create a new promotional rule.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 2xl:grid-cols-3 gap-4">
      {discounts.map((d, idx) => {
        const isUpdating = String(statusUpdatingId) === String(d.id);
        const isCopied = copiedKey === `card-code-${d.id}` || copiedKey === d.discount_code;

        return (
          <div
            key={d.id}
            className="p-3.5 rounded-3xl bg-base-100 border border-base-200 hover:border-primary/35 shadow-xs hover:shadow-md transition-all space-y-2.5 flex flex-col justify-between"
          >
            {/* Card Header: ID, Company & Active Switch */}
            <div className="flex items-center justify-between gap-2 px-1">
              <div className="flex items-center gap-2 min-w-0">
                <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded-full bg-base-200/80 text-base-content/70 border border-base-300">
                  #{d.id}
                </span>
                <span className="text-[11px] font-semibold text-base-content/60 truncate">
                  {d.company_name || "All Outlets"}
                </span>
              </div>

              <div
                className="tooltip tooltip-left shrink-0"
                data-tip={d.is_active ? "Click to pause" : "Click to activate"}
              >
                <input
                  type="checkbox"
                  checked={Boolean(d.is_active)}
                  onChange={() => onToggleStatus?.(d)}
                  disabled={isUpdating}
                  className="toggle toggle-success toggle-sm cursor-pointer"
                  aria-label={`Toggle active status for ${d.discount_name}`}
                />
              </div>
            </div>

            {/* Pure Perforated Stamp-Cut Coupon Ticket */}
            <DiscountCouponTicket
              discount={d}
              colorIndex={idx}
              isCopied={isCopied}
              onCopyCode={(item) => onCopyCode?.(item, `card-code-${item.id}`)}
              onInspect={onInspect}
              stubFooter={
                onCalculate ? (
                  <div className="tooltip tooltip-top" data-tip="Simulate checkout discount">
                    <button
                      type="button"
                      onClick={() => onCalculate(d)}
                      className="w-full py-1 px-2.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-base-100 text-emerald-700 dark:text-emerald-300 border border-emerald-500/35 hover:bg-emerald-600 hover:text-white hover:border-emerald-600 transition-all cursor-pointer inline-flex items-center justify-center gap-1 shadow-2xs"
                    >
                      <Calculator className="w-3 h-3 shrink-0" />
                      <span>Simulate</span>
                    </button>
                  </div>
                ) : null
              }
            />

            {/* Bottom Actions Strip */}
            <div className="pt-1.5 border-t border-base-200/70 flex items-center justify-between gap-2 px-1">
              <button
                type="button"
                onClick={() => (onOpenPage ? onOpenPage(d) : onInspect?.(d))}
                className="text-[11px] font-bold text-primary hover:underline cursor-pointer"
              >
                Open Campaign →
              </button>

              <div className="flex items-center gap-0.5 shrink-0">
                {onInspect && (
                  <div className="tooltip tooltip-top" data-tip="Quick Preview">
                    <button
                      type="button"
                      onClick={() => onInspect(d)}
                      className="p-1.5 rounded-lg hover:bg-base-200 text-base-content/60 hover:text-primary transition-colors cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}

                {onOpenPage && (
                  <div className="tooltip tooltip-top" data-tip="Full Campaign View">
                    <button
                      type="button"
                      onClick={() => onOpenPage(d)}
                      className="p-1.5 rounded-lg hover:bg-base-200 text-base-content/60 hover:text-primary transition-colors cursor-pointer"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}

                {onEdit && (
                  <div className="tooltip tooltip-top" data-tip="Edit Discount">
                    <button
                      type="button"
                      onClick={() => onEdit(d)}
                      className="p-1.5 rounded-lg hover:bg-base-200 text-base-content/60 hover:text-primary transition-colors cursor-pointer"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}

                {onDelete && (
                  <div className="tooltip tooltip-top tooltip-error" data-tip="Delete Discount">
                    <button
                      type="button"
                      onClick={() => onDelete(d)}
                      className="p-1.5 rounded-lg hover:bg-rose-500/10 text-base-content/60 hover:text-rose-600 transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
