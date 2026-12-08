import React from "react";
import {
  Edit,
  Trash2,
  Star,
  ZoomIn,
  ArrowUp,
  ArrowDown,
  Image as ImageIcon,
} from "lucide-react";
import {
  normalizeVariantImageUrl,
  formatFileSize,
  formatDimensions,
} from "../utils/imageHelper.js";

export default function ProductImageCardsView({
  images = [],
  onPreview,
  onEdit,
  onDelete,
  onToggleStatus,
  onSetPrimary,
  onMoveOrder,
  togglingId = null,
  settingPrimaryId = null,
  reordering = false,
}) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
      {images.map((row, index) => {
        const src = normalizeVariantImageUrl(row.image_url);
        const title = row.product?.name || `Product #${row.product_id || "—"}`;

        return (
          <div
            key={row.id}
            className="group p-3.5 rounded-3xl bg-base-100 border border-base-200 hover:border-primary/40 shadow-xs hover:shadow-md transition-all flex flex-col justify-between gap-3"
          >
            {/* Image Container */}
            <div className="space-y-2.5">
              <div className="relative aspect-[4/3] w-full rounded-2xl overflow-hidden bg-base-200/70 border border-base-200">
                {src ? (
                  <img
                    src={src}
                    alt={row.alt_text || title}
                    onClick={() => onPreview?.(row)}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300 cursor-pointer"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-base-content/30">
                    <ImageIcon className="w-10 h-10" />
                  </div>
                )}

                {/* Top-Left Badges */}
                <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5">
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-black/65 text-white backdrop-blur-xs">
                    #{row.display_order ?? 0}
                  </span>
                  {row.is_primary && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-400 text-slate-950 shadow-xs">
                      <Star className="w-2.5 h-2.5 fill-slate-950" />
                      Cover
                    </span>
                  )}
                </div>

                {/* Top-Right Hover Zoom & Cover Actions (never combine .tooltip and absolute on same element) */}
                <div className="absolute top-2.5 right-2.5 flex items-center gap-1">
                  {!row.is_primary && (
                    <div className="tooltip tooltip-left" data-tip="Set Cover Photo">
                      <button
                        type="button"
                        disabled={settingPrimaryId === row.id}
                        onClick={() => onSetPrimary?.(row)}
                        className="p-1.5 rounded-xl bg-black/55 hover:bg-amber-400 text-white hover:text-slate-950 backdrop-blur-xs cursor-pointer transition-colors"
                      >
                        <Star className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                  <div className="tooltip tooltip-left" data-tip="Inspect Full Image">
                    <button
                      type="button"
                      onClick={() => onPreview?.(row)}
                      className="p-1.5 rounded-xl bg-black/55 hover:bg-primary text-white backdrop-blur-xs cursor-pointer transition-colors"
                    >
                      <ZoomIn className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>

              {/* Info */}
              <div className="px-0.5 space-y-1">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className="font-extrabold text-sm text-base-content truncate">{title}</h3>
                    <p className="text-[11px] text-base-content/65 truncate">
                      {row.variant?.name ||
                        (row.variant_id ? `Variant #${row.variant_id}` : "All Product Variants")}
                      {row.variant?.sku ? ` · ${row.variant.sku}` : ""}
                    </p>
                  </div>
                  <div
                    className="tooltip tooltip-left"
                    data-tip={row.is_active ? "Visible in catalog" : "Hidden"}
                  >
                    <input
                      type="checkbox"
                      checked={Boolean(row.is_active)}
                      disabled={togglingId === row.id}
                      onChange={() => onToggleStatus?.(row)}
                      className="toggle toggle-success toggle-sm mt-0.5"
                    />
                  </div>
                </div>

                {row.alt_text && (
                  <p className="text-[11px] text-base-content/55 truncate italic">
                    “{row.alt_text}”
                  </p>
                )}
              </div>
            </div>

            {/* Footer */}
            <div className="pt-2.5 px-0.5 border-t border-base-200 flex items-center justify-between gap-2 text-[10px] text-base-content/55">
              <span className="font-mono truncate">
                {row.width && row.height
                  ? formatDimensions(row.width, row.height)
                  : row.original_file_name || "URL"}
                {row.file_size ? ` · ${formatFileSize(row.file_size)}` : ""}
              </span>

              <div className="flex items-center gap-0.5 shrink-0">
                <div className="tooltip tooltip-top" data-tip="Move Earlier">
                  <button
                    type="button"
                    disabled={reordering || index === 0}
                    onClick={() => onMoveOrder?.(index, -1)}
                    className="p-1.5 rounded-lg hover:bg-base-200 disabled:opacity-30 cursor-pointer"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                </div>
                <div className="tooltip tooltip-top" data-tip="Move Later">
                  <button
                    type="button"
                    disabled={reordering || index === images.length - 1}
                    onClick={() => onMoveOrder?.(index, 1)}
                    className="p-1.5 rounded-lg hover:bg-base-200 disabled:opacity-30 cursor-pointer"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                </div>
                <div className="tooltip tooltip-top" data-tip="Edit Photo">
                  <button
                    type="button"
                    onClick={() => onEdit?.(row)}
                    className="p-1.5 rounded-lg hover:bg-primary/10 hover:text-primary cursor-pointer"
                  >
                    <Edit className="w-3.5 h-3.5" />
                  </button>
                </div>
                <div className="tooltip tooltip-left tooltip-error" data-tip="Delete Photo">
                  <button
                    type="button"
                    onClick={() => onDelete?.(row)}
                    className="p-1.5 rounded-lg hover:bg-rose-500/10 hover:text-rose-600 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
