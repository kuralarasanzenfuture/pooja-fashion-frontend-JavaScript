import { normalizeVariantImageUrl } from "../../product-variants/utils/variantHelper.js";

export { normalizeVariantImageUrl };

export const formatFileSize = (bytes) => {
  if (bytes === null || bytes === undefined || Number.isNaN(Number(bytes))) return "—";
  const b = Number(bytes);
  if (b < 1024) return `${b} B`;
  if (b < 1024 * 1024) return `${(b / 1024).toFixed(1)} KB`;
  return `${(b / (1024 * 1024)).toFixed(2)} MB`;
};

export const formatDimensions = (width, height) => {
  if (!width || !height) return "—";
  return `${width} × ${height}px`;
};

export const getImageErrorMessage = (error, fallback = "Image operation failed") => {
  const data = error?.response?.data;
  if (Array.isArray(data?.errors) && data.errors.length > 0) {
    const first = data.errors[0];
    if (typeof first === "string") return first;
    if (first?.message) return first.message;
  }
  return data?.message || error?.message || fallback;
};
