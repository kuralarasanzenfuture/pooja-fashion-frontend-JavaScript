import React from "react";
import { Link } from "react-router-dom";
import {
  X,
  History,
  ArrowRight,
  Clock,
  User,
  Edit2,
  ExternalLink,
  CheckCircle2,
  XCircle,
  TrendingUp,
  TrendingDown,
  Sparkles,
} from "lucide-react";
import { Button } from "../../../../common/components/ui/buttons/index.js";
import { useModalAnimation } from "../../../../common/hooks/useModalAnimation.js";
import {
  usePriceHistoryByPriceId,
  useProductPriceRecord,
} from "../hooks/usePriceHistory.js";
import {
  PRICE_TYPE_BADGES,
  formatCurrency,
  formatDateTime,
  computePriceDelta,
  computeMarginPct,
  classifyHistoryEvent,
  enrichHistoryWithPriorSnapshots,
  getDeltaStyle,
} from "../utils/priceHistoryHelper.js";

/**
 * PriceHistoryDetailsModal Component
 * Shows full before-vs-after field diff, live margin shift, current price record state (GET /:id),
 * and full audit timeline for this specific product_price_id (GET /:id/history).
 */
export default function PriceHistoryDetailsModal({
  isOpen = false,
  entry = null,
  onClose,
  onRevisePrice,
}) {
  const { isRendered, handleClose, backdropClasses, cardClasses } = useModalAnimation(
    isOpen,
    onClose
  );

  const priceId = entry?.product_price_id || null;
  const { data: recordTimelineResp, isLoading: timelineLoading } = usePriceHistoryByPriceId(
    priceId,
    { limit: 25 },
    { enabled: Boolean(isOpen && priceId) }
  );
  const { data: livePriceResp } = useProductPriceRecord(priceId, {
    enabled: Boolean(isOpen && priceId),
  });

  if (!isRendered || !entry) return null;

  const eventMeta = classifyHistoryEvent(entry);
  const tierMeta = PRICE_TYPE_BADGES[entry.price_type] || {
    label: entry.price_type,
    className: "bg-base-200 text-base-content border-base-300",
  };
  const liveRecord = livePriceResp?.data || livePriceResp || null;
  const timelineRaw = Array.isArray(recordTimelineResp?.data)
    ? recordTimelineResp.data
    : Array.isArray(recordTimelineResp)
    ? recordTimelineResp
    : [];
  const timelineList = enrichHistoryWithPriorSnapshots(timelineRaw);

  const oldMargin = computeMarginPct(entry.old_selling_price, entry.old_cost_price);
  const newMargin = computeMarginPct(entry.new_selling_price, entry.new_cost_price);

  const rows = [
    {
      label: "Selling Price",
      oldVal: entry.old_selling_price,
      newVal: entry.new_selling_price,
      highlight: true,
    },
    { label: "MRP", oldVal: entry.old_mrp, newVal: entry.new_mrp },
    { label: "Cost Price", oldVal: entry.old_cost_price, newVal: entry.new_cost_price },
    { label: "Purchase Price", oldVal: entry.old_purchase_price, newVal: entry.new_purchase_price },
  ];

  return (
    <div
      className={backdropClasses}
      onClick={handleClose}
      role="dialog"
      aria-modal="true"
    >
      <div
        className={`relative w-full max-w-3xl p-0 rounded-3xl bg-base-100 border border-base-300 shadow-2xl overflow-hidden flex flex-col max-h-[92vh] ${cardClasses}`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="relative px-6 py-5 border-b border-base-200 bg-gradient-to-r from-base-200/50 via-base-100 to-base-200/30 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-11 h-11 rounded-2xl bg-primary/10 text-primary border border-primary/20 flex items-center justify-center shrink-0">
              <History className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-base sm:text-lg font-black text-base-content truncate">
                  Audit Entry #{entry.id}
                </h3>
                <span
                  className={`px-2 py-0.5 rounded-full text-[11px] font-bold border ${tierMeta.className}`}
                >
                  {entry.price_type}
                </span>
                <span
                  className={`px-2 py-0.5 rounded-full text-[11px] font-bold border ${eventMeta.badgeClass}`}
                >
                  {eventMeta.label}
                </span>
              </div>
              <p className="text-xs text-base-content/60 truncate mt-0.5">
                {entry.product_name} — {entry.variant_name}
                {entry.variant_sku ? ` (${entry.variant_sku})` : ""}
              </p>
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
          {/* Actor & Timestamp Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div className="p-3.5 rounded-2xl bg-base-200/40 border border-base-200">
              <span className="text-[10px] font-bold uppercase text-base-content/50 flex items-center gap-1">
                <Clock className="w-3 h-3" /> Changed At
              </span>
              <p className="font-bold text-base-content mt-1">{formatDateTime(entry.changed_at)}</p>
            </div>
            <div className="p-3.5 rounded-2xl bg-base-200/40 border border-base-200">
              <span className="text-[10px] font-bold uppercase text-base-content/50 flex items-center gap-1">
                <User className="w-3 h-3" /> Changed By
              </span>
              <p className="font-bold text-base-content mt-1">
                {entry.changed_by_name || "System"}
              </p>
            </div>
            <div className="p-3.5 rounded-2xl bg-base-200/40 border border-base-200">
              <span className="text-[10px] font-bold uppercase text-base-content/50 block">
                Profit Margin Shift
              </span>
              <p className="font-mono font-black text-base-content mt-1">
                {oldMargin !== null ? `${oldMargin}%` : "—"} →{" "}
                <span className="text-primary">{newMargin !== null ? `${newMargin}%` : "—"}</span>
              </p>
            </div>
          </div>

          {entry.reason && (
            <div className="p-3.5 rounded-2xl bg-primary/5 border border-primary/20 text-xs">
              <span className="text-[10px] font-extrabold uppercase tracking-wider text-primary block mb-0.5">
                Audit Reason
              </span>
              <p className="font-semibold text-base-content">{entry.reason}</p>
            </div>
          )}

          {/* Before vs After Table */}
          <div className="rounded-2xl border border-base-300 overflow-hidden">
            <table className="w-full text-left text-xs">
              <thead className="bg-base-200/60 border-b border-base-300 text-[11px] font-bold uppercase tracking-wider text-base-content/65">
                <tr>
                  <th className="py-2.5 px-4">Price Field</th>
                  <th className="py-2.5 px-4">Previous</th>
                  <th className="py-2.5 px-4">Updated</th>
                  <th className="py-2.5 px-4 text-right">Net Delta</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-base-200 font-mono">
                {rows.map((r) => {
                  const delta = computePriceDelta(r.oldVal, r.newVal);
                  const dStyle = getDeltaStyle(delta.kind);
                  return (
                    <tr
                      key={r.label}
                      className={
                        delta.kind === "increase"
                          ? "bg-emerald-500/[0.04]"
                          : delta.kind === "decrease"
                          ? "bg-rose-500/[0.04]"
                          : r.highlight
                          ? "bg-primary/[0.03]"
                          : ""
                      }
                    >
                      <td className="py-2.5 px-4 font-sans font-bold text-base-content">
                        {r.label}
                      </td>
                      <td
                        className={`py-2.5 px-4 ${
                          delta.kind === "increase" || delta.kind === "decrease"
                            ? "line-through text-base-content/45"
                            : "text-base-content/55"
                        }`}
                      >
                        {formatCurrency(r.oldVal)}
                      </td>
                      <td className={`py-2.5 px-4 font-black ${dStyle.text}`}>
                        {formatCurrency(r.newVal)}
                      </td>
                      <td className="py-2.5 px-4 text-right font-bold">
                        {delta.kind === "initial" ? (
                          <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] border ${dStyle.pill}`}>
                            <Sparkles className="w-3 h-3" /> Initial
                          </span>
                        ) : delta.kind === "increase" ? (
                          <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] border ${dStyle.pill}`}>
                            <TrendingUp className="w-3 h-3" />
                            +{formatCurrency(delta.diff)}
                            {delta.pct !== null ? ` (+${delta.pct}%)` : ""}
                          </span>
                        ) : delta.kind === "decrease" ? (
                          <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] border ${dStyle.pill}`}>
                            <TrendingDown className="w-3 h-3" />
                            {formatCurrency(delta.diff)}
                            {delta.pct !== null ? ` (${delta.pct}%)` : ""}
                          </span>
                        ) : (
                          <span className="text-base-content/40">No change</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Linked Live Price Snapshot */}
          {liveRecord && (
            <div className="p-4 rounded-2xl bg-base-200/40 border border-base-300 flex items-center justify-between flex-wrap gap-3 text-xs">
              <div className="space-y-0.5">
                <div className="flex items-center gap-2">
                  <span className="font-extrabold text-base-content">
                    Linked Price Record #{liveRecord.id}
                  </span>
                  {liveRecord.is_active ? (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/15 text-emerald-700 border border-emerald-500/25">
                      <CheckCircle2 className="w-3 h-3" /> Active in POS
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-500/15 text-rose-700 border border-rose-500/25">
                      <XCircle className="w-3 h-3" /> Expired / Inactive
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-base-content/60 font-mono">
                  Current Sell: {formatCurrency(liveRecord.selling_price)} · MRP:{" "}
                  {formatCurrency(liveRecord.mrp)} · Min Floor:{" "}
                  {formatCurrency(liveRecord.min_selling_price)}
                </p>
              </div>
              {onRevisePrice && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  icon={Edit2}
                  onClick={() => {
                    handleClose();
                    onRevisePrice(entry);
                  }}
                >
                  Revise Price
                </Button>
              )}
            </div>
          )}

          {/* Full Revision Timeline for This Price ID */}
          {priceId && (
            <div className="space-y-2.5">
              <span className="text-xs font-extrabold uppercase tracking-wider text-base-content/70 block">
                Full Revision History for Price Record #{priceId} ({timelineList.length})
              </span>

              {timelineLoading ? (
                <div className="h-20 rounded-2xl bg-base-200/50 animate-pulse" />
              ) : timelineList.length === 0 ? (
                <p className="text-xs text-base-content/50">No additional revisions logged.</p>
              ) : (
                <div className="space-y-1.5 max-h-52 overflow-y-auto pr-1">
                  {timelineList.map((item) => {
                    const isCurrent = String(item.id) === String(entry.id);
                    const itemDelta = computePriceDelta(item.old_selling_price, item.new_selling_price);
                    const itemStyle = getDeltaStyle(itemDelta.kind);
                    return (
                      <div
                        key={item.id}
                        className={`p-2.5 rounded-xl border text-xs flex items-center justify-between gap-2 ${
                          isCurrent
                            ? "bg-primary/10 border-primary/30"
                            : "bg-base-100 border-base-200"
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap font-mono text-[11px]">
                            <span className="font-bold text-base-content/60">#{item.id}</span>
                            <span
                              className={
                                itemDelta.kind === "increase" || itemDelta.kind === "decrease"
                                  ? "line-through text-base-content/45"
                                  : "text-base-content/55"
                              }
                            >
                              {formatCurrency(item.old_selling_price)}
                            </span>
                            <ArrowRight className={`w-3 h-3 ${itemStyle.text}`} />
                            <span className={`font-black ${itemStyle.text}`}>
                              {formatCurrency(item.new_selling_price)}
                            </span>
                            {itemDelta.kind === "increase" && (
                              <span className={`inline-flex items-center gap-0.5 px-1.5 py-0.2 rounded text-[9px] font-bold border ${itemStyle.pill}`}>
                                <TrendingUp className="w-2.5 h-2.5" />+{formatCurrency(itemDelta.diff)}
                              </span>
                            )}
                            {itemDelta.kind === "decrease" && (
                              <span className={`inline-flex items-center gap-0.5 px-1.5 py-0.2 rounded text-[9px] font-bold border ${itemStyle.pill}`}>
                                <TrendingDown className="w-2.5 h-2.5" />{formatCurrency(itemDelta.diff)}
                              </span>
                            )}
                            {isCurrent && (
                              <span className="px-1.5 py-0.5 rounded bg-primary text-primary-content text-[9px] font-sans font-bold">
                                Viewing
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-base-content/60 truncate">
                            {item.reason || "No reason"} · {item.changed_by_name || "System"}
                          </p>
                        </div>
                        <span className="text-[10px] font-mono text-base-content/50 shrink-0">
                          {formatDateTime(item.changed_at)}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 bg-base-200/60 border-t border-base-200 flex items-center justify-between gap-2 flex-wrap shrink-0">
          <Button type="button" variant="secondary" size="sm" onClick={handleClose}>
            Close
          </Button>
          <div className="flex items-center gap-2">
            <Link to={`/products/variants/${entry.variant_id}`}>
              <Button type="button" variant="outline" size="sm" icon={ExternalLink}>
                Open Variant Pricing
              </Button>
            </Link>
            {priceId && onRevisePrice && (
              <Button
                type="button"
                variant="primary"
                size="sm"
                icon={Edit2}
                onClick={() => {
                  handleClose();
                  onRevisePrice(entry);
                }}
              >
                Revise Linked Price
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
