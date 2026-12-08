import React from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Edit,
  Trash2,
  Star,
  Eye,
  ArrowUp,
  ArrowDown,
  ArrowUpDown,
  Layers,
  Package,
} from "lucide-react";
import { DiscountCouponTicket } from "../../discounts/components/index.js";
import {
  formatCurrency,
  getMappingCampaignStatus,
  getCampaignStatusMeta,
  getMappingScopeMeta,
} from "../utils/productDiscountHelper.js";

function SortHeader({ label, column, sortBy, sortOrder, onSort, align = "left" }) {
  const isActive = sortBy === column;
  return (
    <button
      type="button"
      onClick={() => onSort?.(column)}
      className={`inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider cursor-pointer hover:text-primary transition-colors ${
        isActive ? "text-primary" : "text-base-content/60"
      } ${align === "center" ? "justify-center w-full" : ""}`}
    >
      <span>{label}</span>
      {isActive ? (
        sortOrder === "asc" ? (
          <ArrowUp className="w-3 h-3" />
        ) : (
          <ArrowDown className="w-3 h-3" />
        )
      ) : (
        <ArrowUpDown className="w-3 h-3 opacity-40" />
      )}
    </button>
  );
}

export default function ProductDiscountTableView({
  mappings = [],
  sortBy = "id",
  sortOrder = "desc",
  onSort,
  onEdit,
  onDelete,
  onToggleStatus,
  onSetPrimary,
  togglingId = null,
  settingPrimaryId = null,
  copiedKey = null,
  onCopyText,
}) {
  const navigate = useNavigate();

  return (
    <div className="bg-base-100 rounded-2xl border border-base-200 shadow-xs overflow-hidden">
      <div className="overflow-x-auto">
        <table className="table table-sm w-full">
          <thead>
            <tr className="bg-base-200/50 border-b border-base-200">
              <th className="py-3 pl-4">
                <SortHeader
                  label="Product & Scope"
                  column="product_name"
                  sortBy={sortBy}
                  sortOrder={sortOrder}
                  onSort={onSort}
                />
              </th>
              <th className="py-3 min-w-[320px]">
                <SortHeader
                  label="Coupon Ticket"
                  column="discount_code"
                  sortBy={sortBy}
                  sortOrder={sortOrder}
                  onSort={onSort}
                />
              </th>
              <th className="py-3 hidden lg:table-cell text-[11px] font-bold uppercase tracking-wider text-base-content/60">
                Guardrails
              </th>
              <th className="py-3 text-center hidden xl:table-cell">
                <SortHeader
                  label="Priority"
                  column="priority"
                  sortBy={sortBy}
                  sortOrder={sortOrder}
                  onSort={onSort}
                  align="center"
                />
              </th>
              <th className="py-3 text-center">
                <SortHeader
                  label="Primary"
                  column="is_primary"
                  sortBy={sortBy}
                  sortOrder={sortOrder}
                  onSort={onSort}
                  align="center"
                />
              </th>
              <th className="py-3 text-center">
                <SortHeader
                  label="Status"
                  column="is_active"
                  sortBy={sortBy}
                  sortOrder={sortOrder}
                  onSort={onSort}
                  align="center"
                />
              </th>
              <th className="py-3 pr-4 text-right text-[11px] font-bold uppercase tracking-wider text-base-content/60">
                Actions
              </th>
            </tr>
          </thead>

          <tbody className="divide-y divide-base-200/70">
            {mappings.map((row, idx) => {
              const scope = getMappingScopeMeta(row);
              const campStatus = getMappingCampaignStatus(row);
              const campMeta = getCampaignStatusMeta(campStatus);
              const codeKey = `pd-code-${row.id}`;
              const isCodeCopied = copiedKey === codeKey;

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
                <tr key={row.id} className="hover:bg-base-200/35 transition-colors">
                  {/* Product & Scope */}
                  <td className="py-3 pl-4 max-w-[260px] align-middle">
                    <div className="flex items-start gap-2.5">
                      <div
                        className={`w-8 h-8 rounded-xl border flex items-center justify-center shrink-0 mt-0.5 ${
                          scope.isVariant
                            ? "bg-indigo-500/10 text-indigo-600 border-indigo-500/20"
                            : "bg-primary/10 text-primary border-primary/20"
                        }`}
                      >
                        {scope.isVariant ? (
                          <Layers className="w-4 h-4" />
                        ) : (
                          <Package className="w-4 h-4" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <Link
                          to={`/products/${row.product_id}`}
                          className="font-bold text-xs text-base-content hover:text-primary truncate block"
                        >
                          {row.product_name || `Product #${row.product_id}`}
                        </Link>
                        {row.variant_id ? (
                          <Link
                            to={`/products/variants/${row.variant_id}`}
                            className="text-[11px] font-semibold text-indigo-600 dark:text-indigo-400 hover:underline truncate block"
                          >
                            {row.variant_name || `Variant #${row.variant_id}`}
                            {row.variant_sku ? ` · ${row.variant_sku}` : ""}
                          </Link>
                        ) : (
                          <span className="text-[11px] text-base-content/55 block">
                            Applies across all variants
                          </span>
                        )}
                        <div className="flex items-center gap-1.5 mt-1">
                          <span
                            className={`inline-flex items-center px-1.5 py-0.2 rounded-full text-[9px] font-bold border ${scope.badgeClass}`}
                          >
                            {scope.label}
                          </span>
                          {row.company_name && (
                            <span className="text-[10px] text-base-content/45 truncate">
                              · {row.company_name}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  </td>

                  {/* Colored Coupon Ticket */}
                  <td className="py-2.5 min-w-[320px] max-w-[370px] align-middle">
                    <DiscountCouponTicket
                      discount={ticketDiscount}
                      colorIndex={idx}
                      variant="table"
                      isApplied={Boolean(row.is_primary)}
                      isCopied={isCodeCopied}
                      onCopyCode={() => onCopyText?.(row.discount_code, codeKey)}
                      onInspect={() => navigate(`/products/discounts/${row.discount_id}`)}
                      subtitle={`${campMeta.shortLabel} · P${row.priority ?? 0}`}
                    />
                  </td>

                  {/* Guardrails */}
                  <td className="py-3 hidden lg:table-cell align-middle whitespace-nowrap">
                    <div className="font-mono text-[11px] space-y-0.5">
                      <div className="text-base-content/80">
                        <span className="font-sans text-base-content/50">Min Qty: </span>
                        <span className="font-bold">{row.minimum_quantity ?? 1}</span>
                      </div>
                      <div className="text-base-content/80">
                        <span className="font-sans text-base-content/50">Cap: </span>
                        <span className="font-bold text-amber-600 dark:text-amber-400">
                          {row.maximum_discount !== null && row.maximum_discount !== undefined
                            ? formatCurrency(row.maximum_discount)
                            : "Unlimited"}
                        </span>
                      </div>
                    </div>
                  </td>

                  {/* Priority */}
                  <td className="py-3 text-center hidden xl:table-cell align-middle">
                    <div className="inline-flex flex-col items-center gap-0.5">
                      <span className="px-2 py-0.5 rounded-md bg-base-200 font-mono font-bold text-[11px]">
                        P{row.priority ?? 0}
                      </span>
                      {row.is_stackable && (
                        <span className="text-[9px] font-bold text-primary">Stackable</span>
                      )}
                    </div>
                  </td>

                  {/* Primary */}
                  <td className="py-3 text-center align-middle">
                    {row.is_primary ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/25">
                        <Star className="w-3 h-3 fill-amber-500 text-amber-500" />
                        Primary
                      </span>
                    ) : (
                      <div className="tooltip tooltip-top" data-tip="Set as Primary Discount">
                        <button
                          type="button"
                          disabled={settingPrimaryId === row.id}
                          onClick={() => onSetPrimary?.(row)}
                          className="p-1.5 rounded-lg text-base-content/35 hover:text-amber-500 hover:bg-amber-500/10 cursor-pointer transition-colors"
                        >
                          <Star className="w-4 h-4" />
                        </button>
                      </div>
                    )}
                  </td>

                  {/* Status */}
                  <td className="py-3 text-center align-middle">
                    <div
                      className="tooltip tooltip-top"
                      data-tip={
                        row.is_active ? "Active — Click to pause" : "Paused — Click to activate"
                      }
                    >
                      <input
                        type="checkbox"
                        checked={Boolean(row.is_active)}
                        disabled={togglingId === row.id}
                        onChange={() => onToggleStatus?.(row)}
                        className="toggle toggle-success toggle-sm"
                      />
                    </div>
                  </td>

                  {/* Actions */}
                  <td className="py-3 pr-4 text-right align-middle">
                    <div className="inline-flex items-center justify-end gap-1">
                      <div className="tooltip tooltip-top" data-tip="View Mapping Details">
                        <Link
                          to={`/products/product-discounts/${row.id}`}
                          className="p-1.5 rounded-lg text-base-content/60 hover:text-indigo-600 hover:bg-indigo-500/10 inline-flex transition-colors"
                        >
                          <Eye className="w-4 h-4" />
                        </Link>
                      </div>
                      <div className="tooltip tooltip-top" data-tip="Edit Mapping">
                        <button
                          type="button"
                          onClick={() => onEdit?.(row)}
                          className="p-1.5 rounded-lg text-base-content/60 hover:text-primary hover:bg-primary/10 cursor-pointer transition-colors"
                        >
                          <Edit className="w-4 h-4" />
                        </button>
                      </div>
                      <div className="tooltip tooltip-left tooltip-error" data-tip="Remove Mapping">
                        <button
                          type="button"
                          onClick={() => onDelete?.(row)}
                          className="p-1.5 rounded-lg text-base-content/60 hover:text-rose-600 hover:bg-rose-500/10 cursor-pointer transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
