import React, { useState, useMemo } from "react";
import { Search, X, Ticket, CheckCircle2 } from "lucide-react";
import DiscountCouponTicket from "./DiscountCouponTicket.jsx";
import { formatDiscountValue } from "../utils/discountHelper.js";

/**
 * DiscountCampaignPicker Component
 * Searchable coupon ticket deck replacing plain select dropdowns when picking a Discount Campaign.
 * Renders perforated ticket cards with barcode, COPY CODE pill, % / ₹ offer stub, and APPLY / APPLIED toggle.
 */
export default function DiscountCampaignPicker({
  label = "Discount Campaign",
  required = false,
  discounts = [],
  value = "",
  onChange,
  error = "",
  placeholder = "Search coupons by code, name, or offer...",
  emptyMessage = "No discount campaigns available for this company.",
  loading = false,
  disabled = false,
}) {
  const [search, setSearch] = useState("");

  const selectedDiscount = useMemo(
    () => discounts.find((d) => String(d.id) === String(value)) || null,
    [discounts, value]
  );

  const filteredDiscounts = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = q
      ? discounts.filter((d) => {
          const code = String(d.discount_code || "").toLowerCase();
          const name = String(d.discount_name || "").toLowerCase();
          const offer = formatDiscountValue(d.discount_type, d.discount_value).toLowerCase();
          return code.includes(q) || name.includes(q) || offer.includes(q);
        })
      : discounts;

    // Sort currently selected coupon to the top if visible, then keep natural priority order
    if (!value) return list;
    return [...list].sort((a, b) => {
      const aSel = String(a.id) === String(value) ? 0 : 1;
      const bSel = String(b.id) === String(value) ? 0 : 1;
      return aSel - bSel;
    });
  }, [discounts, search, value]);

  const handleApply = (discount) => {
    if (disabled) return;
    const idStr = String(discount.id);
    if (String(value) === idStr) {
      onChange?.("");
    } else {
      onChange?.(idStr);
    }
  };

  return (
    <div className="space-y-2">
      {/* Header Row: Label + Applied Pill */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label className="text-[11px] font-bold uppercase tracking-wider text-base-content/75 flex items-center gap-1">
          <span>{label}</span>
          {required && <span className="text-rose-500">*</span>}
        </label>

        {selectedDiscount ? (
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border border-emerald-500/25 text-[11px] font-bold">
            <CheckCircle2 className="w-3 h-3 shrink-0" />
            <span className="font-mono">{selectedDiscount.discount_code}</span>
            <span>·</span>
            <span>
              {formatDiscountValue(
                selectedDiscount.discount_type,
                selectedDiscount.discount_value
              )}
            </span>
            {!disabled && (
              <div className="tooltip tooltip-left" data-tip="Clear selected coupon">
                <button
                  type="button"
                  onClick={() => onChange?.("")}
                  className="ml-0.5 p-0.5 rounded-full hover:bg-emerald-500/20 cursor-pointer"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            )}
          </div>
        ) : (
          <span className="text-[10px] font-semibold text-base-content/50 font-mono">
            {discounts.length} offer{discounts.length === 1 ? "" : "s"} available
          </span>
        )}
      </div>

      {/* Picker Shell */}
      <div
        className={`rounded-2xl border p-3 space-y-2.5 transition-colors ${
          error
            ? "border-rose-500/60 bg-rose-500/5"
            : "border-base-300 bg-base-200"
        } ${disabled ? "opacity-60 pointer-events-none" : ""}`}
      >
        {/* Search Coupons Input (matching coupon screen header) */}
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-base-content/45 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={placeholder}
            className="input input-sm input-bordered w-full pl-8 pr-8 rounded-xl bg-base-100 text-xs focus:border-primary"
          />
          {search && (
            <div className="absolute right-2.5 top-1/2 -translate-y-1/2">
              <div className="tooltip tooltip-left" data-tip="Clear search">
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  className="p-0.5 rounded text-base-content/45 hover:text-base-content cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Scrollable Coupon Tickets Deck */}
        {loading ? (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 animate-pulse">
            {[0, 1].map((idx) => (
              <div
                key={idx}
                className="h-28 rounded-2xl bg-base-100 border border-base-300/70"
              />
            ))}
          </div>
        ) : filteredDiscounts.length === 0 ? (
          <div className="py-8 px-4 rounded-xl bg-base-100/80 border border-dashed border-base-300 text-center space-y-1.5">
            <Ticket className="w-6 h-6 text-base-content/30 mx-auto" />
            <p className="text-xs font-semibold text-base-content/60">
              {search.trim()
                ? `No coupons matching "${search.trim()}"`
                : emptyMessage}
            </p>
          </div>
        ) : (
          <div className="max-h-80 overflow-y-auto pr-1 grid grid-cols-1 lg:grid-cols-2 gap-3">
            {filteredDiscounts.map((discount, idx) => (
              <DiscountCouponTicket
                key={discount.id}
                discount={discount}
                colorIndex={idx}
                isApplied={String(discount.id) === String(value)}
                onApply={handleApply}
                compact
              />
            ))}
          </div>
        )}
      </div>

      {error && (
        <p className="text-[11px] font-semibold text-rose-600 dark:text-rose-400">
          {error}
        </p>
      )}
    </div>
  );
}
