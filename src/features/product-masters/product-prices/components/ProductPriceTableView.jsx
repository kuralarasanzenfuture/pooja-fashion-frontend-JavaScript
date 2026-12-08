import React from "react";
import { Link } from "react-router-dom";
import {
  Edit,
  Trash2,
  History,
  ArrowUp,
  ArrowDown,
  ArrowUpDown,
  Layers,
  Copy,
  Check,
} from "lucide-react";
import {
  PRICE_TYPE_STYLES,
  formatCurrency,
  calculateMarginPercentage,
  calculateDiscountPercentage,
  formatDateTimeDisplay,
} from "../utils/priceHelper.js";

function SortHeader({ label, column, sortBy, sortOrder, onSort, align = "left" }) {
  const isActive = sortBy === column;
  return (
    <button
      type="button"
      onClick={() => onSort?.(column)}
      className={`inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider cursor-pointer hover:text-primary transition-colors ${
        isActive ? "text-primary" : "text-base-content/60"
      } ${align === "right" ? "justify-end w-full" : ""}`}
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

export default function ProductPriceTableView({
  prices = [],
  sortBy = "created_at",
  sortOrder = "desc",
  onSort,
  onEdit,
  onDelete,
  onToggleStatus,
  togglingId = null,
  copiedKey = null,
  onCopyText,
}) {
  return (
    <div className="bg-base-100 rounded-2xl border border-base-200 shadow-xs overflow-hidden">
      <div className="overflow-x-auto">
        <table className="table table-sm w-full">
          <thead>
            <tr className="bg-base-200/50 border-b border-base-200">
              <th className="py-3 pl-4 text-[11px] font-bold uppercase tracking-wider text-base-content/60">
                Product / Variant / Size
              </th>
              <th className="py-3 text-[11px] font-bold uppercase tracking-wider text-base-content/60">
                Tier
              </th>
              <th className="py-3 text-right">
                <SortHeader
                  label="Selling / MRP"
                  column="selling_price"
                  sortBy={sortBy}
                  sortOrder={sortOrder}
                  onSort={onSort}
                  align="right"
                />
              </th>
              <th className="py-3 text-right text-[11px] font-bold uppercase tracking-wider text-base-content/60 hidden md:table-cell">
                Cost & Margin
              </th>
              <th className="py-3 hidden lg:table-cell">
                <SortHeader
                  label="Effective Window"
                  column="effective_from"
                  sortBy={sortBy}
                  sortOrder={sortOrder}
                  onSort={onSort}
                />
              </th>
              <th className="py-3 text-center text-[11px] font-bold uppercase tracking-wider text-base-content/60">
                Status
              </th>
              <th className="py-3 pr-4 text-right text-[11px] font-bold uppercase tracking-wider text-base-content/60">
                Actions
              </th>
            </tr>
          </thead>

          <tbody className="divide-y divide-base-200/70">
            {prices.map((row) => {
              const sku = row.variant_item_sku || row.variant_sku || row.variant_code || "";
              const margin = calculateMarginPercentage(row.cost_price, row.selling_price);
              const discount = calculateDiscountPercentage(row.mrp, row.selling_price);
              const copyId = `price-sku-${row.id}`;
              const isCopied = copiedKey === copyId;

              return (
                <tr key={row.id} className="hover:bg-base-200/35 transition-colors group">
                  {/* Product & Variant */}
                  <td className="py-3 pl-4 max-w-[260px]">
                    <div className="flex items-start gap-2.5">
                      <div className="w-8 h-8 rounded-xl bg-primary/10 text-primary border border-primary/20 flex items-center justify-center shrink-0 mt-0.5">
                        <Layers className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="font-bold text-xs text-base-content truncate">
                          {row.product_name || `Product #${row.product_id || "—"}`}
                        </p>
                        <p className="text-[11px] text-base-content/65 truncate">
                          {row.variant_name || `Variant #${row.variant_id || "—"}`}
                          {row.size_name ? (
                            <span className="ml-1.5 px-1.5 py-0.2 rounded bg-base-200 text-base-content font-semibold text-[10px]">
                              Size: {row.size_name}
                            </span>
                          ) : null}
                        </p>
                        <div className="flex items-center gap-1.5 mt-0.5">
                          {sku && (
                            <div
                              className="tooltip tooltip-top"
                              data-tip={isCopied ? "Copied!" : "Copy SKU"}
                            >
                              <button
                                type="button"
                                onClick={() => onCopyText?.(sku, copyId)}
                                className="inline-flex items-center gap-1 font-mono text-[10px] text-base-content/55 hover:text-primary cursor-pointer"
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
                          {row.company_name && (
                            <span className="text-[10px] text-base-content/45 truncate">
                              · {row.company_name}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  </td>

                  {/* Price Tier */}
                  <td className="py-3">
                    <span
                      className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                        PRICE_TYPE_STYLES[row.price_type] ||
                        "bg-base-200 text-base-content border-base-300"
                      }`}
                    >
                      {row.price_type || "RETAIL"}
                    </span>
                  </td>

                  {/* Selling & MRP */}
                  <td className="py-3 text-right">
                    <div className="font-mono font-black text-sm text-primary">
                      {formatCurrency(row.selling_price, row.currency_code)}
                    </div>
                    <div className="flex items-center justify-end gap-1.5 text-[10px]">
                      {row.mrp !== null && row.mrp !== undefined && (
                        <span className="font-mono line-through text-base-content/45">
                          {formatCurrency(row.mrp, row.currency_code)}
                        </span>
                      )}
                      {discount !== null && discount > 0 && (
                        <span className="px-1.5 py-0.2 rounded bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 font-bold">
                          -{discount}%
                        </span>
                      )}
                    </div>
                    {row.min_selling_price !== null && row.min_selling_price !== undefined && (
                      <div className="text-[10px] text-base-content/50 font-mono">
                        Floor: {formatCurrency(row.min_selling_price, row.currency_code)}
                      </div>
                    )}
                  </td>

                  {/* Cost & Margin */}
                  <td className="py-3 text-right hidden md:table-cell">
                    <div className="text-xs font-mono text-base-content/80">
                      Cost: {formatCurrency(row.cost_price, row.currency_code)}
                    </div>
                    <div className="text-[10px] font-mono text-base-content/50">
                      Pur: {formatCurrency(row.purchase_price, row.currency_code)}
                    </div>
                    {margin !== null && (
                      <span
                        className={`inline-block mt-0.5 px-1.5 py-0.2 rounded text-[10px] font-bold ${
                          Number(margin) >= 20
                            ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                            : Number(margin) >= 0
                            ? "bg-amber-500/10 text-amber-700 dark:text-amber-300"
                            : "bg-rose-500/10 text-rose-700 dark:text-rose-300"
                        }`}
                      >
                        {margin}% margin
                      </span>
                    )}
                  </td>

                  {/* Effective Window */}
                  <td className="py-3 hidden lg:table-cell text-[11px] text-base-content/70">
                    <div>From: {formatDateTimeDisplay(row.effective_from)}</div>
                    <div className="text-base-content/50">
                      To: {row.effective_to ? formatDateTimeDisplay(row.effective_to) : "Always"}
                    </div>
                  </td>

                  {/* Status */}
                  <td className="py-3 text-center">
                    <div
                      className="tooltip tooltip-top"
                      data-tip={row.is_active ? "Active — Click to pause" : "Inactive — Click to activate"}
                    >
                      <input
                        type="checkbox"
                        checked={Boolean(row.is_active)}
                        disabled={togglingId === row.id}
                        onChange={() => onToggleStatus?.(row)}
                        className="toggle toggle-success toggle-sm"
                        aria-label={`Toggle price status for #${row.id}`}
                      />
                    </div>
                  </td>

                  {/* Actions */}
                  <td className="py-3 pr-4 text-right">
                    <div className="inline-flex items-center justify-end gap-1">
                      <div className="tooltip tooltip-top" data-tip="View Audit History">
                        <Link
                          to={`/products/price-history?product_price_id=${row.id}`}
                          className="p-1.5 rounded-lg text-base-content/60 hover:text-indigo-600 hover:bg-indigo-500/10 inline-flex transition-colors"
                        >
                          <History className="w-4 h-4" />
                        </Link>
                      </div>
                      <div className="tooltip tooltip-top" data-tip="Edit Price">
                        <button
                          type="button"
                          onClick={() => onEdit?.(row)}
                          className="p-1.5 rounded-lg text-base-content/60 hover:text-primary hover:bg-primary/10 cursor-pointer transition-colors"
                        >
                          <Edit className="w-4 h-4" />
                        </button>
                      </div>
                      <div className="tooltip tooltip-left tooltip-error" data-tip="Delete Price">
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
