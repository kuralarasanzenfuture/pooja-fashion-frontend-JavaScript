import { useMemo } from "react";
import { buildBarcodeBitPattern } from "../../product-variants/utils/variantHelper.js";
import { buildDeterministicQrMatrix, THERMAL_RECEIPT_LOGO } from "../../../pos/utils/receiptPrint.js";

/**
 * Shared crisp SVG vector barcode renderer (1D linear bars or 2D deterministic QR).
 */
export function BarcodeSvgPreview({
  code = "8900010000123",
  barcodeType = "INTERNAL",
  height = 36,
  width = 180,
  barWidth = null,
  barColor = "#0f172a",
  backgroundColor = "#ffffff",
  showText = true,
  fontSize = 11,
  textAlign = "center",
  quietZone = 6,
  fitContainer = false,
  className = "",
}) {
  const isQr = String(barcodeType || "").toUpperCase() === "QR";
  const bits = useMemo(() => buildBarcodeBitPattern(code || "000000"), [code]);

  if (isQr) {
    return (
      <div
        className={`inline-flex flex-col items-center justify-center rounded-lg ${className}`}
        style={{ backgroundColor, padding: `${Math.max(2, Number(quietZone) || 4)}px` }}
      >
        <QrSvgPreview value={code || "QR"} size={Math.max(30, Number(height) || 54)} color={barColor} />
        {showText && code && (
          <span
            className="font-mono font-bold tracking-wider mt-1 leading-none"
            style={{ color: barColor, fontSize: `${Math.max(7, Number(fontSize) || 10)}px` }}
          >
            {code}
          </span>
        )}
      </div>
    );
  }

  const effectiveWidth = barWidth
    ? Math.max(96, Math.round(bits.length * Number(barWidth) * 0.72))
    : width;
  const modW = bits.length > 0 ? effectiveWidth / bits.length : 1;
  const rects = [];
  let i = 0;
  while (i < bits.length) {
    if (bits[i] === "1") {
      let run = 1;
      while (i + run < bits.length && bits[i + run] === "1") run += 1;
      rects.push(
        <rect
          key={i}
          x={(i * modW).toFixed(2)}
          y="0"
          width={(run * modW).toFixed(2)}
          height={height}
          fill={barColor}
        />
      );
      i += run;
    } else {
      i += 1;
    }
  }

  const alignClass =
    textAlign === "left" ? "text-left" : textAlign === "right" ? "text-right" : "text-center";

  return (
    <div
      className={`${fitContainer ? "flex flex-col w-full h-full min-h-0" : "inline-flex flex-col rounded-lg max-w-full"} ${className}`}
      style={{
        backgroundColor,
        padding: fitContainer
          ? `0 ${Math.max(0, Math.min(12, Number(quietZone) || 0))}px`
          : `${Math.max(4, Number(quietZone) || 6)}px ${Math.max(4, Number(quietZone) || 8)}px`,
      }}
    >
      <div
        className={`max-w-full flex justify-center items-center ${
          fitContainer ? "w-full flex-1 min-h-0 overflow-hidden" : "overflow-x-auto"
        }`}
      >
        <svg
          viewBox={`0 0 ${effectiveWidth} ${height}`}
          width={fitContainer ? "100%" : barWidth ? effectiveWidth : "100%"}
          height={fitContainer ? "100%" : height}
          preserveAspectRatio={fitContainer ? "xMidYMid meet" : "none"}
          shapeRendering="crispEdges"
          className={fitContainer ? "w-full max-w-full max-h-full" : barWidth ? "shrink-0" : "w-full shrink-0"}
          style={fitContainer ? { maxHeight: `${height}px` } : { height: `${height}px` }}
          aria-label={`Barcode ${code}`}
        >
          {rects}
        </svg>
      </div>
      {showText && (
        <span
          className={`font-mono font-bold tracking-widest leading-none shrink-0 ${
            fitContainer ? "mt-0.5" : "mt-1.5"
          } whitespace-nowrap truncate ${alignClass}`}
          style={{ color: barColor, fontSize: `${Math.max(6.5, Number(fontSize) || 10)}px` }}
        >
          {code}
        </span>
      )}
    </div>
  );
}

/**
 * Shared crisp QR code SVG renderer.
 */
export function QrSvgPreview({ value, size = 34, color = "#0f172a" }) {
  const grid = useMemo(() => buildDeterministicQrMatrix(value || "POOJAFASHION"), [value]);
  const n = grid.length;
  const cell = size / n;
  return (
    <svg
      viewBox={`0 0 ${size} ${size}`}
      width={size}
      height={size}
      shapeRendering="crispEdges"
      aria-label="Label QR"
    >
      {grid.map((row, r) =>
        row.map((on, c) =>
          on ? (
            <rect
              key={`${r}-${c}`}
              x={(c * cell).toFixed(2)}
              y={(r * cell).toFixed(2)}
              width={cell.toFixed(2)}
              height={cell.toFixed(2)}
              fill={color}
            />
          ) : null
        )
      )}
    </svg>
  );
}

/**
 * Shared visual miniature preview for Label Templates.
 */
export function LabelTemplateVisualPreview({
  template,
  businessName = "POOJA FASHION SHOP",
  sampleProduct = "Kanjivaram Pure Silk Saree",
  sampleVariation = "Crimson Gold · Free",
  sampleSku = "PF-KAN-1042",
  sampleBarcode = "8900011042128",
  samplePrice = "₹4,950",
  compact = false,
}) {
  const w = Math.max(15, Number(template?.label_width_mm) || 50);
  const h = Math.max(10, Number(template?.label_height_mm) || 25);
  const isTiny = h <= 16 || w <= 26;
  const barH = isTiny
    ? Math.min(18, Math.max(12, Number(template?.barcode_height) || 16))
    : Math.min(44, Math.max(18, Number(template?.barcode_height) || 26));
  const scaleFactor = compact ? 0.85 : 1;

  return (
    <div
      className={`mx-auto bg-white text-slate-900 rounded-lg flex flex-col items-center justify-between text-center overflow-hidden shadow-xs ${
        template?.show_label_border !== false
          ? "border border-dashed border-slate-400"
          : "border border-slate-200"
      }`}
      style={{
        width: compact ? "100%" : `${w}mm`,
        maxWidth: "100%",
        aspectRatio: `${w} / ${h}`,
        padding: isTiny ? "1mm 1.5mm" : "1.5mm 2mm",
        gap: isTiny ? "1px" : "2px",
      }}
    >
      <div className="w-full flex flex-col items-center shrink-0" style={{ gap: isTiny ? "1px" : "2px" }}>
        {(template?.show_business_image || template?.show_business_name !== false) && (
          <div className="flex items-center justify-center gap-1 w-full overflow-hidden shrink-0">
            {template?.show_business_image && (
              <img
                src={THERMAL_RECEIPT_LOGO}
                alt=""
                className="rounded-full object-cover border border-slate-200 shrink-0"
                style={{
                  width: `${Math.round((Number(template?.business_image_size) || 18) * scaleFactor)}px`,
                  height: `${Math.round((Number(template?.business_image_size) || 18) * scaleFactor)}px`,
                }}
              />
            )}
            {template?.show_business_name !== false && (
              <span
                className="font-black uppercase tracking-tight text-slate-900 leading-[1.15] truncate"
                style={{ fontSize: `${Math.round((Number(template?.business_name_size) || 9) * scaleFactor)}px` }}
              >
                {(template?.custom_business_name || "").trim() || businessName}
              </span>
            )}
          </div>
        )}

        {template?.show_product_name && (
          <div
            className="font-bold text-slate-800 leading-[1.15] truncate max-w-full shrink-0"
            style={{ fontSize: `${Math.round((Number(template?.product_name_size) || 9) * scaleFactor)}px` }}
          >
            {sampleProduct}
          </div>
        )}

        {template?.show_variation && (
          <div
            className="font-semibold text-slate-500 leading-[1.14] truncate max-w-full shrink-0"
            style={{ fontSize: `${Math.round((Number(template?.variation_size) || 8) * scaleFactor)}px` }}
          >
            {sampleVariation}
          </div>
        )}

        {template?.show_price !== false && template?.price_group !== "NONE" && (
          <div
            className="font-extrabold text-slate-900 leading-[1.15] whitespace-nowrap shrink-0"
            style={{ fontSize: `${Math.round((Number(template?.price_size) || 10) * scaleFactor)}px` }}
          >
            {samplePrice}
          </div>
        )}
      </div>

      {(template?.show_barcode !== false || template?.show_qr_code) && (
        <div className="flex items-center justify-center gap-1.5 w-full max-w-full shrink-0 my-auto">
          {template?.show_barcode !== false && (
            <div className="w-[92%] max-w-[165px]">
              <BarcodeSvgPreview
                code={sampleBarcode}
                height={Math.round(barH * scaleFactor)}
                width={150}
                fontSize={isTiny ? 7 : 8}
                quietZone={1}
              />
            </div>
          )}
          {template?.show_qr_code && (
            <QrSvgPreview
              value={`${sampleBarcode}|${sampleSku}`}
              size={Math.round((Number(template?.qr_size) || 28) * scaleFactor)}
            />
          )}
        </div>
      )}

      {(template?.show_sku || template?.show_packing_date) && (
        <div className="w-full flex items-center justify-between gap-1 font-mono text-slate-500 font-semibold leading-none shrink-0 text-[8px]">
          <span>{template?.show_sku ? sampleSku : ""}</span>
          <span>{template?.show_packing_date ? "14/12/2026" : ""}</span>
        </div>
      )}
    </div>
  );
}
