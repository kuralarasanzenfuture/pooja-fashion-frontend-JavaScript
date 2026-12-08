import React from "react";
import { Link } from "react-router-dom";
import { Edit, Trash2, Star, Eye } from "lucide-react";
import { DiscountCouponTicket } from "../../discounts/components/index.js";
import {
  getMappingCampaignStatus,
  getMappingScopeMeta,
} from "../utils/productDiscountHelper.js";

export default function ProductDiscountCardsView({
  mappings = [],
  onEdit,
  onDelete,
  onToggleStatus,
  onSetPrimary,
  togglingId = null,
  settingPrimaryId = null,
  copiedKey = null,
  onCopyText,
}) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 2xl:grid-cols-3 gap-4">
      {mappings.map((row, idx) => {
        const scope = getMappingScopeMeta(row);
        const campStatus = getMappingCampaignStatus(row);
        const codeKey = `card-pd-${row.id}`;
        const isCopied = copiedKey === codeKey;

        const ticketDiscount = {
          id: row.discount_id,
          discount_code: row.discount_code,
          discount_name: row.discount_name,
          discount_type: row.discount_type,
          discount_value: row.discount_value,
          minimum_quantity: row.minimum_quantity,
          maximum_discount: row.maximum_discount,
          priority: row.priority,
          is_stackable: row.is_stackable,
          start_at: row.start_at,
          end_at: row.end_at,
          is_active: row.is_active,
          campaign_status: campStatus,
        };

        return (
          <div
            key={row.id}
            className="p-3.5 rounded-3xl bg-base-100 border border-base-200 hover:border-primary/40 shadow-xs hover:shadow-md transition-all space-y-2.5"
          >
            {/* Scope & Product Header */}
            <div className="flex items-start justify-between gap-2 px-1">
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${scope.badgeClass}`}
                  >
                    {scope.label}
                  </span>
                  <span className="font-mono text-[10px] font-bold text-base-content/45">
                    #{row.id}
                  </span>
                </div>
                <Link
                  to={`/products/${row.product_id}`}
                  className="font-extrabold text-sm text-base-content hover:text-primary truncate block mt-1"
                >
                  {row.product_name || `Product #${row.product_id}`}
                </Link>
                <p className="text-[11px] text-base-content/60 truncate">
                  {row.variant_id
                    ? `${row.variant_name || `Variant #${row.variant_id}`}${
                        row.variant_sku ? ` · ${row.variant_sku}` : ""
                      }`
                    : "All variants of product"}
                </p>
              </div>

              <div
                className="tooltip tooltip-left shrink-0 pt-0.5"
                data-tip={row.is_active ? "Active — Pause" : "Paused — Activate"}
              >
                <input
                  type="checkbox"
                  checked={Boolean(row.is_active)}
                  disabled={togglingId === row.id}
                  onChange={() => onToggleStatus?.(row)}
                  className="toggle toggle-success toggle-sm cursor-pointer"
                />
              </div>
            </div>

            {/* Perforated Coupon Ticket Body */}
            <DiscountCouponTicket
              discount={ticketDiscount}
              colorIndex={idx}
              isApplied={Boolean(row.is_primary)}
              isCopied={isCopied}
              onCopyCode={() => onCopyText?.(row.discount_code, codeKey)}
              compact
              stubFooter={
                row.is_primary ? (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider bg-emerald-600 text-white border border-emerald-600 shadow-2xs">
                    <Star className="w-2.5 h-2.5 fill-white" />
                    <span>Primary</span>
                  </span>
                ) : (
                  <div className="tooltip tooltip-top" data-tip="Promote to Primary offer">
                    <button
                      type="button"
                      disabled={settingPrimaryId === row.id}
                      onClick={() => onSetPrimary?.(row)}
                      className="py-1 px-2.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-base-100 text-emerald-700 dark:text-emerald-300 border border-emerald-500/35 hover:bg-emerald-600 hover:text-white hover:border-emerald-600 transition-all cursor-pointer inline-flex items-center justify-center gap-1 shadow-2xs"
                    >
                      <Star className="w-2.5 h-2.5" />
                      <span>Set Primary</span>
                    </button>
                  </div>
                )
              }
            />

            {/* Card Footer Strip */}
            <div className="pt-1.5 border-t border-base-200/70 flex items-center justify-between gap-2 px-1">
              <Link
                to={`/products/product-discounts/${row.id}`}
                className="text-[11px] font-bold text-primary hover:underline"
              >
                Inspect Rule →
              </Link>

              <div className="flex items-center gap-0.5 shrink-0">
                <div className="tooltip tooltip-top" data-tip="View Mapping">
                  <Link
                    to={`/products/product-discounts/${row.id}`}
                    className="p-1.5 rounded-lg hover:bg-indigo-500/10 hover:text-indigo-600 inline-flex transition-colors"
                  >
                    <Eye className="w-3.5 h-3.5" />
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
                <div className="tooltip tooltip-left tooltip-error" data-tip="Remove">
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
