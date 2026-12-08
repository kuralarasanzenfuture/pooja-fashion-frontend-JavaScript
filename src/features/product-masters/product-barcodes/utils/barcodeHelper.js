import {
  BARCODE_TYPE_OPTIONS as VARIANT_BARCODE_TYPES,
  printBarcodeTag,
  buildBarcodeBitPattern,
} from "../../product-variants/utils/variantHelper.js";

export { printBarcodeTag, buildBarcodeBitPattern };

export const BARCODE_TYPE_OPTIONS = [
  ...VARIANT_BARCODE_TYPES,
  ...(VARIANT_BARCODE_TYPES.some((o) => o.value === "UPCA")
    ? []
    : [{ value: "UPCA", label: "UPC-A" }]),
];

export const BARCODE_TYPE_STYLES = {
  INTERNAL: "bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 border-indigo-500/20",
  EAN13: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/20",
  EAN: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/20",
  UPC: "bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/20",
  UPCA: "bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/20",
  CODE128: "bg-purple-500/10 text-purple-700 dark:text-purple-300 border-purple-500/20",
  CODE39: "bg-purple-500/10 text-purple-700 dark:text-purple-300 border-purple-500/20",
  QR: "bg-cyan-500/10 text-cyan-700 dark:text-cyan-300 border-cyan-500/20",
  CUSTOM: "bg-slate-500/10 text-slate-700 dark:text-slate-300 border-slate-500/20",
};

export const BARCODE_REGEX = /^[A-Za-z0-9_.-]+$/;

export const formatCreatedDate = (val) => {
  if (!val) return "—";
  try {
    return new Date(val).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  } catch {
    return String(val);
  }
};

export const getBarcodeErrorMessage = (error, fallback = "Barcode operation failed") => {
  const data = error?.response?.data;
  if (Array.isArray(data?.errors) && data.errors.length > 0) {
    const first = data.errors[0];
    if (typeof first === "string") return first;
    if (first?.message) return first.message;
  }
  return data?.message || error?.message || fallback;
};
