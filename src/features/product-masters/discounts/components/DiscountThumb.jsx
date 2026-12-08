import React from "react";
import { Layers } from "lucide-react";
import {
  DISCOUNT_TYPES,
  formatCompactNumber,
  computeCampaignStatusClient,
  CAMPAIGN_STATUSES,
} from "../utils/discountHelper.js";

/**
 * DiscountThumb Component
 * Visual campaign badge displaying percentage or fixed rupee deduction with priority/stack indicator.
 */
export default function DiscountThumb({
  discount = {},
  size = "md",
  className = "",
}) {
  const type = String(discount.discount_type || DISCOUNT_TYPES.PERCENTAGE).toUpperCase();
  const value = Number(discount.discount_value ?? 0);
  const isStackable = Boolean(discount.is_stackable);
  const status = computeCampaignStatusClient(discount);

  const getPalette = () => {
    if (status === CAMPAIGN_STATUSES.INACTIVE) {
      return "bg-base-200/80 text-base-content/50 border-base-300";
    }
    if (status === CAMPAIGN_STATUSES.EXPIRED) {
      return "bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/25";
    }
    if (type === DISCOUNT_TYPES.FIXED_AMOUNT) {
      return "bg-violet-500/15 text-violet-700 dark:text-violet-300 border-violet-500/30";
    }
    if (value >= 25) {
      return "bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30";
    }
    if (value >= 15) {
      return "bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border-indigo-500/30";
    }
    return "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30";
  };

  const sizeStyles = {
    sm: "w-9 h-9 rounded-xl text-[10px]",
    md: "w-11 h-11 rounded-2xl text-xs",
    lg: "w-14 h-14 rounded-2xl text-sm",
    xl: "w-16 h-16 rounded-3xl text-base",
  };

  const dim = sizeStyles[size] || sizeStyles.md;
  const labelText =
    type === DISCOUNT_TYPES.FIXED_AMOUNT
      ? `₹${formatCompactNumber(value)}`
      : `${formatCompactNumber(value)}%`;

  return (
    <div className={`relative inline-block shrink-0 ${className}`}>
      <div
        className={`${dim} ${getPalette()} flex flex-col items-center justify-center font-black tracking-tight border shadow-2xs transition-transform duration-200 group-hover:scale-105 select-none`}
      >
        <span className="leading-none font-mono">{labelText}</span>
        <span className="text-[8px] font-bold uppercase tracking-wider opacity-75 leading-none mt-0.5">
          {type === DISCOUNT_TYPES.FIXED_AMOUNT ? "FLAT" : "OFF"}
        </span>
      </div>

      {isStackable && (
        <div className="absolute -top-1.5 -right-1.5 z-10">
          <div
            className="tooltip tooltip-top"
            data-tip="Stackable campaign: can combine with other offers"
          >
            <span className="w-4 h-4 rounded-full bg-primary text-primary-content flex items-center justify-center border border-base-100 shadow-xs">
              <Layers className="w-2.5 h-2.5" />
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
