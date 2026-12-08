import React from "react";
import { Link } from "react-router-dom";
import {
  TrendingUp,
  TrendingDown,
  Sparkles,
  ShieldCheck,
  ArrowRight,
  Clock,
  User,
  Eye,
  Edit2,
  ExternalLink,
  History,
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

/**
 * PriceHistoryTimelineView Component
 * Rich visual chronological audit feed showing before/after comparison tiles for every event.
 */
export default function PriceHistoryTimelineView({
  history = [],
  onInspect,
  onRevisePrice,
}) {
  if (history.length === 0) {
    return (
      <div className="bg-base-100 rounded-2xl border border-base-200 p-12 text-center text-base-content/50">
        <div className="flex flex-col items-center justify-center gap-2">
          <History className="w-8 h-8 text-base-content/30" />
          <p className="font-semibold text-sm">No price change events found</p>
          <p className="text-xs text-base-content/40">
            Adjust date filters, price tier, or keyword search.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="relative pl-4 sm:pl-6 space-y-4 before:content-[''] before:absolute before:left-2 sm:before:left-3 before:top-2 before:bottom-2 before:w-0.5 before:bg-base-300/80">
      {history.map((h) => {
        const eventMeta = classifyHistoryEvent(h);
        const sellingDelta = computePriceDelta(h.old_selling_price, h.new_selling_price);
        const mrpDelta = computePriceDelta(h.old_mrp, h.new_mrp);
        const costDelta = computePriceDelta(h.old_cost_price, h.new_cost_price);
        const purDelta = computePriceDelta(h.old_purchase_price, h.new_purchase_price);

        const sellStyle = getDeltaStyle(sellingDelta.kind);
        const mrpStyle = getDeltaStyle(mrpDelta.kind);
        const costStyle = getDeltaStyle(costDelta.kind);
        const purStyle = getDeltaStyle(purDelta.kind);

        const tierMeta = PRICE_TYPE_BADGES[h.price_type] || {
          label: h.price_type,
          className: "bg-base-200 text-base-content border-base-300",
        };

        const NodeIcon =
          eventMeta.key === "increase"
            ? TrendingUp
            : eventMeta.key === "decrease"
            ? TrendingDown
            : eventMeta.key === "initial"
            ? Sparkles
            : ShieldCheck;

        const nodeBg =
          eventMeta.key === "increase"
            ? "bg-emerald-500 text-white"
            : eventMeta.key === "decrease"
            ? "bg-rose-500 text-white"
            : eventMeta.key === "initial"
            ? "bg-indigo-600 text-white"
            : "bg-base-300 text-base-content";

        return (
          <div key={h.id} className="relative">
            {/* Timeline Dot */}
            <div
              className={`absolute -left-4 sm:-left-6 top-5 w-5 h-5 sm:w-6 sm:h-6 rounded-full flex items-center justify-center shadow-xs border-2 border-base-100 ${nodeBg}`}
            >
              <NodeIcon className="w-3 h-3" />
            </div>

            <div className="ml-3 rounded-3xl border border-base-200 bg-base-100 hover:border-primary/35 p-5 shadow-xs transition-all space-y-4">
              {/* Top Header */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-mono text-[11px] font-bold text-base-content/50">
                      #{h.id}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${tierMeta.className}`}
                    >
                      {h.price_type}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${eventMeta.badgeClass}`}
                    >
                      {eventMeta.label}
                    </span>
                    {h.product_price_id && (
                      <span className="font-mono text-[10px] text-base-content/50 bg-base-200 px-1.5 py-0.5 rounded border border-base-300">
                        Price #{h.product_price_id}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-2 flex-wrap">
                    <Link
                      to={`/products/${h.product_id}`}
                      className="font-black text-sm text-base-content hover:text-primary transition-colors"
                    >
                      {h.product_name || `Product #${h.product_id}`}
                    </Link>
                    <span className="text-base-content/35">·</span>
                    <Link
                      to={`/products/variants/${h.variant_id}`}
                      className="text-xs font-bold text-primary hover:underline"
                    >
                      {h.variant_name || `Variant #${h.variant_id}`}
                    </Link>
                    {(h.variant_sku || h.variant_code) && (
                      <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-base-200 text-base-content/70 border border-base-300">
                        {h.variant_sku || h.variant_code}
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <div className="text-right text-[11px] text-base-content/60 mr-1">
                    <div className="flex items-center justify-end gap-1 font-semibold">
                      <Clock className="w-3 h-3 text-base-content/40" />
                      <span>{formatDateTime(h.changed_at)}</span>
                    </div>
                    <div className="flex items-center justify-end gap-1 text-base-content/50">
                      <User className="w-3 h-3" />
                      <span>{h.changed_by_name || "System"}</span>
                      {formatRelativeTime(h.changed_at) && (
                        <span>({formatRelativeTime(h.changed_at)})</span>
                      )}
                    </div>
                  </div>

                  {onInspect && (
                    <div className="tooltip tooltip-top" data-tip="Inspect Full Comparison">
                      <button
                        type="button"
                        onClick={() => onInspect(h)}
                        className="p-2 rounded-xl border border-base-200 hover:border-primary/40 hover:bg-primary/5 text-base-content/65 hover:text-primary cursor-pointer transition-colors"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                    </div>
                  )}

                  {h.product_price_id && onRevisePrice && (
                    <div className="tooltip tooltip-top" data-tip="Revise Current Price">
                      <button
                        type="button"
                        onClick={() => onRevisePrice(h)}
                        className="p-2 rounded-xl border border-base-200 hover:border-amber-500/40 hover:bg-amber-500/10 text-base-content/65 hover:text-amber-600 cursor-pointer transition-colors"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                    </div>
                  )}

                  <div className="tooltip tooltip-top" data-tip="Open Variant Page">
                    <Link
                      to={`/products/variants/${h.variant_id}`}
                      className="p-2 rounded-xl border border-base-200 hover:border-primary/40 hover:bg-base-200 text-base-content/65 hover:text-primary inline-flex transition-colors"
                    >
                      <ExternalLink className="w-4 h-4" />
                    </Link>
                  </div>
                </div>
              </div>

              {/* 4-Metric Comparison Bento */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 text-xs font-mono">
                {[
                  {
                    label: "Selling Price",
                    oldVal: h.old_selling_price,
                    newVal: h.new_selling_price,
                    delta: sellingDelta,
                    style: sellStyle,
                    primary: true,
                  },
                  {
                    label: "MRP",
                    oldVal: h.old_mrp,
                    newVal: h.new_mrp,
                    delta: mrpDelta,
                    style: mrpStyle,
                  },
                  {
                    label: "Landed Cost Price",
                    oldVal: h.old_cost_price,
                    newVal: h.new_cost_price,
                    delta: costDelta,
                    style: costStyle,
                  },
                  {
                    label: "Purchase Price",
                    oldVal: h.old_purchase_price,
                    newVal: h.new_purchase_price,
                    delta: purDelta,
                    style: purStyle,
                  },
                ].map((tile) => {
                  const isChange = tile.delta.kind === "increase" || tile.delta.kind === "decrease";
                  const tileContainer = isChange
                    ? tile.style.tile
                    : tile.primary
                    ? "bg-primary/5 border-primary/20"
                    : "bg-base-200/40 border-base-200";
                  return (
                    <div key={tile.label} className={`p-3 rounded-2xl border space-y-1.5 ${tileContainer}`}>
                      <span
                        className={`text-[10px] font-sans font-bold uppercase block ${
                          isChange ? tile.style.text : tile.primary ? "text-primary" : "text-base-content/55"
                        }`}
                      >
                        {tile.label}
                      </span>
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className={isChange ? "line-through text-base-content/45" : "text-base-content/50"}>
                          {formatCurrency(tile.oldVal)}
                        </span>
                        <ArrowRight className={`w-3 h-3 shrink-0 ${isChange ? tile.style.text : "text-base-content/40"}`} />
                        <span className={`font-black ${tile.primary ? "text-sm" : ""} ${tile.style.text}`}>
                          {formatCurrency(tile.newVal)}
                        </span>
                      </div>
                      {tile.delta.kind === "increase" && (
                        <span className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[10px] font-bold border ${tile.style.pill}`}>
                          <TrendingUp className="w-3 h-3" />
                          +{formatCurrency(tile.delta.diff)}
                          {tile.delta.pct !== null && ` (+${tile.delta.pct}%)`}
                        </span>
                      )}
                      {tile.delta.kind === "decrease" && (
                        <span className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[10px] font-bold border ${tile.style.pill}`}>
                          <TrendingDown className="w-3 h-3" />
                          {formatCurrency(tile.delta.diff)}
                          {tile.delta.pct !== null && ` (${tile.delta.pct}%)`}
                        </span>
                      )}
                      {tile.delta.kind === "initial" && (
                        <span className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[10px] font-bold border ${tile.style.pill}`}>
                          <Sparkles className="w-2.5 h-2.5" /> Initial
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Reason Bar */}
              {h.reason && (
                <div className="px-3.5 py-2 rounded-xl bg-base-200/50 border border-base-200 text-xs flex items-center gap-2">
                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-base-content/50 shrink-0">
                    Reason:
                  </span>
                  <span className="font-medium text-base-content/85">{h.reason}</span>
                </div>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
