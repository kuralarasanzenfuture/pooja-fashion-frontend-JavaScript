import React, { useState } from "react";
import { Maximize2, Package } from "lucide-react";
import {
  normalizeProductImageUrl,
  getProductStyle,
  getProductInitials,
} from "../utils/productHelper.js";

const SIZE_MAP = {
  xs: "w-7 h-7 text-[10px] rounded-lg",
  sm: "w-9 h-9 text-xs rounded-xl",
  md: "w-11 h-11 text-sm rounded-xl",
  lg: "w-16 h-16 text-base rounded-2xl",
  xl: "w-24 h-24 text-2xl rounded-3xl",
};

/**
 * Product thumbnail with luxury monogram fallback and optional click-to-zoom modal trigger.
 */
export default function ProductThumb({
  url = null,
  name = "",
  size = "md",
  onImageClick = null,
  className = "",
}) {
  const [hasError, setHasError] = useState(false);
  const sizeClasses = SIZE_MAP[size] || SIZE_MAP.md;
  const normalizedUrl = normalizeProductImageUrl(url);
  const showImage = Boolean(normalizedUrl) && !hasError;

  const style = getProductStyle(name);
  const initials = getProductInitials(name);

  if (showImage) {
    return (
      <div
        className={`relative group shrink-0 overflow-hidden bg-base-100 border border-base-300 shadow-2xs ${sizeClasses} ${className} ${
          onImageClick ? "cursor-pointer" : ""
        }`}
        onClick={(e) => {
          if (onImageClick) {
            e.stopPropagation();
            onImageClick({
              src: normalizedUrl,
              title: name ? `${name} - Product Image` : "Product Image",
            });
          }
        }}
      >
        <img
          src={normalizedUrl}
          alt={name || "Product"}
          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
          onError={() => setHasError(true)}
          loading="lazy"
        />
        {onImageClick && (
          <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white">
            <Maximize2 className="w-3.5 h-3.5 drop-shadow-sm" />
          </div>
        )}
      </div>
    );
  }

  return (
    <div
      className={`shrink-0 flex items-center justify-center font-bold select-none border transition-colors shadow-2xs ${style.bg} ${style.text} ${style.border} ${sizeClasses} ${className}`}
      title={name || "Product"}
    >
      <span>{initials}</span>
    </div>
  );
}

