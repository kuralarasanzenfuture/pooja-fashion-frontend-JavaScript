import { Package } from "lucide-react";
import { formatStockQty, getStockStatusMeta } from "../utils/variantHelper.js";

/**
 * Compact, theme-adaptive retail Stock Quantity pill matching Pooja Fashion's
 * high-contrast pill aesthetic across all DaisyUI themes.
 */
export default function StockQtyBadge({
  item = {},
  unitSymbol = "",
  align = "left",
  showSubline = true,
  className = "",
}) {
  const meta = getStockStatusMeta(item);
  const unitText =
    unitSymbol ||
    item.unit?.symbol ||
    item.unit?.code ||
    item.unit_code ||
    item.default_unit?.symbol ||
    item.default_unit?.code ||
    "Pcs";

  const tooltipText = meta.trackStock
    ? `Available: ${formatStockQty(meta.available)} ${unitText} · On Hand: ${formatStockQty(
        meta.onHand
      )} · Reserved: ${formatStockQty(meta.reserved)}${
        meta.damaged > 0 ? ` · Damaged: ${formatStockQty(meta.damaged)}` : ""
      }${meta.locationsCount > 0 ? ` (${meta.locationsCount} loc)` : ""}`
    : "Inventory stock tracking disabled on this item";

  return (
    <div
      className={`tooltip tooltip-top ${align === "right" ? "text-right" : "text-left"} ${className}`}
      data-tip={tooltipText}
    >
      <div
        className={`flex flex-col ${
          align === "right" ? "items-end" : "items-start"
        } gap-1`}
      >
        <span className={`${meta.badgeClass} font-mono tabular-nums`}>
          {meta.trackStock ? (
            <>
              <span>{formatStockQty(meta.available)}</span>
              <span className="font-sans text-[10px] font-bold opacity-95">{unitText}</span>
              {meta.available <= 10 && meta.available > 0 && (
                <span className="font-sans text-[9px] uppercase tracking-wide opacity-90">
                  · Low
                </span>
              )}
              {meta.available <= 0 && (
                <span className="font-sans text-[9px] uppercase tracking-wide opacity-95">
                  · Out
                </span>
              )}
            </>
          ) : (
            <span className="font-sans text-[11px] font-bold">Untracked</span>
          )}
        </span>

        {showSubline && meta.trackStock && (
          <div className="flex flex-wrap items-center gap-1.5 text-[10px] text-base-content/60 font-medium whitespace-nowrap">
            {meta.reserved > 0 ? (
              <span>
                On hand {formatStockQty(meta.onHand)} · {formatStockQty(meta.reserved)} rsv
              </span>
            ) : meta.available <= 0 ? (
              <span className="text-error font-semibold">Out of stock</span>
            ) : meta.available <= 10 ? (
              <span className="text-warning font-semibold">
                Low stock · {meta.locationsCount || 1} loc
              </span>
            ) : (
              <span>
                {meta.locationsCount > 1
                  ? `${meta.locationsCount} locations`
                  : meta.sellable !== meta.available
                  ? `${formatStockQty(meta.sellable)} sellable`
                  : "In stock"}
              </span>
            )}
            {meta.damaged > 0 && (
              <span className="px-1.5 py-0.2 rounded bg-warning/15 text-warning font-bold">
                +{formatStockQty(meta.damaged)} dmg
              </span>
            )}
          </div>
        )}
        {!meta.trackStock && showSubline && (
          <span className="inline-flex items-center gap-1 text-[10px] text-base-content/45">
            <Package className="w-2.5 h-2.5" />
            Non-tracked
          </span>
        )}
      </div>
    </div>
  );
}
