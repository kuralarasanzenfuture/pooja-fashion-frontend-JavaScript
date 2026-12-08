import React from "react";
import {
  Eye,
  Edit2,
  Trash2,
  Copy,
  Check,
  Calculator,
  Layers,
  Tag,
  Calendar,
  ExternalLink,
} from "lucide-react";
import DiscountThumb from "./DiscountThumb.jsx";
import {
  formatDiscountValue,
  formatCurrency,
  computeCampaignStatusClient,
  getCampaignStatusMeta,
  formatDateTimeDisplay,
} from "../utils/discountHelper.js";

/**
 * DiscountCardsView Component
 * Responsive promotional campaign card layout matching Pooja Fashion Product Masters.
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
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
      {discounts.map((d) => {
        const status = computeCampaignStatusClient(d);
        const statusMeta = getCampaignStatusMeta(status);
        const isUpdating = String(statusUpdatingId) === String(d.id);
        const isCopied = copiedKey === `card-code-${d.id}` || copiedKey === d.discount_code;

        return (
          <div
            key={d.id}
            className="p-5 rounded-3xl bg-base-100 border border-base-200 hover:border-primary/40 shadow-xs hover:shadow-md transition-all duration-200 flex flex-col justify-between group space-y-4"
          >
            {/* Header: Thumb + Code + Toggle */}
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-3 min-w-0">
                <DiscountThumb discount={d} size="md" />
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="font-mono text-[10px] font-bold text-base-content/50">
                      #{d.id}
                    </span>
                    <span className="font-mono font-bold text-xs text-base-content bg-base-200/80 px-2 py-0.5 rounded border border-base-300">
                      {d.discount_code}
                    </span>
                    <div
                      className="tooltip tooltip-top"
                      data-tip={isCopied ? "Copied code!" : "Copy promo code"}
                    >
                      <button
                        type="button"
                        onClick={() => onCopyCode?.(d, `card-code-${d.id}`)}
                        className="p-1 hover:bg-base-200 rounded text-base-content/40 hover:text-primary transition-colors cursor-pointer"
                      >
                        {isCopied ? (
                          <Check className="w-3.5 h-3.5 text-emerald-500" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onInspect?.(d)}
                    className="font-bold text-sm text-base-content hover:text-primary transition-colors truncate block mt-1 text-left w-full cursor-pointer"
                  >
                    {d.discount_name}
                  </button>
                </div>
              </div>

              <div
                className="tooltip tooltip-top shrink-0"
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

            {/* Rules Bento */}
            <div className="p-3 rounded-2xl bg-base-200/40 border border-base-200 space-y-2.5">
              <div className="grid grid-cols-3 gap-1.5 text-center font-mono">
                <div className="p-2 rounded-xl bg-primary/10 border border-primary/20">
                  <span className="text-[9px] font-sans font-bold text-primary uppercase block">
                    Offer
                  </span>
                  <span className="text-xs font-black text-primary">
                    {formatDiscountValue(d.discount_type, d.discount_value)}
                  </span>
                </div>

                <div className="p-2 rounded-xl bg-base-100 border border-base-200">
                  <span className="text-[9px] font-sans font-bold text-base-content/50 uppercase block">
                    Min Qty
                  </span>
                  <span className="text-xs font-bold text-base-content">
                    {d.minimum_quantity ?? 1}
                  </span>
                </div>

                <div className="p-2 rounded-xl bg-base-100 border border-base-200">
                  <span className="text-[9px] font-sans font-bold text-base-content/50 uppercase block">
                    Max Cap
                  </span>
                  <span className="text-[11px] font-bold text-amber-600 dark:text-amber-400 truncate block">
                    {d.maximum_discount !== null && d.maximum_discount !== undefined
                      ? formatCurrency(d.maximum_discount)
                      : "∞"}
                  </span>
                </div>
              </div>

              {/* Schedule Window */}
              <div className="pt-2 border-t border-base-200/80 flex items-center justify-between gap-2 text-[11px] text-base-content/65">
                <span className="inline-flex items-center gap-1 truncate">
                  <Calendar className="w-3 h-3 text-base-content/40 shrink-0" />
                  <span className="truncate">
                    {d.start_at || d.end_at
                      ? `${d.start_at ? formatDateTimeDisplay(d.start_at) : "Now"} → ${
                          d.end_at ? formatDateTimeDisplay(d.end_at) : "Ongoing"
                        }`
                      : "Always valid window"}
                  </span>
                </span>
                <span className="font-mono font-bold text-base-content/70 shrink-0">
                  P{d.priority ?? 0}
                </span>
              </div>
            </div>

            {/* Footer Badges & Actions */}
            <div className="flex items-center justify-between pt-2 border-t border-base-200/60 text-xs">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border ${statusMeta.pillClass}`}
                >
                  <span className={`w-1.5 h-1.5 rounded-full ${statusMeta.dotColor}`} />
                  {statusMeta.shortLabel}
                </span>
                {d.is_stackable && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-primary/10 text-primary border border-primary/20">
                    <Layers className="w-2.5 h-2.5" /> Stack
                  </span>
                )}
              </div>

              <div className="flex items-center gap-1">
                {onCalculate && (
                  <div className="tooltip tooltip-top" data-tip="Simulate Discount">
                    <button
                      type="button"
                      onClick={() => onCalculate(d)}
                      className="p-1.5 rounded-lg hover:bg-primary/10 text-base-content/60 hover:text-primary transition-colors cursor-pointer"
                    >
                      <Calculator className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}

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
