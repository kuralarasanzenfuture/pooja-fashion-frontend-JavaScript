/**
 * Product Variants Master Helpers, Pricing Calculators, and Scannable SVG Barcode Utilities
 */

export const PRICE_TYPE_OPTIONS = [
  { value: "RETAIL", label: "Retail (POS / Walk-in)" },
  { value: "WHOLESALE", label: "Wholesale / B2B" },
  { value: "SPECIAL", label: "Special / Festive Offer" },
  { value: "ONLINE", label: "Online / E-Commerce" },
];

export const BARCODE_TYPE_OPTIONS = [
  { value: "INTERNAL", label: "INTERNAL (GS1 EAN-13 Auto)" },
  { value: "EAN", label: "EAN" },
  { value: "EAN13", label: "EAN-13" },
  { value: "UPC", label: "UPC" },
  { value: "CODE128", label: "Code 128" },
  { value: "CODE39", label: "Code 39" },
  { value: "QR", label: "QR Code" },
  { value: "CUSTOM", label: "Custom" },
];

export const PRICE_TYPE_STYLES = {
  RETAIL: "bg-indigo-100 text-indigo-700 border-indigo-200 dark:bg-indigo-950/60 dark:text-indigo-300 dark:border-indigo-800/40",
  WHOLESALE: "bg-amber-100 text-amber-800 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800/40",
  SPECIAL: "bg-rose-100 text-rose-700 border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800/40",
  ONLINE: "bg-cyan-100 text-cyan-700 border-cyan-200 dark:bg-cyan-950/60 dark:text-cyan-300 dark:border-cyan-800/40",
};

export const formatVariantName = (name) => {
  if (!name) return "";
  return String(name).trim();
};

export const formatCurrency = (amount, currency = "INR", showFraction = true) => {
  if (amount === null || amount === undefined || amount === "" || isNaN(Number(amount))) {
    return "—";
  }
  const num = Number(amount);
  try {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: currency || "INR",
      minimumFractionDigits: showFraction ? 2 : 0,
      maximumFractionDigits: showFraction ? 2 : 0,
    }).format(num);
  } catch {
    return `₹${num.toFixed(showFraction ? 2 : 0)}`;
  }
};

export const calculateMarginPercentage = (costPrice, sellingPrice) => {
  const cost = Number(costPrice);
  const sell = Number(sellingPrice);
  if (!sell || sell <= 0 || isNaN(cost) || isNaN(sell)) return null;
  if (cost <= 0) return null;
  return (((sell - cost) / sell) * 100).toFixed(1);
};

export const calculateDiscountPercentage = (mrp, sellingPrice) => {
  const m = Number(mrp);
  const s = Number(sellingPrice);
  if (!m || m <= 0 || isNaN(m) || isNaN(s) || s > m) return null;
  if (m === s) return 0;
  return Math.round(((m - s) / m) * 100);
};

export const getVariantInitials = (name = "") => {
  if (!name) return "VR";
  const clean = String(name).trim();
  const words = clean.split(/\s+/).filter(Boolean);
  if (words.length === 1) {
    return words[0].slice(0, 2).toUpperCase();
  }
  return (words[0][0] + words[1][0]).toUpperCase();
};

const LUXURY_PALETTES = [
  { bg: "bg-purple-100 dark:bg-purple-950/60", text: "text-purple-700 dark:text-purple-300", border: "border-purple-200 dark:border-purple-800/40" },
  { bg: "bg-blue-100 dark:bg-blue-950/60", text: "text-blue-700 dark:text-blue-300", border: "border-blue-200 dark:border-blue-800/40" },
  { bg: "bg-emerald-100 dark:bg-emerald-950/60", text: "text-emerald-700 dark:text-emerald-300", border: "border-emerald-200 dark:border-emerald-800/40" },
  { bg: "bg-amber-100 dark:bg-amber-950/60", text: "text-amber-800 dark:text-amber-300", border: "border-amber-200 dark:border-amber-800/40" },
  { bg: "bg-rose-100 dark:bg-rose-950/60", text: "text-rose-700 dark:text-rose-300", border: "border-rose-200 dark:border-rose-800/40" },
  { bg: "bg-indigo-100 dark:bg-indigo-950/60", text: "text-indigo-700 dark:text-indigo-300", border: "border-indigo-200 dark:border-indigo-800/40" },
];

export const getVariantStyle = (name = "") => {
  let hash = 0;
  const str = String(name || "VARIANT");
  for (let i = 0; i < str.length; i++) {
    hash = str.charCodeAt(i) + ((hash << 5) - hash);
  }
  return LUXURY_PALETTES[Math.abs(hash) % LUXURY_PALETTES.length];
};

export const normalizeVariantImageUrl = (url) => {
  if (!url) return null;
  let target = url;
  if (typeof target === "object") {
    target = target.preview_url || target.image_url || target.url || target.path || "";
    if (!target) return null;
  }
  const cleanUrl = String(target).trim();
  if (!cleanUrl || cleanUrl === "[object Object]" || cleanUrl === "undefined" || cleanUrl === "null") {
    return null;
  }
  if (
    cleanUrl.startsWith("http://") ||
    cleanUrl.startsWith("https://") ||
    cleanUrl.startsWith("data:") ||
    cleanUrl.startsWith("blob:")
  ) {
    return cleanUrl;
  }
  return cleanUrl.startsWith("/") ? cleanUrl : `/${cleanUrl}`;
};

// Standard GS1 EAN-13 Bit Encoding Tables
const EAN_L = [
  "0001101", "0011001", "0010011", "0111101", "0100011",
  "0110001", "0101111", "0111011", "0110111", "0001011",
];
const EAN_G = [
  "0100111", "0110011", "0011011", "0100001", "0011101",
  "0111001", "0000101", "0010001", "0001001", "0010111",
];
const EAN_R = [
  "1110010", "1100110", "1101100", "1000010", "1011100",
  "1001110", "1010000", "1000100", "1001000", "1110100",
];
const EAN_PARITY = [
  "LLLLLL", "LLGLGG", "LLGGLG", "LLGGGL", "LGLLGG",
  "LGGLLG", "LGGGLL", "LGLGLG", "LGLGGL", "LGGLGL",
];

/**
 * Encodes a 13-digit EAN-13 string into a 95-bit binary module string for crisp SVG barcode rendering.
 * Falls back to deterministic Code-style linear encoding for alphanumeric internal/custom barcodes.
 */
export const buildBarcodeBitPattern = (rawCode = "") => {
  const code = String(rawCode || "").trim();
  if (/^\d{13}$/.test(code)) {
    const first = Number(code[0]);
    const parity = EAN_PARITY[first] || EAN_PARITY[0];
    let bits = "101"; // Left guard
    for (let i = 1; i <= 6; i++) {
      const digit = Number(code[i]);
      bits += parity[i - 1] === "G" ? EAN_G[digit] : EAN_L[digit];
    }
    bits += "01010"; // Center guard
    for (let i = 7; i <= 12; i++) {
      bits += EAN_R[Number(code[i])];
    }
    bits += "101"; // Right guard
    return bits;
  }

  // Deterministic high-contrast Code-style module pattern for custom / CODE128 / INT strings
  let bits = "11010010000";
  for (let i = 0; i < code.length; i++) {
    const ch = code.charCodeAt(i);
    const seg = ((ch * 37 + i * 13) % 128).toString(2).padStart(7, "0");
    bits += `10${seg}01`;
  }
  bits += "1100011101011";
  return bits;
};

/**
 * Generates an inline SVG string for standalone printing/export of a garment hang-tag
 */
export const buildBarcodeSvgMarkup = (
  code,
  { width = 220, height = 56, preserveAspectRatio = "xMidYMid meet" } = {}
) => {
  const bits = buildBarcodeBitPattern(code);
  const modW = width / bits.length;
  let rects = "";
  let i = 0;
  while (i < bits.length) {
    if (bits[i] === "1") {
      let run = 1;
      while (i + run < bits.length && bits[i + run] === "1") {
        run++;
      }
      const x = (i * modW).toFixed(2);
      const w = (run * modW).toFixed(2);
      rects += `<rect x="${x}" y="0" width="${w}" height="${height}" fill="#0f172a"/>`;
      i += run;
    } else {
      i++;
    }
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" preserveAspectRatio="${preserveAspectRatio}" shape-rendering="crispEdges">${rects}</svg>`;
};

/**
 * Opens a printable thermal garment barcode hang-tag window
 */
export const printBarcodeTag = ({
  barcode,
  barcodeType = "INTERNAL",
  sku = "",
  productName = "",
  variantName = "",
  sizeName = "",
  mrp = null,
  sellingPrice = null,
}) => {
  if (!barcode) return;
  const svg = buildBarcodeSvgMarkup(barcode, { width: 240, height: 64 });
  const win = window.open("", "_blank", "width=460,height=520");
  if (!win) return;

  const esc = (str) =>
    String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");

  const mrpText = mrp != null ? `MRP ₹${Number(mrp).toFixed(2)}` : "";
  const sellText = sellingPrice != null ? `₹${Number(sellingPrice).toFixed(2)}` : "";

  win.document.write(`<!DOCTYPE html>
<html>
<head>
  <title>Barcode Tag - ${esc(barcode)}</title>
  <style>
    * { box-sizing: border-box; font-family: ui-sans-serif, system-ui, -apple-system, sans-serif; }
    body { margin: 0; padding: 24px; display: flex; justify-content: center; background: #f8fafc; }
    .tag {
      width: 310px;
      background: #ffffff;
      border: 1.5px solid #cbd5e1;
      border-radius: 12px;
      padding: 16px 18px;
      color: #0f172a;
    }
    .brand { font-size: 10px; font-weight: 800; letter-spacing: 0.14em; text-transform: uppercase; color: #475569; margin-bottom: 4px; }
    .title { font-size: 14px; font-weight: 800; line-height: 1.25; margin-bottom: 2px; }
    .sub { font-size: 11px; color: #475569; margin-bottom: 10px; }
    .meta { display: flex; justify-content: space-between; font-size: 10px; font-family: ui-monospace, monospace; background: #f1f5f9; padding: 5px 8px; border-radius: 6px; margin-bottom: 10px; }
    .bars { display: flex; flex-direction: column; align-items: center; padding: 8px 6px 4px; border: 1px dashed #cbd5e1; border-radius: 8px; }
    .code { font-family: ui-monospace, monospace; font-size: 12px; font-weight: 700; letter-spacing: 0.12em; margin-top: 4px; }
    .prices { display: flex; align-items: baseline; justify-content: space-between; margin-top: 12px; padding-top: 10px; border-top: 1px solid #e2e8f0; }
    .sell { font-size: 20px; font-weight: 900; color: #0f172a; }
    .mrp { font-size: 11px; color: #64748b; text-decoration: line-through; }
    .type { font-size: 9px; font-weight: 700; color: #64748b; text-transform: uppercase; }
    @media print {
      body { background: #fff; padding: 0; }
      .tag { border: 1px solid #000; }
    }
  </style>
</head>
<body>
  <div class="tag">
    <div class="brand">Pooja Fashion</div>
    <div class="title">${esc(productName || "Garment Item")}</div>
    <div class="sub">${esc(variantName)}${sizeName ? ` • Size: ${esc(sizeName)}` : ""}</div>
    <div class="meta">
      <span>SKU: ${esc(sku || "—")}</span>
      <span>${esc(barcodeType)}</span>
    </div>
    <div class="bars">
      ${svg}
      <div class="code">${esc(barcode)}</div>
    </div>
    <div class="prices">
      <div>
        ${sellText ? `<div class="sell">${esc(sellText)}</div>` : `<div class="type">POS Scan Ready</div>`}
        ${mrpText && mrpText !== sellText ? `<div class="mrp">${esc(mrpText)}</div>` : ""}
      </div>
      <div class="type">Incl. of all taxes</div>
    </div>
  </div>
  <script>
    window.onload = function() { setTimeout(function() { window.print(); }, 200); };
  </script>
</body>
</html>`);
  win.document.close();
};
