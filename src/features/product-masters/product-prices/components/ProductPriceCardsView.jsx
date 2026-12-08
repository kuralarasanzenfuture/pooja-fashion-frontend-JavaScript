import React from "react";
import { Link } from "react-router-dom";
import { Edit, Trash2, History, Calendar, Copy, Check } from "lucide-react";
import {
  PRICE_TYPE_STYLES,
  formatCurrency,
  calculateMarginPercentage,
  calculateDiscountPercentage,
  formatDateTimeDisplay,
} from "../utils/priceHelper.js";

export default function ProductPriceCardsView({
  prices = [],
  onEdit,
  onDelete,
  onToggleStatus,
  togglingId = null,
  copiedKey = null,
  onCopyText,
}) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
      {prices.map((row) => {
        const sku = row.variant_item_sku || row.variant_sku || row.variant_code || "";
        const margin = calculateMarginPercentage(row.cost_price, row.selling_price);
        const discount = calculateDiscountPercentage(row.mrp, row.selling_price);
        const copyId = `card-price-sku-${row.id}`;
        const isCopied = copiedKey === copyId;

        return (
          <div
            key={row.id}
            className="group p-5 rounded-3xl bg-base-100 border border-base-200 hover:border-primary/40 shadow-xs hover:shadow-md transition-all flex flex-col justify-between gap-4"
          >
            {/* Header Row */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                    PRICE_TYPE_STYLES[row.price_type] ||
                    "bg-base-200 text-base-content border-base-300"
                  }`}
                >
                  {row.price_type || "RETAIL"}
                </span>

                <div
                  className="tooltip tooltip-left"
                  data-tip={row.is_active ? "Active — Pause" : "Paused — Activate"}
                >
                  <input
                    type="checkbox"
                    checked={Boolean(row.is_active)}
                    disabled={togglingId === row.id}
                    onChange={() => onToggleStatus?.(row)}
                    className="toggle toggle-success toggle-sm"
                  />
                </div>
              </div>

              <div>
                <h3 className="font-extrabold text-sm text-base-content truncate">
                  {row.product_name || `Product #${row.product_id || "—"}`}
                </h3>
                <p className="text-xs text-base-content/65 truncate mt-0.5">
                  {row.variant_name || `Variant #${row.variant_id || "—"}`}
                  {row.size_name ? ` · Size ${row.size_name}` : ""}
                </p>
                {sku && (
                  <div className="tooltip tooltip-top" data-tip={isCopied ? "Copied!" : "Copy SKU"}>
                    <button
                      type="button"
                      onClick={() => onCopyText?.(sku, copyId)}
                      className="mt-1 inline-flex items-center gap-1 font-mono text-[10px] px-2 py-0.5 rounded-md bg-base-200/80 text-base-content/70 hover:text-primary cursor-pointer"
                    >
                      <span>{sku}</span>
                      {isCopied ? (
                        <Check className="w-2.5 h-2.5 text-emerald-500" />
                      ) : (
                        <Copy className="w-2.5 h-2.5 opacity-60" />
                      )}
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Pricing Grid */}
            <div className="grid grid-cols-3 gap-2">
              <div className="p-2.5 rounded-2xl bg-primary/5 border border-primary/15">
                <span className="text-[9px] font-bold uppercase text-primary/70 block">
                  Selling
                </span>
                <span className="text-xs font-mono font-black text-primary block truncate mt-0.5">
                  {formatCurrency(row.selling_price, row.currency_code, false)}
                </span>
              </div>
              <div className="p-2.5 rounded-2xl bg-base-200/50 border border-base-200">
                <span className="text-[9px] font-bold uppercase text-base-content/50 block">
                  MRP
                </span>
                <span className="text-xs font-mono font-bold text-base-content block truncate mt-0.5">
                  {formatCurrency(row.mrp, row.currency_code, false)}
                </span>
              </div>
              <div className="p-2.5 rounded-2xl bg-base-200/50 border border-base-200">
                <span className="text-[9px] font-bold uppercase text-base-content/50 block">
                  Margin
                </span>
                <span
                  className={`text-xs font-mono font-bold block truncate mt-0.5 ${
                    margin !== null && Number(margin) >= 20
                      ? "text-emerald-600 dark:text-emerald-400"
                      : "text-base-content"
                  }`}
                >
                  {margin !== null ? `${margin}%` : "—"}
                </span>
              </div>
            </div>

            {/* Meta + Actions */}
            <div className="pt-2.5 border-t border-base-200 flex items-center justify-between gap-2 text-[11px] text-base-content/60">
              <div className="flex items-center gap-1 min-w-0 truncate">
                <Calendar className="w-3 h-3 shrink-0 opacity-60" />
                <span className="truncate">
                  {discount ? `${discount}% off · ` : ""}
                  {row.effective_from ? formatDateTimeDisplay(row.effective_from).split(",")[0] : "Always"}
                </span>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <div className="tooltip tooltip-top" data-tip="Audit History">
                  <Link
                    to={`/products/price-history?product_price_id=${row.id}`}
                    className="p-1.5 rounded-lg hover:bg-indigo-500/10 hover:text-indigo-600 inline-flex transition-colors"
                  >
                    <History className="w-3.5 h-3.5" />
                  </Link>
                </div>
                <div className="tooltip tooltip-top" data-tip="Edit">
                  <button
                    type="button"
                    onClick={() => onEdit?.(row)}
                    className="p-1.5 rounded-lg hover:bg-primary/10 hover:text-primary cursor-pointer transition-colors"
                  >
                    <Edit className="w-3.5 h-3.5" />
                  </button>
                </div>
                <div className="tooltip tooltip-left tooltip-error" data-tip="Delete">
                  <button
                    type="button"
                    onClick={() => onDelete?.(row)}
                    className="p-1.5 rounded-lg hover:bg-rose-500/10 hover:text-rose-600 cursor-pointer transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
