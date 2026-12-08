import React from "react";
import {
  X,
  Calculator,
  Edit,
  Layers,
  Calendar,
  ExternalLink,
  Copy,
  Check,
  ShieldCheck,
  Clock,
} from "lucide-react";
import { Button } from "../../../../common/components/ui/buttons/index.js";
import { useModalAnimation } from "../../../../common/hooks/useModalAnimation.js";
import DiscountThumb from "./DiscountThumb.jsx";
import {
  DISCOUNT_TYPES,
  formatDiscountValue,
  formatCurrency,
  computeCampaignStatusClient,
  getCampaignStatusMeta,
  formatDateTimeDisplay,
  calculateDiscountLocal,
} from "../utils/discountHelper.js";

/**
 * DiscountDetailsModal Component
 * Rich inspector view of a single discount campaign with schedule, eligibility, and sample bill preview.
 */
export default function DiscountDetailsModal({
  isOpen = false,
  discount = null,
  onClose,
  onEdit,
  onOpenCalculator,
  onOpenPage,
  onCopyCode,
  copiedKey = null,
}) {
  const { isRendered, handleClose, backdropClasses, cardClasses } = useModalAnimation(
    isOpen,
    onClose
  );

  if (!isRendered || !discount) return null;

  const status = computeCampaignStatusClient(discount);
  const statusMeta = getCampaignStatusMeta(status);
  const isCopied =
    copiedKey === `modal-code-${discount.id}` || copiedKey === discount.discount_code;

  const sampleQty = Math.max(1, Number(discount.minimum_quantity) || 1);
  const samplePreview = calculateDiscountLocal({
    amount: 3000,
    quantity: sampleQty,
    discount_type: discount.discount_type,
    discount_value: discount.discount_value,
    minimum_quantity: discount.minimum_quantity,
    maximum_discount: discount.maximum_discount,
    is_active: discount.is_active,
    start_at: discount.start_at,
    end_at: discount.end_at,
  });

  return (
    <div
      className={backdropClasses}
      onClick={handleClose}
      role="dialog"
      aria-modal="true"
    >
      <div
        className={`relative w-full max-w-2xl p-0 rounded-3xl bg-base-100 border border-base-300 shadow-2xl overflow-hidden flex flex-col max-h-[92vh] ${cardClasses}`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="relative px-6 py-5 border-b border-base-200 bg-gradient-to-r from-base-200/50 via-base-100 to-base-200/30 flex items-center justify-between shrink-0 gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <DiscountThumb discount={discount} size="lg" />
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-lg font-black text-base-content tracking-tight truncate">
                  {discount.discount_name}
                </h3>
                <span
                  className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold border ${statusMeta.pillClass}`}
                >
                  <span className={`w-1.5 h-1.5 rounded-full ${statusMeta.dotColor}`} />
                  {statusMeta.label}
                </span>
              </div>
              <div className="flex items-center gap-2 mt-1 flex-wrap">
                <span className="font-mono text-xs font-bold text-primary bg-primary/10 px-2 py-0.5 rounded border border-primary/20">
                  {discount.discount_code}
                </span>
                <div
                  className="tooltip tooltip-top"
                  data-tip={isCopied ? "Copied code!" : "Copy promo code"}
                >
                  <button
                    type="button"
                    onClick={() => onCopyCode?.(discount, `modal-code-${discount.id}`)}
                    className="p-1 hover:bg-base-200 rounded text-base-content/45 hover:text-primary cursor-pointer"
                  >
                    {isCopied ? (
                      <Check className="w-3.5 h-3.5 text-emerald-500" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                  </button>
                </div>
                <span className="text-xs text-base-content/50 font-mono">
                  · {discount.company_name || `Company #${discount.company_id}`}
                </span>
              </div>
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

        {/* Body */}
        <div className="p-6 overflow-y-auto space-y-5">
          {/* Core Metrics */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3.5 rounded-2xl bg-primary/5 border border-primary/20">
              <span className="text-[10px] font-bold uppercase tracking-wider text-base-content/55 block">
                Offer Value
              </span>
              <p className="text-2xl font-black text-primary font-mono mt-0.5">
                {formatDiscountValue(discount.discount_type, discount.discount_value)}
              </p>
              <span className="text-[10px] text-base-content/50 block mt-0.5">
                {discount.discount_type === DISCOUNT_TYPES.FIXED_AMOUNT
                  ? "Flat deduction"
                  : "Percentage rebate"}
              </span>
            </div>

            <div className="p-3.5 rounded-2xl bg-base-200/40 border border-base-200">
              <span className="text-[10px] font-bold uppercase tracking-wider text-base-content/55 block">
                Min Quantity
              </span>
              <p className="text-2xl font-black text-base-content font-mono mt-0.5">
                {discount.minimum_quantity ?? 1}
              </p>
              <span className="text-[10px] text-base-content/50 block mt-0.5">
                Minimum cart items
              </span>
            </div>

            <div className="p-3.5 rounded-2xl bg-base-200/40 border border-base-200">
              <span className="text-[10px] font-bold uppercase tracking-wider text-base-content/55 block">
                Max Cap
              </span>
              <p className="text-lg font-black text-amber-600 dark:text-amber-400 font-mono mt-1">
                {discount.maximum_discount !== null && discount.maximum_discount !== undefined
                  ? formatCurrency(discount.maximum_discount)
                  : "No Limit"}
              </p>
              <span className="text-[10px] text-base-content/50 block mt-1">
                Per invoice ceiling
              </span>
            </div>

            <div className="p-3.5 rounded-2xl bg-base-200/40 border border-base-200">
              <span className="text-[10px] font-bold uppercase tracking-wider text-base-content/55 block">
                Priority & Stack
              </span>
              <p className="text-base font-black text-base-content font-mono mt-1 flex items-center gap-1.5">
                <span>P{discount.priority ?? 0}</span>
                {discount.is_stackable && (
                  <span className="px-1.5 py-0.5 rounded text-[10px] bg-primary/15 text-primary font-sans">
                    Stack
                  </span>
                )}
              </p>
              <span className="text-[10px] text-base-content/50 block mt-1">
                {discount.is_stackable ? "Combines with others" : "Exclusive offer"}
              </span>
            </div>
          </div>

          {/* Schedule Window & Metadata */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="p-4 rounded-2xl bg-base-200/40 border border-base-200 space-y-2">
              <span className="text-xs font-extrabold uppercase tracking-wider text-base-content/70 flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-primary" /> Schedule Window
              </span>
              <div className="space-y-1 text-xs">
                <div className="flex justify-between">
                  <span className="text-base-content/60">Starts At:</span>
                  <span className="font-mono font-semibold text-base-content">
                    {discount.start_at ? formatDateTimeDisplay(discount.start_at) : "Immediately"}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-base-content/60">Ends At:</span>
                  <span className="font-mono font-semibold text-base-content">
                    {discount.end_at ? formatDateTimeDisplay(discount.end_at) : "Never Expires"}
                  </span>
                </div>
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-base-200/40 border border-base-200 space-y-2">
              <span className="text-xs font-extrabold uppercase tracking-wider text-base-content/70 flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-primary" /> Audit Metadata
              </span>
              <div className="space-y-1 text-xs">
                <div className="flex justify-between">
                  <span className="text-base-content/60">Created By:</span>
                  <span className="font-semibold text-base-content">
                    {discount.created_by_name || (discount.created_by ? `User #${discount.created_by}` : "System")}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-base-content/60">Updated:</span>
                  <span className="font-mono font-semibold text-base-content">
                    {discount.updated_at ? formatDateTimeDisplay(discount.updated_at) : "—"}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Live Sample Simulation on ₹3,000 */}
          <div className="p-4 rounded-2xl bg-primary/5 border border-primary/15 space-y-3">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <span className="text-xs font-extrabold uppercase tracking-wider text-primary flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4" /> Sample POS Bill on ₹3,000 ({sampleQty} item
                {sampleQty > 1 ? "s" : ""})
              </span>
              {samplePreview.is_applicable ? (
                <span className="text-[11px] font-bold text-emerald-600 bg-emerald-500/10 px-2.5 py-0.5 rounded-full border border-emerald-500/20">
                  Save {formatCurrency(samplePreview.applied_discount)} ({samplePreview.savings_percentage}%)
                </span>
              ) : (
                <span className="text-[11px] font-bold text-amber-600 bg-amber-500/10 px-2.5 py-0.5 rounded-full border border-amber-500/20">
                  {samplePreview.reason_inapplicable}
                </span>
              )}
            </div>

            <div className="grid grid-cols-3 gap-2 text-xs font-mono">
              <div className="p-2.5 rounded-xl bg-base-100 border border-base-200">
                <span className="text-[10px] font-sans text-base-content/50 block">Subtotal</span>
                <span className="font-bold text-base-content">₹3,000.00</span>
              </div>
              <div className="p-2.5 rounded-xl bg-base-100 border border-base-200">
                <span className="text-[10px] font-sans text-base-content/50 block">Discount</span>
                <span className="font-bold text-emerald-600">
                  -{formatCurrency(samplePreview.applied_discount)}
                </span>
              </div>
              <div className="p-2.5 rounded-xl bg-base-100 border border-primary/20">
                <span className="text-[10px] font-sans text-primary block font-bold">Payable</span>
                <span className="font-black text-primary">
                  {formatCurrency(samplePreview.final_amount)}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 bg-base-200/60 border-t border-base-200 flex items-center justify-between gap-2 flex-wrap shrink-0">
          <Button type="button" variant="outline" size="sm" onClick={handleClose}>
            Close
          </Button>

          <div className="flex items-center gap-2 flex-wrap">
            {onOpenPage && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                icon={ExternalLink}
                onClick={() => {
                  handleClose();
                  onOpenPage(discount);
                }}
              >
                Full Page View
              </Button>
            )}
            {onOpenCalculator && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                icon={Calculator}
                onClick={() => {
                  handleClose();
                  onOpenCalculator(discount);
                }}
              >
                Simulate
              </Button>
            )}
            {onEdit && (
              <Button
                type="button"
                variant="clip-six"
                size="sm"
                icon={Edit}
                onClick={() => {
                  handleClose();
                  onEdit(discount);
                }}
              >
                Edit Discount
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
