import { useState } from "react";
import { normalizeVariantImageUrl } from "../../product-variants/utils/variantHelper.js";

const SIZE_MAP = {
  sm: "w-9 h-9 rounded-lg",
  md: "w-11 h-11 rounded-xl",
};

/**
 * Renders a product/variant thumbnail ONLY when a valid image URL is present and loads cleanly.
 */
export default function BarcodeItemThumb({ src, alt = "", size = "md", className = "" }) {
  const [broken, setBroken] = useState(false);
  const cleanSrc = normalizeVariantImageUrl(src);
  if (!cleanSrc || broken) return null;

  const sizeClass = SIZE_MAP[size] || SIZE_MAP.md;

  return (
    <div
      className={`${sizeClass} overflow-hidden border border-base-300 bg-base-200/40 shrink-0 shadow-2xs ${className}`}
    >
      <img
        src={cleanSrc}
        alt={alt || "Product"}
        className="w-full h-full object-cover"
        onError={() => setBroken(true)}
        loading="lazy"
      />
    </div>
  );
}
