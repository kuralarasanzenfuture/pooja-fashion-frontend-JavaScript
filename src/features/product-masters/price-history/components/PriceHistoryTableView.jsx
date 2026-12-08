import React from "react";
import { Link } from "react-router-dom";
import {
  Eye,
  Edit2,
  Copy,
  Check,
  ArrowRight,
  TrendingUp,
  TrendingDown,
  Sparkles,
  ShieldCheck,
  Clock,
  ExternalLink,
  History,
  User,
} from "lucide-react";
import {
  PRICE_TYPE_BADGES,
  formatCurrency,
  formatDateTime,
  formatRelativeTime,
  computePriceDelta,
  classifyHistoryEvent,
  getDeltaStyle,
} from "../utils/priceHistoryHelper.js";

function DeltaPill({ delta, compact = false }) {
  if (!delta || delta.kind === "none" || delta.kind === "unchanged") return null;

  const style = getDeltaStyle(delta.kind);

  if (delta.kind === "initial") {
    return (
      <span
        className={`inline-flex items-center gap-1 rounded-md font-bold border ${
          compact ? "px-1.5 py-0.2 text-[9px]" : "px-2 py-0.5 text-[10px]"
        } ${style.pill}`}
      >
        <Sparkles className={compact ? "w-2.5 h-2.5" : "w-3 h-3"} />
        New
      </span>
    );
  }

  const isUp = delta.kind === "increase";
  const Icon = isUp ? TrendingUp : TrendingDown;

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-md font-bold border ${
        compact ? "px-1.5 py-0.2 text-[9px]" : "px-2 py-0.5 text-[10px]"
      } ${style.pill}`}
    >
      <Icon className={compact ? "w-2.5 h-2.5" : "w-3 h-3"} />
      <span>
        {isUp ? "+" : ""}
        {formatCurrency(delta.diff)}
        {delta.pct !== null && ` (${isUp ? "+" : ""}${delta.pct}%)`}
      </span>
    </span>
  );
}

/**
 * PriceHistoryTableView Component
 * Full-width audit log ledger showing Product, Variant SKU, Price Tier, Selling/MRP/Cost/Purchase revisions,
 * reason, actor, and direct inspection / quick-revision actions.
 */
export default function PriceHistoryTableView({
  history = [],
  onInspect,
  onRevisePrice,
  onFilterByPriceId,
  onCopyText,
  copiedKey = null,
}) {
  return (
    <div className="bg-base-100 rounded-2xl border border-base-200 overflow-hidden shadow-xs">
      <div className="overflow-x-auto scrollbar-none lg:overflow-x-visible">
        <table className="w-full text-left border-collapse table-auto">
          <thead>
            <tr className="border-b border-base-200 bg-base-200/50 text-[11px] font-bold uppercase tracking-wider text-base-content/60 select-none">
              <th className="py-3.5 px-3 text-center w-14">ID</th>
              <th className="py-3.5 px-3">Timestamp & Actor</th>
              <th className="py-3.5 px-3">Product & Colorway Variant</th>
              <th className="py-3.5 px-3">Tier & Event</th>
              <th className="py-3.5 px-3">Selling Price Revision</th>
              <th className="py-3.5 px-3">MRP Revision</th>
              <th className="py-3.5 px-3">Cost & Purchase</th>
              <th className="py-3.5 px-3">Audit Reason</th>
              <th className="py-3.5 px-3 text-right">Actions</th>
            </tr>
          </thead>

          <tbody className="divide-y divide-base-200 text-xs">
            {history.length === 0 ? (
              <tr>
                <td colSpan={9} className="py-12 text-center text-base-content/50">
                  <div className="flex flex-col items-center justify-center gap-2">
                    <History className="w-8 h-8 text-base-content/30" />
                    <p className="font-semibold text-sm">No price audit history records found</p>
                    <p className="text-xs text-base-content/40">
                      Try clearing your date window, tier, or product filters.
                    </p>
                  </div>
                </td>
              </tr>
            ) : (
              history.map((h) => {
                const sellingDelta = computePriceDelta(h.old_selling_price, h.new_selling_price);
                const mrpDelta = computePriceDelta(h.old_mrp, h.new_mrp);
                const costDelta = computePriceDelta(h.old_cost_price, h.new_cost_price);
                const purDelta = computePriceDelta(h.old_purchase_price, h.new_purchase_price);

                const sellStyle = getDeltaStyle(sellingDelta.kind);
                const mrpStyle = getDeltaStyle(mrpDelta.kind);
                const costStyle = getDeltaStyle(costDelta.kind);
                const purStyle = getDeltaStyle(purDelta.kind);

                const eventMeta = classifyHistoryEvent(h);
                const tierMeta = PRICE_TYPE_BADGES[h.price_type] || {
                  label: h.price_type,
                  className: "bg-base-200 text-base-content border-base-300",
                };
                const skuDisplay = h.variant_sku || h.variant_code || "";
                const isCopied = copiedKey === `sku-${h.id}`;

                const EventIcon =
                  eventMeta.key === "increase"
                    ? TrendingUp
                    : eventMeta.key === "decrease"
                    ? TrendingDown
                    : eventMeta.key === "initial"
                    ? Sparkles
                    : ShieldCheck;

                return (
                  <tr key={h.id} className={`transition-colors group ${eventMeta.rowAccent || "hover:bg-base-200/40"}`}>
                    {/* Audit ID */}
                    <td className="py-3.5 px-3 text-center font-mono text-[11px] font-bold text-base-content/60">
                      #{h.id}
                    </td>

                    {/* Timestamp & Actor */}
                    <td className="py-3.5 px-3 whitespace-nowrap">
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-1.5 font-semibold text-base-content">
                          <Clock className="w-3 h-3 text-base-content/40 shrink-0" />
                          <span>{formatDateTime(h.changed_at)}</span>
                        </div>
                        <div className="flex items-center gap-1.5 text-[11px] text-base-content/55">
                          <User className="w-3 h-3 text-base-content/35 shrink-0" />
                          <span className="font-semibold">{h.changed_by_name || "System"}</span>
                          {formatRelativeTime(h.changed_at) && (
                            <span className="text-base-content/40">
                              · {formatRelativeTime(h.changed_at)}
                            </span>
                          )}
                        </div>
                      </div>
                    </td>

                    {/* Product & Variant */}
                    <td className="py-3.5 px-3">
                      <div className="min-w-[190px] max-w-[260px] space-y-0.5">
                        <Link
                          to={`/products/${h.product_id}`}
                          className="font-bold text-base-content hover:text-primary transition-colors truncate block"
                        >
                          {h.product_name || `Product #${h.product_id}`}
                        </Link>
                        <div className="flex items-center gap-1.5 flex-wrap text-[11px]">
                          <Link
                            to={`/products/variants/${h.variant_id}`}
                            className="font-semibold text-primary hover:underline truncate max-w-[140px]"
                          >
                            {h.variant_name || `Variant #${h.variant_id}`}
                          </Link>
                          {skuDisplay && (
                            <span className="inline-flex items-center gap-1">
                              <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-base-200 text-base-content/75 border border-base-300">
                                {skuDisplay}
                              </span>
                              <div
                                className="tooltip tooltip-top"
                                data-tip={isCopied ? "Copied SKU!" : "Copy SKU"}
                              >
                                <button
                                  type="button"
                                  onClick={() => onCopyText?.(skuDisplay, `sku-${h.id}`)}
                                  className="p-0.5 rounded text-base-content/40 hover:text-primary cursor-pointer"
                                >
                                  {isCopied ? (
                                    <Check className="w-3 h-3 text-emerald-500" />
                                  ) : (
                                    <Copy className="w-3 h-3" />
                                  )}
                                </button>
                              </div>
                            </span>
                          )}
                        </div>
                      </div>
                    </td>

                    {/* Tier & Event */}
                    <td className="py-3.5 px-3 whitespace-nowrap">
                      <div className="space-y-1">
                        <div className="flex items-center gap-1.5">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${tierMeta.className}`}
                          >
                            {h.price_type}
                          </span>
                          {h.product_price_id && (
                            <div
                              className="tooltip tooltip-top"
                              data-tip="Filter logs for this Price ID"
                            >
                              <button
                                type="button"
                                onClick={() => onFilterByPriceId?.(h.product_price_id)}
                                className="font-mono text-[10px] font-semibold px-1.5 py-0.5 rounded bg-base-200 hover:bg-primary/10 hover:text-primary text-base-content/60 border border-base-300 cursor-pointer transition-colors"
                              >
                                #{h.product_price_id}
                              </button>
                            </div>
                          )}
                        </div>
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold border ${eventMeta.badgeClass}`}
                        >
                          <EventIcon className="w-3 h-3 shrink-0" />
                          <span>{eventMeta.label}</span>
                        </span>
                      </div>
                    </td>

                    {/* Selling Price Revision */}
                    <td className="py-3.5 px-3 whitespace-nowrap">
                      <div className="space-y-1 font-mono">
                        <div className="flex items-center gap-1.5">
                          <span
                            className={
                              sellingDelta.kind === "increase" || sellingDelta.kind === "decrease"
                                ? "line-through text-base-content/45"
                                : "text-base-content/50"
                            }
                          >
                            {formatCurrency(h.old_selling_price)}
                          </span>
                          <ArrowRight className={`w-3 h-3 shrink-0 ${sellStyle.text}`} />
                          <span className={`font-black text-xs ${sellStyle.text}`}>
                            {formatCurrency(h.new_selling_price)}
                          </span>
                        </div>
                        <DeltaPill delta={sellingDelta} />
                      </div>
                    </td>

                    {/* MRP Revision */}
                    <td className="py-3.5 px-3 whitespace-nowrap font-mono">
                      <div className="space-y-1">
                        <div className="flex items-center gap-1.5 text-base-content/80">
                          <span
                            className={
                              mrpDelta.kind === "increase" || mrpDelta.kind === "decrease"
                                ? "line-through text-base-content/45"
                                : "text-base-content/50"
                            }
                          >
                            {formatCurrency(h.old_mrp)}
                          </span>
                          <ArrowRight className={`w-3 h-3 shrink-0 ${mrpStyle.text}`} />
                          <span className={`font-bold ${mrpStyle.text}`}>
                            {formatCurrency(h.new_mrp)}
                          </span>
                        </div>
                        <DeltaPill delta={mrpDelta} compact />
                      </div>
                    </td>

                    {/* Cost & Purchase */}
                    <td className="py-3.5 px-3 whitespace-nowrap font-mono text-[11px] text-base-content/75">
                      <div className="space-y-1">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="font-sans text-base-content/45">Cost:</span>
                          <span
                            className={
                              costDelta.kind === "increase" || costDelta.kind === "decrease"
                                ? "line-through text-base-content/45"
                                : "text-base-content/55"
                            }
                          >
                            {formatCurrency(h.old_cost_price)}
                          </span>
                          <span className={costStyle.text}>→</span>
                          <span className={`font-bold ${costStyle.text}`}>
                            {formatCurrency(h.new_cost_price)}
                          </span>
                          {(costDelta.kind === "increase" || costDelta.kind === "decrease") && (
                            <DeltaPill delta={costDelta} compact />
                          )}
                        </div>
                        {(h.old_purchase_price != null || h.new_purchase_price != null) && (
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="font-sans text-base-content/45">Pur:</span>
                            <span
                              className={
                                purDelta.kind === "increase" || purDelta.kind === "decrease"
                                  ? "line-through text-base-content/45"
                                  : "text-base-content/55"
                              }
                            >
                              {formatCurrency(h.old_purchase_price)}
                            </span>
                            <span className={purStyle.text}>→</span>
                            <span className={`font-bold ${purStyle.text}`}>
                              {formatCurrency(h.new_purchase_price)}
                            </span>
                            {(purDelta.kind === "increase" || purDelta.kind === "decrease") && (
                              <DeltaPill delta={purDelta} compact />
                            )}
                          </div>
                        )}
                      </div>
                    </td>

                    {/* Audit Reason */}
                    <td className="py-3.5 px-3 max-w-[200px]">
                      <div
                        className="tooltip tooltip-top block"
                        data-tip={h.reason || "No reason recorded"}
                      >
                        <p className="truncate text-base-content/80 font-medium">
                          {h.reason || "—"}
                        </p>
                      </div>
                    </td>

                    {/* Actions */}
                    <td className="py-3.5 px-3 text-right whitespace-nowrap">
                      <div className="flex items-center justify-end gap-1">
                        {onInspect && (
                          <div className="tooltip tooltip-left" data-tip="Inspect Diff & Full Record Timeline">
                            <button
                              type="button"
                              onClick={() => onInspect(h)}
                              className="p-1.5 rounded-lg hover:bg-base-200 text-base-content/60 hover:text-primary transition-colors cursor-pointer"
                            >
                              <Eye className="w-4 h-4" />
                            </button>
                          </div>
                        )}

                        {h.product_price_id && onRevisePrice && (
                          <div
                            className="tooltip tooltip-left"
                            data-tip="Revise Current Linked Price"
                          >
                            <button
                              type="button"
                              onClick={() => onRevisePrice(h)}
                              className="p-1.5 rounded-lg hover:bg-amber-500/10 text-base-content/60 hover:text-amber-600 transition-colors cursor-pointer"
                            >
                              <Edit2 className="w-4 h-4" />
                            </button>
                          </div>
                        )}

                        <div className="tooltip tooltip-left" data-tip="Open Variant Command Center">
                          <Link
                            to={`/products/variants/${h.variant_id}`}
                            className="p-1.5 rounded-lg hover:bg-base-200 text-base-content/60 hover:text-primary transition-colors inline-flex"
                          >
                            <ExternalLink className="w-4 h-4" />
                          </Link>
                        </div>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
