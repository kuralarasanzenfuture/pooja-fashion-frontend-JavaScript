import React, { useMemo } from "react";
import { Copy, Check, Printer, ScanBarcode } from "lucide-react";
import { buildBarcodeBitPattern } from "../utils/variantHelper.js";

/**
 * Renders crisp linear barcode SVG bars + code label + app tooltip copy/print actions.
 */
export default function BarcodePreviewBadge({
  barcode = "",
  barcodeType = "INTERNAL",
  isPrimary = false,
  copiedKey = null,
  copyId = null,
  onCopy = null,
  onPrint = null,
  size = "sm", // "sm" | "md" | "lg"
}) {
  const bits = useMemo(() => buildBarcodeBitPattern(barcode), [barcode]);

  if (!barcode) {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-amber-500/10 text-amber-700 dark:text-amber-300 border border-amber-500/20 text-[11px] font-semibold">
        <ScanBarcode className="w-3.5 h-3.5" />
        Pending Barcode
      </span>
    );
  }

  const isLg = size === "lg";
  const isMd = size === "md";
  const svgW = isLg ? 240 : isMd ? 150 : 104;
  const svgH = isLg ? 54 : isMd ? 34 : 22;
  const modW = svgW / bits.length;

  const rects = [];
  let i = 0;
  while (i < bits.length) {
    if (bits[i] === "1") {
      let run = 1;
      while (i + run < bits.length && bits[i + run] === "1") run++;
      rects.push(
        <rect
          key={i}
          x={(i * modW).toFixed(2)}
          y="0"
          width={(run * modW).toFixed(2)}
          height={svgH}
          className="fill-slate-900 dark:fill-slate-100"
        />
      );
      i += run;
    } else {
      i++;
    }
  }

  const isCopied = copiedKey && copyId && copiedKey === copyId;

  if (isLg) {
    return (
      <div className="p-4 rounded-2xl bg-base-100 border border-base-300 shadow-2xs flex flex-col items-center gap-2">
        <div className="w-full flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-base-content/50">
          <span>{barcodeType || "INTERNAL"}</span>
          {isPrimary && (
            <span className="px-2 py-0.5 rounded-full bg-primary/10 text-primary border border-primary/20">
              Primary POS Label
            </span>
          )}
        </div>
        <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-base-300 flex items-center justify-center w-full overflow-hidden">
          <svg
            viewBox={`0 0 ${svgW} ${svgH}`}
            width={svgW}
            height={svgH}
            shapeRendering="crispEdges"
            aria-label={`Barcode ${barcode}`}
          >
            {rects}
          </svg>
        </div>
        <div className="flex items-center gap-2">
          <span className="font-mono text-sm font-bold tracking-[0.16em] text-base-content">
            {barcode}
          </span>
          {onCopy && (
            <div className="tooltip tooltip-top" data-tip={isCopied ? "Copied!" : "Copy barcode"}>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onCopy(barcode, copyId || `bc-${barcode}`);
                }}
                className="p-1 rounded-lg hover:bg-base-200 text-base-content/50 hover:text-primary transition-colors cursor-pointer"
                aria-label="Copy barcode"
              >
                {isCopied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
              </button>
            </div>
          )}
          {onPrint && (
            <div className="tooltip tooltip-top" data-tip="Print garment barcode hang-tag">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onPrint();
                }}
                className="p-1 rounded-lg hover:bg-base-200 text-base-content/50 hover:text-primary transition-colors cursor-pointer"
                aria-label="Print barcode hang-tag"
              >
                <Printer className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="inline-flex items-center gap-2 px-2.5 py-1.5 rounded-xl bg-base-200/60 border border-base-300/80 max-w-full">
      <div className="p-1 rounded bg-white dark:bg-slate-900 border border-base-300/60 shrink-0">
        <svg
          viewBox={`0 0 ${svgW} ${svgH}`}
          width={svgW}
          height={svgH}
          shapeRendering="crispEdges"
          aria-label={`Barcode ${barcode}`}
        >
          {rects}
        </svg>
      </div>
      <div className="flex flex-col min-w-0">
        <div className="flex items-center gap-1">
          <span className="font-mono text-[11px] font-bold text-base-content tracking-wide truncate">
            {barcode}
          </span>
          {onCopy && (
            <div className="tooltip tooltip-top" data-tip={isCopied ? "Copied!" : "Copy barcode"}>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onCopy(barcode, copyId || `bc-${barcode}`);
                }}
                className="text-base-content/40 hover:text-primary transition-colors cursor-pointer shrink-0 p-0.5 rounded"
                aria-label="Copy barcode"
              >
                {isCopied ? <Check className="w-3 h-3 text-emerald-500" /> : <Copy className="w-3 h-3" />}
              </button>
            </div>
          )}
          {onPrint && (
            <div className="tooltip tooltip-top" data-tip="Print barcode tag">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onPrint();
                }}
                className="text-base-content/40 hover:text-primary transition-colors cursor-pointer shrink-0 p-0.5 rounded"
                aria-label="Print barcode tag"
              >
                <Printer className="w-3 h-3" />
              </button>
            </div>
          )}
        </div>
        <span className="text-[9px] font-bold uppercase tracking-wider text-base-content/50">
          {barcodeType || "INTERNAL"}
        </span>
      </div>
    </div>
  );
}
