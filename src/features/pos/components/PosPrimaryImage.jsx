import { useState } from "react";
import { Maximize2 } from "lucide-react";
import { normalizeProductImageUrl } from "../../product-masters/products/utils/productHelper.js";

const SIZE_CLASSES = {
  xs: "w-9 h-9 rounded-lg",
  sm: "w-11 h-11 rounded-xl",
  md: "w-12 h-12 rounded-2xl",
};

/**
 * Renders a primary product/variant thumbnail ONLY when a valid primary image is present.
 * Returns null cleanly when absent or broken so non-image items stay uncluttered.
 */
export default function PosPrimaryImage({
  src = null,
  alt = "Product",
  size = "sm",
  onPreview = null,
  className = "",
}) {
  const [failedUrl, setFailedUrl] = useState(null);
  const normalizedUrl = normalizeProductImageUrl(src);

  if (!normalizedUrl || failedUrl === normalizedUrl) {
    return null;
  }

  const sizeClass = SIZE_CLASSES[size] || SIZE_CLASSES.sm;

  if (onPreview) {
    return (
      <div className={`tooltip tooltip-top shrink-0 ${className}`} data-tip="View primary image">
        <div
          role="button"
          tabIndex={0}
          onClick={(e) => {
            e.stopPropagation();
            onPreview(normalizedUrl);
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              e.stopPropagation();
              onPreview(normalizedUrl);
            }
          }}
          className={`relative group overflow-hidden bg-base-100 border border-base-300 shadow-2xs cursor-pointer ${sizeClass}`}
        >
          <img
            src={normalizedUrl}
            alt={alt || "Product"}
            onError={() => setFailedUrl(normalizedUrl)}
            loading="lazy"
            className="w-full h-full object-cover transition-transform duration-200 group-hover:scale-105"
          />
          <div className="absolute inset-0 bg-black/35 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white">
            <Maximize2 className="w-3.5 h-3.5 drop-shadow-xs" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`shrink-0 overflow-hidden bg-base-100 border border-base-300 shadow-2xs ${sizeClass} ${className}`}
    >
      <img
        src={normalizedUrl}
        alt={alt || "Product"}
        onError={() => setFailedUrl(normalizedUrl)}
        loading="lazy"
        className="w-full h-full object-cover"
      />
    </div>
  );
}
