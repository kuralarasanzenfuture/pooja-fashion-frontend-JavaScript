import React, { useState, useEffect } from "react";
import { Maximize2 } from "lucide-react";
import {
  normalizeVariantImageUrl,
  getVariantStyle,
  getVariantInitials,
} from "../utils/variantHelper.js";

const SIZE_MAP = {
  xs: "w-7 h-7 text-[10px] rounded-lg",
  sm: "w-9 h-9 text-xs rounded-xl",
  md: "w-11 h-11 text-sm rounded-xl",
  lg: "w-16 h-16 text-base rounded-2xl",
  xl: "w-24 h-24 text-2xl rounded-3xl",
};

/**
 * Variant thumbnail with image preview, color swatch badge, multi-photo badge, and app tooltips.
 */
export default function VariantThumb({
  url = null,
  name = "",
  colorHex = null,
  imagesCount = 0,
  size = "md",
  onImageClick = null,
  className = "",
}) {
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    setHasError(false);
  }, [url]);

  const sizeClasses = SIZE_MAP[size] || SIZE_MAP.md;
  const normalizedUrl = normalizeVariantImageUrl(url);
  const showImage = Boolean(normalizedUrl) && !hasError;

  const style = getVariantStyle(name);
  const initials = getVariantInitials(name);

  return (
    <div className={`relative shrink-0 ${className}`}>
      {showImage ? (
        <div
          className={onImageClick ? "tooltip tooltip-top block w-full h-full" : "block w-full h-full"}
          data-tip={onImageClick ? "Inspect photo" : undefined}
        >
          <div
            className={`relative group overflow-hidden bg-base-100 border border-base-300 shadow-2xs ${sizeClasses} ${
              onImageClick ? "cursor-pointer" : ""
            }`}
            onClick={(e) => {
              if (onImageClick) {
                e.stopPropagation();
                onImageClick({
                  src: normalizedUrl,
                  title: name ? `${name} - Variant Photo` : "Variant Photo",
                });
              }
            }}
          >
            <img
              src={normalizedUrl}
              alt={name || "Variant"}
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
        </div>
      ) : (
        <div
          className={`flex items-center justify-center font-bold select-none border transition-colors shadow-2xs ${style.bg} ${style.text} ${style.border} ${sizeClasses}`}
        >
          <span>{initials}</span>
        </div>
      )}

      {Number(imagesCount) > 1 && (
        <div className="absolute -top-1.5 -right-1.5 z-10">
          <div
            className="tooltip tooltip-top"
            data-tip={`${imagesCount} variant photos`}
          >
            <span className="inline-flex items-center justify-center min-w-4 h-4 px-1 rounded-full bg-primary text-primary-content text-[9px] font-black border border-base-100 shadow-xs">
              +{Number(imagesCount) - 1}
            </span>
          </div>
        </div>
      )}

      {colorHex && (
        <div className="absolute -bottom-1 -right-1 z-10">
          <div
            className="tooltip tooltip-top"
            data-tip={`Swatch ${colorHex}`}
          >
            <span
              className="block w-3.5 h-3.5 rounded-full border-2 border-base-100 shadow-xs"
              style={{ backgroundColor: colorHex }}
            />
          </div>
        </div>
      )}
    </div>
  );
}
