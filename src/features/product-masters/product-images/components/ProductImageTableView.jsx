import React from "react";
import {
  Edit,
  Trash2,
  Star,
  ZoomIn,
  ArrowUp,
  ArrowDown,
  ArrowUpDown,
  Image as ImageIcon,
} from "lucide-react";
import {
  normalizeVariantImageUrl,
  formatFileSize,
  formatDimensions,
} from "../utils/imageHelper.js";

function SortHeader({ label, column, sortBy, sortOrder, onSort }) {
  const isActive = sortBy === column;
  return (
    <button
      type="button"
      onClick={() => onSort?.(column)}
      className={`inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider cursor-pointer hover:text-primary transition-colors ${
        isActive ? "text-primary" : "text-base-content/60"
      }`}
    >
      <span>{label}</span>
      {isActive ? (
        sortOrder === "asc" ? (
          <ArrowUp className="w-3 h-3" />
        ) : (
          <ArrowDown className="w-3 h-3" />
        )
      ) : (
        <ArrowUpDown className="w-3 h-3 opacity-40" />
      )}
    </button>
  );
}

export default function ProductImageTableView({
  images = [],
  sortBy = "display_order",
  sortOrder = "asc",
  onSort,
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
    <div className="bg-base-100 rounded-2xl border border-base-200 shadow-xs overflow-hidden">
      <div className="overflow-x-auto">
        <table className="table table-sm w-full">
          <thead>
            <tr className="bg-base-200/50 border-b border-base-200">
              <th className="py-3 pl-4 text-[11px] font-bold uppercase tracking-wider text-base-content/60">
                Preview & Product
              </th>
              <th className="py-3 hidden md:table-cell text-[11px] font-bold uppercase tracking-wider text-base-content/60">
                File Specs
              </th>
              <th className="py-3 text-center">
                <SortHeader
                  label="Order"
                  column="display_order"
                  sortBy={sortBy}
                  sortOrder={sortOrder}
                  onSort={onSort}
                />
              </th>
              <th className="py-3 text-center">
                <SortHeader
                  label="Cover"
                  column="is_primary"
                  sortBy={sortBy}
                  sortOrder={sortOrder}
                  onSort={onSort}
                />
              </th>
              <th className="py-3 text-center text-[11px] font-bold uppercase tracking-wider text-base-content/60">
                Status
              </th>
              <th className="py-3 pr-4 text-right text-[11px] font-bold uppercase tracking-wider text-base-content/60">
                Actions
              </th>
            </tr>
          </thead>

          <tbody className="divide-y divide-base-200/70">
            {images.map((row, index) => {
              const src = normalizeVariantImageUrl(row.image_url);
              const title = row.product?.name || `Product #${row.product_id || "—"}`;

              return (
                <tr key={row.id} className="hover:bg-base-200/35 transition-colors">
                  <td className="py-3 pl-4 max-w-[300px]">
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => onPreview?.(row)}
                        className="w-12 h-12 rounded-xl overflow-hidden bg-base-200 border border-base-300 shrink-0 cursor-pointer flex items-center justify-center hover:ring-2 hover:ring-primary/40 transition-all"
                      >
                        {src ? (
                          <img
                            src={src}
                            alt={row.alt_text || title}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <ImageIcon className="w-5 h-5 text-base-content/30" />
                        )}
                      </button>

                      <div className="min-w-0">
                        <p className="font-bold text-xs text-base-content truncate">{title}</p>
                        <p className="text-[11px] text-base-content/65 truncate">
                          {row.variant?.name ||
                            (row.variant_id ? `Variant #${row.variant_id}` : "General Product Photo")}
                          {row.variant?.sku ? ` · ${row.variant.sku}` : ""}
                        </p>
                        {row.alt_text && (
                          <p className="text-[10px] text-base-content/50 truncate italic">
                            “{row.alt_text}”
                          </p>
                        )}
                      </div>
                    </div>
                  </td>

                  <td className="py-3 hidden md:table-cell text-[11px] text-base-content/70">
                    <div className="font-mono text-base-content truncate max-w-[180px]">
                      {row.original_file_name || "External URL"}
                    </div>
                    <div className="text-[10px] font-mono text-base-content/50">
                      {formatDimensions(row.width, row.height)} · {formatFileSize(row.file_size)}
                    </div>
                  </td>

                  <td className="py-3 text-center">
                    <div className="inline-flex items-center gap-1">
                      <div className="tooltip tooltip-top" data-tip="Move Up">
                        <button
                          type="button"
                          disabled={reordering || index === 0}
                          onClick={() => onMoveOrder?.(index, -1)}
                          className="p-1 rounded hover:bg-base-200 disabled:opacity-30 cursor-pointer"
                        >
                          <ArrowUp className="w-3 h-3" />
                        </button>
                      </div>
                      <span className="px-2 py-0.5 rounded-md bg-base-200 font-mono font-bold text-[11px]">
                        {row.display_order ?? 0}
                      </span>
                      <div className="tooltip tooltip-top" data-tip="Move Down">
                        <button
                          type="button"
                          disabled={reordering || index === images.length - 1}
                          onClick={() => onMoveOrder?.(index, 1)}
                          className="p-1 rounded hover:bg-base-200 disabled:opacity-30 cursor-pointer"
                        >
                          <ArrowDown className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  </td>

                  <td className="py-3 text-center">
                    {row.is_primary ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/25">
                        <Star className="w-3 h-3 fill-amber-500 text-amber-500" />
                        Cover
                      </span>
                    ) : (
                      <div className="tooltip tooltip-top" data-tip="Set Cover Photo">
                        <button
                          type="button"
                          disabled={settingPrimaryId === row.id}
                          onClick={() => onSetPrimary?.(row)}
                          className="p-1.5 rounded-lg text-base-content/35 hover:text-amber-500 hover:bg-amber-500/10 cursor-pointer transition-colors"
                        >
                          <Star className="w-4 h-4" />
                        </button>
                      </div>
                    )}
                  </td>

                  <td className="py-3 text-center">
                    <div
                      className="tooltip tooltip-top"
                      data-tip={row.is_active ? "Visible — Hide" : "Hidden — Publish"}
                    >
                      <input
                        type="checkbox"
                        checked={Boolean(row.is_active)}
                        disabled={togglingId === row.id}
                        onChange={() => onToggleStatus?.(row)}
                        className="toggle toggle-success toggle-sm"
                      />
                    </div>
                  </td>

                  <td className="py-3 pr-4 text-right">
                    <div className="inline-flex items-center justify-end gap-1">
                      <div className="tooltip tooltip-top" data-tip="Inspect Photo">
                        <button
                          type="button"
                          onClick={() => onPreview?.(row)}
                          className="p-1.5 rounded-lg text-base-content/60 hover:text-indigo-600 hover:bg-indigo-500/10 cursor-pointer transition-colors"
                        >
                          <ZoomIn className="w-4 h-4" />
                        </button>
                      </div>
                      <div className="tooltip tooltip-top" data-tip="Edit Photo">
                        <button
                          type="button"
                          onClick={() => onEdit?.(row)}
                          className="p-1.5 rounded-lg text-base-content/60 hover:text-primary hover:bg-primary/10 cursor-pointer transition-colors"
                        >
                          <Edit className="w-4 h-4" />
                        </button>
                      </div>
                      <div className="tooltip tooltip-left tooltip-error" data-tip="Delete Photo">
                        <button
                          type="button"
                          onClick={() => onDelete?.(row)}
                          className="p-1.5 rounded-lg text-base-content/60 hover:text-rose-600 hover:bg-rose-500/10 cursor-pointer transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
