import {
  buildBarcodeSvgMarkup,
  normalizeVariantImageUrl,
} from "../../product-variants/utils/variantHelper.js";
import { THERMAL_RECEIPT_LOGO, buildQrSvgMarkup } from "../../../pos/utils/receiptPrint.js";

export const LABEL_PRINT_STORAGE_KEY = "pooja_fashion_barcode_label_settings_v2";

const makeRollPreset = (
  w,
  h,
  useCase,
  {
    id = `roll_${w}x${h}`,
    recommended = false,
    firstChoice = false,
    recommendedPatch = null,
    category = "thermal",
  } = {}
) => ({
  id,
  label: `${w} × ${h} mm — ${useCase}`,
  shortLabel: `${w} × ${h} mm`,
  dimensionsText: `${w} × ${h} mm`,
  useCase,
  mode: "roll",
  category,
  recommended,
  firstChoice,
  recommendedPatch,
  cols: 1,
  rows: 1,
  perSheet: 1,
  pageSize: `${w}mm ${h}mm`,
  pageMarginMm: 0,
  gapMm: 0,
  labelWidthMm: w,
  labelHeightMm: h,
});

export const RECOMMENDED_TEXTILE_PRESETS = Object.freeze([
  makeRollPreset(50, 25, "Barcode + price", {
    recommended: true,
    firstChoice: true,
    category: "recommended",
    recommendedPatch: {
      showBusinessName: true,
      businessNameSize: 9,
      showProductName: false,
      showVariation: false,
      showSku: false,
      showPrice: true,
      priceSize: 10,
      showBarcode: true,
      barcodeHeight: 28,
      showQrCode: false,
      showBusinessImage: false,
      showPackingDate: false,
    },
  }),
  makeRollPreset(50, 30, "Barcode + product + size + colour", {
    recommended: true,
    firstChoice: true,
    category: "recommended",
    recommendedPatch: {
      showBusinessName: true,
      businessNameSize: 9,
      showProductName: true,
      productNameSize: 9,
      showVariation: true,
      variationSize: 8,
      showSku: false,
      showPrice: true,
      priceSize: 10,
      showBarcode: true,
      barcodeHeight: 26,
      showQrCode: false,
      showBusinessImage: false,
      showPackingDate: false,
    },
  }),
  makeRollPreset(25, 15, "Small garment tags", {
    recommended: true,
    category: "recommended",
    recommendedPatch: {
      showBusinessName: false,
      showProductName: false,
      showVariation: false,
      showSku: false,
      showPrice: true,
      priceSize: 7,
      showBarcode: true,
      barcodeHeight: 18,
      showQrCode: false,
      showBusinessImage: false,
      showPackingDate: false,
    },
  }),
  makeRollPreset(38, 25, "Regular clothing barcode", {
    recommended: true,
    category: "recommended",
    recommendedPatch: {
      showBusinessName: true,
      businessNameSize: 8,
      showProductName: true,
      productNameSize: 8,
      showVariation: false,
      showSku: true,
      skuSize: 7,
      showPrice: true,
      priceSize: 9,
      showBarcode: true,
      barcodeHeight: 24,
      showQrCode: false,
      showBusinessImage: false,
      showPackingDate: false,
    },
  }),
  makeRollPreset(50, 50, "Detailed garment information", {
    recommended: true,
    category: "recommended",
    recommendedPatch: {
      showBusinessName: true,
      businessNameSize: 11,
      showProductName: true,
      productNameSize: 11,
      showVariation: true,
      variationSize: 10,
      showSku: true,
      skuSize: 9,
      showPrice: true,
      priceSize: 12,
      showBarcode: true,
      barcodeHeight: 36,
      showQrCode: false,
      showBusinessImage: true,
      businessImageSize: 24,
      showPackingDate: true,
      packingDateSize: 9,
    },
  }),
  makeRollPreset(75, 50, "Larger garment tags", {
    recommended: true,
    category: "recommended",
    recommendedPatch: {
      showBusinessName: true,
      businessNameSize: 12,
      showProductName: true,
      productNameSize: 12,
      showVariation: true,
      variationSize: 10,
      showSku: true,
      skuSize: 9,
      showPrice: true,
      priceSize: 13,
      showBarcode: true,
      barcodeHeight: 42,
      showQrCode: true,
      qrSize: 36,
      showBusinessImage: true,
      businessImageSize: 28,
      showPackingDate: true,
      packingDateSize: 9,
    },
  }),
]);

const STANDARD_THERMAL_CATALOG = [
  makeRollPreset(15, 15, "Tiny product labels"),
  makeRollPreset(25, 10, "Small barcode tags"),
  // 25x15 included in RECOMMENDED_TEXTILE_PRESETS
  makeRollPreset(25, 25, "Compact square labels"),
  makeRollPreset(30, 15, "Small retail products"),
  makeRollPreset(32, 20, "Retail barcode stickers"),
  makeRollPreset(38, 15, "Compact price labels"),
  // 38x25 included in RECOMMENDED_TEXTILE_PRESETS
  makeRollPreset(38, 38, "Square product labels"),
  makeRollPreset(40, 20, "Small retail labels"),
  makeRollPreset(40, 30, "Product information"),
  makeRollPreset(50, 20, "Compact product labels"),
  // 50x25, 50x30 included in RECOMMENDED_TEXTILE_PRESETS
  makeRollPreset(50, 38, "Larger retail labels"),
  // 50x50 included in RECOMMENDED_TEXTILE_PRESETS
  makeRollPreset(60, 30, "Product information labels"),
  makeRollPreset(60, 40, "Product and inventory labels"),
  makeRollPreset(75, 25, "Wide product labels"),
  makeRollPreset(75, 38, "Product information"),
  // 75x50 included in RECOMMENDED_TEXTILE_PRESETS
  makeRollPreset(75, 75, "Large product labels"),
  makeRollPreset(100, 50, "Warehouse/product labels"),
  makeRollPreset(100, 75, "Large product labels"),
  makeRollPreset(100, 100, "Square warehouse labels"),
  makeRollPreset(100, 150, "Courier/shipping labels"),
];

export const LABEL_SHEET_PRESETS = Object.freeze([
  ...RECOMMENDED_TEXTILE_PRESETS,
  ...STANDARD_THERMAL_CATALOG,
  {
    id: "roll_2up_102x25",
    label: "Thermal Roll — 2-Up 50×25mm (102 × 25 mm)",
    shortLabel: "2-Up 50×25 mm",
    dimensionsText: "102 × 25 mm (2-Up)",
    useCase: "Dual roll printer (50×25 mm × 2)",
    mode: "sheet",
    category: "multi_roll",
    cols: 2,
    rows: 1,
    perSheet: 2,
    pageSize: "102mm 25mm",
    pageMarginMm: 1,
    gapMm: 2,
    labelWidthMm: 49,
    labelHeightMm: 23,
  },
  {
    id: "roll_2up_78x25",
    label: "Thermal Roll — 2-Up 38×25mm (78 × 25 mm)",
    shortLabel: "2-Up 38×25 mm",
    dimensionsText: "78 × 25 mm (2-Up)",
    useCase: "Dual roll printer (38×25 mm × 2)",
    mode: "sheet",
    category: "multi_roll",
    cols: 2,
    rows: 1,
    perSheet: 2,
    pageSize: "78mm 25mm",
    pageMarginMm: 1,
    gapMm: 2,
    labelWidthMm: 37,
    labelHeightMm: 23,
  },
  {
    id: "sheet_50_a4",
    label: "50 Labels per Sheet (A4 · 5 × 10)",
    shortLabel: "50 / Sheet (5 × 10)",
    dimensionsText: "38 × 27 mm (A4)",
    useCase: "A4 sticker sheet",
    mode: "sheet",
    category: "a4",
    cols: 5,
    rows: 10,
    perSheet: 50,
    pageSize: "A4 portrait",
    pageMarginMm: 5,
    gapMm: 2,
    labelWidthMm: 38,
    labelHeightMm: 27,
  },
  {
    id: "sheet_40_a4",
    label: "40 Labels per Sheet (A4 · 5 × 8)",
    shortLabel: "40 / Sheet (5 × 8)",
    dimensionsText: "38 × 34 mm (A4)",
    useCase: "A4 sticker sheet",
    mode: "sheet",
    category: "a4",
    cols: 5,
    rows: 8,
    perSheet: 40,
    pageSize: "A4 portrait",
    pageMarginMm: 5,
    gapMm: 2.5,
    labelWidthMm: 38,
    labelHeightMm: 34,
  },
  {
    id: "sheet_30_a4",
    label: "30 Labels per Sheet (A4 · 3 × 10)",
    shortLabel: "30 / Sheet (3 × 10)",
    dimensionsText: "64 × 27 mm (A4)",
    useCase: "A4 sticker sheet",
    mode: "sheet",
    category: "a4",
    cols: 3,
    rows: 10,
    perSheet: 30,
    pageSize: "A4 portrait",
    pageMarginMm: 6,
    gapMm: 2.5,
    labelWidthMm: 64,
    labelHeightMm: 27,
  },
  {
    id: "sheet_24_a4",
    label: "24 Labels per Sheet (A4 · 3 × 8)",
    shortLabel: "24 / Sheet (3 × 8)",
    dimensionsText: "64 × 34 mm (A4)",
    useCase: "A4 sticker sheet",
    mode: "sheet",
    category: "a4",
    cols: 3,
    rows: 8,
    perSheet: 24,
    pageSize: "A4 portrait",
    pageMarginMm: 6,
    gapMm: 3,
    labelWidthMm: 64,
    labelHeightMm: 34,
  },
  {
    id: "sheet_20_a4",
    label: "20 Labels per Sheet (A4 · 2 × 10)",
    shortLabel: "20 / Sheet (2 × 10)",
    dimensionsText: "94 × 27 mm (A4)",
    useCase: "A4 sticker sheet",
    mode: "sheet",
    category: "a4",
    cols: 2,
    rows: 10,
    perSheet: 20,
    pageSize: "A4 portrait",
    pageMarginMm: 8,
    gapMm: 3,
    labelWidthMm: 94,
    labelHeightMm: 27,
  },
  {
    id: "sheet_12_a4",
    label: "12 Labels per Sheet (A4 · 2 × 6)",
    shortLabel: "12 / Sheet (2 × 6)",
    dimensionsText: "94 × 44 mm (A4)",
    useCase: "A4 sticker sheet",
    mode: "sheet",
    category: "a4",
    cols: 2,
    rows: 6,
    perSheet: 12,
    pageSize: "A4 portrait",
    pageMarginMm: 8,
    gapMm: 4,
    labelWidthMm: 94,
    labelHeightMm: 44,
  },
]);

export const SELLING_PRICE_GROUPS = Object.freeze([
  { value: "RETAIL", label: "Retail Price (POS)" },
  { value: "WHOLESALE", label: "Wholesale / B2B" },
  { value: "MRP", label: "MRP Only" },
  { value: "MIN_SELLING", label: "Min Selling Price" },
  { value: "NONE", label: "None (Hide Price)" },
]);

export const DEFAULT_LABEL_CONFIG = Object.freeze({
  presetId: "roll_50x25",
  labelWidthMm: null,
  labelHeightMm: null,
  printTarget: "sheet", // "sheet" (pack exact mm tags onto A4 pages) | "roll" (1 label per roll feed)
  contentAlign: "center", // "left" | "center" | "right"
  labelPaddingMm: 1.5,
  elementGapPx: 2,
  barcodeNumGapPx: 2,
  sheetGapMm: 2.5,
  showBusinessImage: false,
  businessImageSize: 20,
  imageSource: "company_logo", // "company_logo" | "product_image"
  showBarcode: true,
  barcodeHeight: 28,
  showQrCode: false,
  qrSize: 34,
  showProductName: true,
  productNameSize: 9,
  showSku: false,
  skuSize: 8,
  showVariation: true,
  variationSize: 8,
  showPrice: true,
  priceSize: 10,
  showBusinessName: true,
  businessNameSize: 9,
  customBusinessName: "",
  showPackingDate: false,
  packingDateSize: 8,
  showLabelBorder: true,
});

const LEGAL_SUFFIX_REGEX =
  /(?:\s*,?\s*\b(?:private\s+limited|pvt\.?\s*ltd\.?|limited|ltd\.?)\b)+\s*$/i;

/**
 * Resolves concise store name for barcode tags (prefers display/trade name over legalName
 * and strips "Private Limited" / "Pvt Ltd" corporate suffixes).
 */
export const resolveLabelBusinessName = (companyDoc, fallback = "POOJA FASHION TEXTILES") => {
  const raw =
    companyDoc?.displayName ||
    companyDoc?.display_name ||
    companyDoc?.companyName ||
    companyDoc?.company_name ||
    companyDoc?.name ||
    companyDoc?.legalName ||
    companyDoc?.legal_name ||
    "";
  const cleaned = String(raw).replace(LEGAL_SUFFIX_REGEX, "").trim();
  return cleaned || fallback;
};

export const getLabelPrintConfig = () => {
  try {
    const raw = localStorage.getItem(LABEL_PRINT_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_LABEL_CONFIG };
    const parsed = JSON.parse(raw);
    const validPreset = LABEL_SHEET_PRESETS.some((p) => p.id === parsed?.presetId);
    return {
      ...DEFAULT_LABEL_CONFIG,
      ...(parsed || {}),
      presetId: validPreset ? parsed.presetId : DEFAULT_LABEL_CONFIG.presetId,
    };
  } catch {
    return { ...DEFAULT_LABEL_CONFIG };
  }
};

export const saveLabelPrintConfig = (config) => {
  const next = { ...DEFAULT_LABEL_CONFIG, ...(config || {}) };
  try {
    localStorage.setItem(LABEL_PRINT_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore storage errors
  }
  return next;
};

export const getPresetById = (presetId) =>
  LABEL_SHEET_PRESETS.find((p) => p.id === presetId) || LABEL_SHEET_PRESETS[0];

/**
 * Computes consistent physical padding, line gaps, alignment, and safe fitted barcode height
 * so both live preview and printed PDF/thermal tags share identical balanced typography.
 */
export const resolveLabelGeometryMetrics = (config = DEFAULT_LABEL_CONFIG, widthMm = 50, heightMm = 25) => {
  const wMm = Math.max(15, Number(widthMm) || 50);
  const hMm = Math.max(10, Number(heightMm) || 25);
  const isTiny = hMm <= 16 || wMm <= 26;
  const isCompact = !isTiny && (hMm <= 31 || wMm <= 45);

  const rawPad = config?.labelPaddingMm != null && config?.labelPaddingMm !== ""
    ? Number(config.labelPaddingMm)
    : isTiny
    ? 0.8
    : isCompact
    ? 1.5
    : 2.0;
  const padMm = Math.max(0.4, Math.min(6, Number.isNaN(rawPad) ? 1.5 : rawPad));
  const padVMm = Number((padMm * 0.9).toFixed(2));
  const padHMm = Number(padMm.toFixed(2));

  const rawLineGap = config?.elementGapPx != null && config?.elementGapPx !== ""
    ? Number(config.elementGapPx)
    : isTiny
    ? 1
    : 2;
  const elementGapPx = Math.max(0, Math.min(10, Number.isNaN(rawLineGap) ? 2 : rawLineGap));

  const rawNumGap = config?.barcodeNumGapPx != null && config?.barcodeNumGapPx !== ""
    ? Number(config.barcodeNumGapPx)
    : isTiny
    ? 1
    : 2;
  const barcodeNumGapPx = Math.max(0.5, Math.min(8, Number.isNaN(rawNumGap) ? 2 : rawNumGap));

  const align = ["left", "center", "right"].includes(config?.contentAlign)
    ? config.contentAlign
    : "center";
  const flexAlign = align === "left" ? "flex-start" : align === "right" ? "flex-end" : "center";
  const justifyCss = align === "left" ? "flex-start" : align === "right" ? "flex-end" : "center";

  // Available vertical px inside sticker at CSS 96 DPI (1mm = 3.7795px)
  const pxPerMm = 96 / 25.4;
  const innerHeightPx = Math.max(24, (hMm - padVMm * 2) * pxPerMm);
  const headerLinesPx =
    (config.showBusinessImage || config.showBusinessName
      ? Math.max(
          config.showBusinessImage ? Number(config.businessImageSize) || 18 : 0,
          config.showBusinessName ? (Number(config.businessNameSize) || 9) * 1.18 : 0
        ) + elementGapPx
      : 0) +
    (config.showProductName ? (Number(config.productNameSize) || 9) * 1.18 + elementGapPx : 0) +
    (config.showVariation ? (Number(config.variationSize) || 8) * 1.16 + elementGapPx : 0) +
    (config.showPrice ? (Number(config.priceSize) || 10) * 1.18 + elementGapPx : 0);
  const footerPx =
    config.showSku || config.showPackingDate
      ? Math.max(Number(config.skuSize) || 8, Number(config.packingDateSize) || 8) * 1.15 + 3
      : 0;
  const codeNumFontPx = isTiny ? 6.5 : 8.5;
  const codeOverheadPx = codeNumFontPx + barcodeNumGapPx + 3;
  const maxAvailBarsPx = Math.max(12, Math.floor(innerHeightPx - headerLinesPx - footerPx - codeOverheadPx));
  const requestedBarH = Number(config.barcodeHeight) || (isTiny ? 16 : isCompact ? 24 : 28);
  const barHeightPx = Math.max(12, Math.min(requestedBarH, maxAvailBarsPx));

  return {
    isTiny,
    isCompact,
    padVMm,
    padHMm,
    padCss: `${padVMm}mm ${padHMm}mm`,
    elementGapPx,
    barcodeNumGapPx,
    align,
    flexAlign,
    justifyCss,
    codeNumFontPx,
    barHeightPx,
  };
};

/**
 * Resolves effective grid geometry for printing/previewing a label preset either packed onto
 * A4 sheets ("sheet") or as continuous die-cut thermal roll tags ("roll").
 * Custom Width (mm), Height (mm), and Sheet Gap (mm) override preset dimensions cleanly.
 */
export const resolveEffectiveLabelLayout = (
  preset,
  printTarget = "sheet",
  customDims = null
) => {
  const safePreset = preset || LABEL_SHEET_PRESETS[0];
  const wMm = Math.max(15, Math.min(210, Number(customDims?.widthMm) || safePreset.labelWidthMm || 50));
  const hMm = Math.max(10, Math.min(297, Number(customDims?.heightMm) || safePreset.labelHeightMm || 25));
  const customGap =
    customDims?.gapMm != null && customDims?.gapMm !== "" && !Number.isNaN(Number(customDims.gapMm))
      ? Math.max(0, Math.min(12, Number(customDims.gapMm)))
      : null;
  const isCustomSize =
    Boolean(customDims?.widthMm || customDims?.heightMm || customGap !== null) &&
    (wMm !== safePreset.labelWidthMm ||
      hMm !== safePreset.labelHeightMm ||
      (customGap !== null && customGap !== (safePreset.gapMm ?? 2)));
  const isSheetMode = safePreset.mode === "sheet" || printTarget !== "roll";

  if (!isSheetMode) {
    return {
      isSheetMode: false,
      cols: 1,
      rows: 1,
      perSheet: 1,
      gapMm: 0,
      pageMarginMm: 0,
      pageSize: `${wMm}mm ${hMm}mm`,
      cellWidthMm: wMm,
      cellHeightMm: hMm,
    };
  }

  if (safePreset.mode === "sheet" && !isCustomSize) {
    return {
      isSheetMode: true,
      cols: safePreset.cols,
      rows: safePreset.rows,
      perSheet: safePreset.perSheet,
      gapMm: customGap ?? safePreset.gapMm ?? 2,
      pageMarginMm: safePreset.pageMarginMm ?? 6,
      pageSize: safePreset.pageSize || "A4 portrait",
      cellWidthMm: wMm,
      cellHeightMm: hMm,
    };
  }

  // Pack custom thermal mm dimensions cleanly onto safe 196mm x 283mm A4 printable area
  const gapMm = customGap ?? (wMm <= 26 ? 1.5 : 2.5);
  const cols = Math.max(1, Math.min(8, Math.floor((196 + gapMm) / (wMm + gapMm))));
  const rows = Math.max(1, Math.min(18, Math.floor((283 + gapMm) / (hMm + gapMm))));
  return {
    isSheetMode: true,
    cols,
    rows,
    perSheet: cols * rows,
    gapMm,
    pageMarginMm: 6,
    pageSize: "A4 portrait",
    cellWidthMm: wMm,
    cellHeightMm: hMm,
  };
};

const fmtPriceNum = (n) => {
  const num = Number(n);
  if (n === null || n === undefined || n === "" || Number.isNaN(num)) return "";
  return `₹${num.toLocaleString("en-IN", {
    minimumFractionDigits: num % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;
};

export const resolveLabelPriceDisplay = (item, priceGroup = "RETAIL") => {
  const grp = String(priceGroup || item?.priceGroup || "RETAIL").toUpperCase();
  if (grp === "NONE") {
    return { label: "", mrpLabel: "", primaryValue: null };
  }
  const retail = item?.retailPrice ?? item?.active_retail_price ?? null;
  const wholesale = item?.wholesalePrice ?? item?.active_wholesale_price ?? null;
  const mrp = item?.mrp ?? item?.active_mrp ?? null;
  const minSell = item?.minSellingPrice ?? item?.active_min_selling_price ?? null;

  let chosen;
  let prefix;
  if (grp === "WHOLESALE") {
    chosen = wholesale ?? retail ?? mrp;
    prefix = "W/S ";
  } else if (grp === "MRP") {
    chosen = mrp ?? retail;
    prefix = "MRP ";
  } else if (grp === "MIN_SELLING") {
    chosen = minSell ?? retail ?? mrp;
    prefix = "Offer ";
  } else {
    chosen = retail ?? mrp ?? wholesale;
    prefix = mrp != null && chosen != null && Number(mrp) === Number(chosen) ? "MRP " : "";
  }

  const label = chosen != null ? `${prefix}${fmtPriceNum(chosen)}` : "";
  const mrpLabel =
    mrp != null && chosen != null && Number(mrp) > Number(chosen)
      ? `MRP ${fmtPriceNum(mrp)}`
      : "";

  return { label, mrpLabel, primaryValue: chosen };
};

export const formatPackingDate = (iso) => {
  if (!iso) return "";
  try {
    const m = String(iso).match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (m) return `${m[3]}/${m[2]}/${m[1]}`;
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return String(iso);
    return d.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    });
  } catch {
    return String(iso);
  }
};

export const normalizeVariantToLabelQueueItem = (v, overrides = {}) => {
  if (!v) return null;
  const barcode = v.primary_barcode || v.barcode || "";
  const variationParts = [v.color_name || v.color?.name, v.size_name || v.size?.name].filter(
    Boolean
  );
  const variationText =
    variationParts.join(" · ") || v.variant_name || v.name || "";

  return {
    uid: `var-${v.id}-${barcode || "nobc"}`,
    variantId: v.id ? Number(v.id) : null,
    productId: v.product_id ? Number(v.product_id) : null,
    companyId: v.company_id ? Number(v.company_id) : null,
    productName: v.product_name || v.product?.name || v.variant_name || `Variant #${v.id}`,
    variantName: variationText,
    sku: v.sku || v.variant_code || "",
    barcode,
    barcodeType: v.primary_barcode_type || v.barcode_type || "INTERNAL",
    imageUrl: normalizeVariantImageUrl(v.default_image),
    retailPrice: v.active_retail_price ?? null,
    wholesalePrice: v.active_wholesale_price ?? null,
    mrp: v.active_mrp ?? null,
    minSellingPrice: v.active_min_selling_price ?? null,
    qty: 10,
    packingDate: "",
    priceGroup: "RETAIL",
    ...overrides,
  };
};

export const normalizeBarcodeRowToLabelQueueItem = (row, overrides = {}) => {
  if (!row) return null;
  const variationParts = [
    row.variant?.color?.name,
    row.variant?.size?.name,
  ].filter(Boolean);
  const variationText =
    variationParts.join(" · ") || row.variant?.name || "";

  return {
    uid: `bc-${row.id || row.variant_id}-${row.barcode}`,
    variantId: row.variant_id ? Number(row.variant_id) : null,
    productId: row.product_id ? Number(row.product_id) : null,
    companyId: row.company_id ? Number(row.company_id) : null,
    productName: row.product?.name || row.variant?.name || `Product #${row.product_id || ""}`,
    variantName: variationText,
    sku: row.variant?.sku || row.variant?.code || "",
    barcode: row.barcode || "",
    barcodeType: row.barcode_type || "INTERNAL",
    imageUrl: null,
    retailPrice: null,
    wholesalePrice: null,
    mrp: null,
    minSellingPrice: null,
    qty: 10,
    packingDate: "",
    priceGroup: "RETAIL",
    ...overrides,
  };
};

const esc = (str) =>
  String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

/**
 * Expands queued product items by their requested label count and opens a
 * calibrated multi-copy print layout (A4 multi-up sticker sheet OR continuous thermal roll).
 */
export const printBarcodeLabelsSheet = ({
  items = [],
  config = DEFAULT_LABEL_CONFIG,
  businessName = "POOJA FASHION TEXTILES",
  businessLogoUrl = THERMAL_RECEIPT_LOGO,
} = {}) => {
  const validItems = items.filter((it) => Number(it.qty) > 0 && (it.barcode || config.showQrCode));
  if (validItems.length === 0) return;

  const preset = getPresetById(config.presetId);
  const layout = resolveEffectiveLabelLayout(preset, config.printTarget, {
    widthMm: config.labelWidthMm,
    heightMm: config.labelHeightMm,
    gapMm: config.sheetGapMm,
  });
  const geo = resolveLabelGeometryMetrics(config, layout.cellWidthMm, layout.cellHeightMm);
  const effectivePad = geo.padCss;
  const effectiveBarHeight = geo.barHeightPx;
  const expanded = [];

  for (const item of validItems) {
    const count = Math.max(1, Math.min(5000, Math.floor(Number(item.qty) || 1)));
    const { label: priceLabel, mrpLabel } = resolveLabelPriceDisplay(item, item.priceGroup);
    const barcodeSvg =
      config.showBarcode && item.barcode
        ? buildBarcodeSvgMarkup(item.barcode, {
            width: layout.cellWidthMm >= 70 ? 220 : layout.cellWidthMm <= 28 ? 120 : 170,
            height: effectiveBarHeight,
            preserveAspectRatio: "none",
          })
        : "";
    const qrPayload = item.barcode
      ? `${item.barcode}|${item.sku || ""}|${item.productName || ""}`
      : `${item.sku || item.productName || "ITEM"}`;
    const qrSvg = config.showQrCode
      ? buildQrSvgMarkup(qrPayload, Math.max(24, Math.min(90, Number(config.qrSize) || 38)))
      : "";

    const imgUrl =
      config.imageSource === "product_image"
        ? item.imageUrl || ""
        : businessLogoUrl || THERMAL_RECEIPT_LOGO;

    const labelSpec = {
      item,
      priceLabel,
      mrpLabel,
      barcodeSvg,
      qrSvg,
      imgUrl,
      packDateStr: item.packingDate ? formatPackingDate(item.packingDate) : "",
    };

    for (let i = 0; i < count; i += 1) {
      expanded.push(labelSpec);
    }
  }

  const chunkSize = layout.perSheet;
  const pages = [];
  for (let i = 0; i < expanded.length; i += chunkSize) {
    pages.push(expanded.slice(i, i + chunkSize));
  }

  const renderSingleLabelHtml = (spec) => {
    const { item, priceLabel, mrpLabel, barcodeSvg, qrSvg, imgUrl, packDateStr } = spec;
    const imgSize = Math.max(12, Math.min(48, Number(config.businessImageSize) || 20));
    const showHeader = (config.showBusinessImage && imgUrl) || config.showBusinessName;
    const hasTopBlock =
      showHeader ||
      config.showProductName ||
      (config.showVariation && item.variantName) ||
      (config.showPrice && priceLabel);
    const showFooter = (config.showSku && item.sku) || (config.showPackingDate && packDateStr);

    return `<div class="lbl-cell">
      ${
        hasTopBlock
          ? `<div class="lbl-top-group">
        ${
          showHeader
            ? `<div class="lbl-head">
          ${
            config.showBusinessImage && imgUrl
              ? `<img class="lbl-logo" src="${esc(imgUrl)}" alt="" style="width:${imgSize}px;height:${imgSize}px;" />`
              : ""
          }
          ${
            config.showBusinessName
              ? `<div class="lbl-biz" style="font-size:${Number(config.businessNameSize) || 9}px;">${esc(businessName)}</div>`
              : ""
          }
        </div>`
            : ""
        }
        ${
          config.showProductName
            ? `<div class="lbl-prod" style="font-size:${Number(config.productNameSize) || 9}px;">${esc(item.productName)}</div>`
            : ""
        }
        ${
          config.showVariation && item.variantName
            ? `<div class="lbl-var" style="font-size:${Number(config.variationSize) || 8}px;">${esc(item.variantName)}</div>`
            : ""
        }
        ${
          config.showPrice && priceLabel
            ? `<div class="lbl-price" style="font-size:${Number(config.priceSize) || 10}px;"><span class="lbl-price-val">${esc(priceLabel)}</span>${
                mrpLabel ? `<span class="lbl-mrp">${esc(mrpLabel)}</span>` : ""
              }</div>`
            : ""
        }
      </div>`
          : ""
      }
      ${
        barcodeSvg || qrSvg
          ? `<div class="lbl-codes">
        ${
          barcodeSvg
            ? `<div class="lbl-bc-wrap"><div class="lbl-svg-box" style="height:${effectiveBarHeight}px;">${barcodeSvg}</div><div class="lbl-code-num">${esc(item.barcode)}</div></div>`
            : ""
        }
        ${qrSvg ? `<div class="lbl-qr-wrap">${qrSvg}</div>` : ""}
      </div>`
          : ""
      }
      ${
        showFooter
          ? `<div class="lbl-foot">
        ${
          config.showSku && item.sku
            ? `<span style="font-size:${Number(config.skuSize) || 8}px;">${esc(item.sku)}</span>`
            : "<span></span>"
        }
        ${
          config.showPackingDate && packDateStr
            ? `<span style="font-size:${Number(config.packingDateSize) || 8}px;">${esc(packDateStr)}</span>`
            : ""
        }
      </div>`
          : ""
      }
    </div>`;
  };

  const pagesHtml = pages
    .map((chunk, pIdx) => {
      const cellsHtml = chunk.map(renderSingleLabelHtml).join("");
      const isLast = pIdx === pages.length - 1;
      if (!layout.isSheetMode) {
        return `<div class="roll-page ${isLast ? "" : "page-break"}">${cellsHtml}</div>`;
      }
      const colTrack = `${layout.cellWidthMm}mm`;
      return `<div class="sheet-page ${isLast ? "" : "page-break"}">
        <div class="sheet-grid" style="grid-template-columns: repeat(${layout.cols}, ${colTrack}); gap: ${layout.gapMm}mm;">
          ${cellsHtml}
        </div>
      </div>`;
    })
    .join("");

  const win = window.open("", "_blank", "width=1024,height=780");
  if (!win) return;

  win.document.write(`<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <base href="${esc(typeof window !== "undefined" ? `${window.location.origin}/` : "/")}" />
  <title>Barcode Labels (${expanded.length} Labels) - ${esc(businessName)}</title>
  <style>
    @page {
      size: ${layout.pageSize};
      margin: ${layout.pageMarginMm}mm;
    }
    * { box-sizing: border-box; font-family: ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif; }
    html, body { margin: 0; padding: 0; background: #e2e8f0; color: #0f172a; }
    .toolbar-screen {
      position: sticky; top: 0; z-index: 20;
      background: #0f172a; color: #ffffff;
      padding: 10px 18px; display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px;
      font-size: 12px;
    }
    .toolbar-tip { color: #cbd5e1; font-size: 11px; }
    .toolbar-screen button {
      background: #4f46e5; color: #fff; border: none; border-radius: 8px;
      padding: 6px 14px; font-weight: 700; cursor: pointer; font-size: 12px;
    }
    .sheet-page {
      width: ${layout.pageSize.includes("A4") ? "200mm" : "auto"};
      margin: 14px auto;
      background: #ffffff;
      padding: 4mm;
      box-shadow: 0 4px 18px rgba(15, 23, 42, 0.14);
    }
    .roll-page {
      width: ${layout.cellWidthMm}mm;
      height: ${layout.cellHeightMm}mm;
      margin: 10px auto;
      background: #ffffff;
      padding: 0;
      overflow: hidden;
      display: flex;
      box-shadow: 0 2px 10px rgba(15, 23, 42, 0.12);
    }
    .sheet-grid {
      display: grid;
      width: fit-content;
      margin: 0 auto;
      align-items: stretch;
      justify-content: center;
    }
    .lbl-cell {
      width: ${layout.cellWidthMm}mm;
      height: ${layout.cellHeightMm}mm;
      border: ${config.showLabelBorder ? "0.75px dashed #94a3b8" : "1px solid transparent"};
      border-radius: 2px;
      padding: ${effectivePad};
      display: flex;
      flex-direction: column;
      align-items: ${geo.flexAlign};
      justify-content: space-between;
      gap: ${Math.max(1, geo.elementGapPx)}px;
      text-align: ${geo.align};
      background: #ffffff;
      overflow: hidden;
      break-inside: avoid;
      page-break-inside: avoid;
    }
    .lbl-top-group {
      display: flex;
      flex-direction: column;
      align-items: ${geo.flexAlign};
      gap: ${geo.elementGapPx}px;
      width: 100%;
      flex-shrink: 0;
    }
    .lbl-head {
      display: flex; align-items: center; justify-content: ${geo.justifyCss}; gap: 3px;
      width: 100%; flex-shrink: 0; overflow: hidden;
    }
    .lbl-logo { object-fit: cover; border-radius: 50%; border: 1px solid #e2e8f0; flex-shrink: 0; }
    .lbl-biz {
      font-weight: 900; letter-spacing: 0.03em; text-transform: uppercase;
      color: #0f172a; line-height: 1.15; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
      max-width: 100%;
    }
    .lbl-prod {
      font-weight: 700; color: #0f172a; line-height: 1.15;
      max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; flex-shrink: 0;
    }
    .lbl-var {
      font-weight: 600; color: #475569; line-height: 1.14;
      max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; flex-shrink: 0;
    }
    .lbl-price {
      font-weight: 800; color: #0f172a; line-height: 1.15; flex-shrink: 0;
      display: flex; align-items: baseline; justify-content: ${geo.justifyCss}; gap: 4px;
      max-width: 100%; white-space: nowrap; overflow: hidden;
    }
    .lbl-price-val { white-space: nowrap; }
    .lbl-mrp { font-size: 0.78em; color: #64748b; text-decoration: line-through; font-weight: 600; white-space: nowrap; }
    .lbl-codes {
      display: flex; align-items: center; justify-content: ${geo.justifyCss}; gap: 4px;
      width: 100%; max-width: 100%; flex-shrink: 0; margin: auto 0 0;
    }
    .lbl-bc-wrap {
      display: flex; flex-direction: column; align-items: ${geo.flexAlign};
      width: ${config.showQrCode ? "74%" : "94%"}; max-width: 100%; gap: ${geo.barcodeNumGapPx}px;
    }
    .lbl-svg-box { width: 100%; overflow: hidden; display: flex; align-items: center; justify-content: ${geo.justifyCss}; }
    .lbl-svg-box svg { width: 100% !important; height: 100% !important; display: block; }
    .lbl-code-num {
      font-family: ui-monospace, monospace; font-size: ${geo.codeNumFontPx}px;
      font-weight: 700; letter-spacing: 0.08em; color: #0f172a; line-height: 1.05;
      white-space: nowrap; width: 100%; text-align: ${geo.align};
    }
    .lbl-qr-wrap { flex-shrink: 0; }
    .lbl-qr-wrap svg { display: block; }
    .lbl-foot {
      display: flex; align-items: center; justify-content: space-between; gap: 4px;
      width: 100%; font-family: ui-monospace, monospace; color: #475569;
      font-weight: 600; line-height: 1; white-space: nowrap; overflow: hidden; flex-shrink: 0;
    }
    .page-break { page-break-after: always; break-after: page; }
    @media print {
      html, body { background: #ffffff !important; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
      .toolbar-screen { display: none !important; }
      .sheet-page { margin: 0 !important; padding: 0 !important; box-shadow: none !important; width: 100% !important; }
      .roll-page { margin: 0 !important; box-shadow: none !important; width: ${layout.cellWidthMm}mm !important; height: ${layout.cellHeightMm}mm !important; padding: 0 !important; }
      .lbl-cell { border: ${config.showLabelBorder ? "0.45px dashed #94a3b8" : "none"}; }
    }
  </style>
</head>
<body>
  <div class="toolbar-screen">
    <div>
      <div><strong>${esc(businessName)}</strong> · ${expanded.length} labels (${layout.cellWidthMm} × ${layout.cellHeightMm} mm) · ${pages.length} ${layout.isSheetMode ? `sheet(s) (${layout.cols}×${layout.rows} = ${layout.perSheet}/sheet)` : "roll label(s)"}</div>
      <div class="toolbar-tip">Tip: Uncheck &quot;Headers and footers&quot; &amp; use 100% Scale in print dialog for exact mm accuracy.</div>
    </div>
    <button type="button" onclick="window.print()">Print ${expanded.length} Labels (${pages.length} ${layout.isSheetMode ? "Page" : "Tag"}${pages.length === 1 ? "" : "s"})</button>
  </div>
  ${pagesHtml}
  <script>
    window.onload = function() {
      setTimeout(function() { window.print(); }, 250);
    };
  </script>
</body>
</html>`);
  win.document.close();
};
