import { Edit, Trash2, Star, Printer } from "lucide-react";
import BarcodePreviewBadge from "../../product-variants/components/BarcodePreviewBadge.jsx";
import BarcodeItemThumb from "./BarcodeItemThumb.jsx";
import { BARCODE_TYPE_STYLES, printBarcodeTag } from "../utils/barcodeHelper.js";

export default function ProductBarcodeCardsView({
  barcodes = [],
  onEdit,
  onDelete,
  onToggleStatus,
  onSetPrimary,
  onOpenPrintStudio,
  resolveImage,
  togglingId = null,
  settingPrimaryId = null,
  copiedKey = null,
  onCopyText,
}) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
      {barcodes.map((row) => {
        const handlePrint = () =>
          printBarcodeTag({
            barcode: row.barcode,
            barcodeType: row.barcode_type,
            sku: row.variant?.sku || "",
            productName: row.product?.name || `Product #${row.product_id || ""}`,
            variantName: row.variant?.name || "",
            sizeName: row.variant?.size?.name || "",
          });

        return (
          <div
            key={row.id}
            className="group p-5 rounded-3xl bg-base-100 border border-base-200 hover:border-primary/40 shadow-xs hover:shadow-md transition-all flex flex-col justify-between gap-4"
          >
            <div className="space-y-3">
              {/* Top Strip */}
              <div className="flex items-center justify-between gap-2">
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                    BARCODE_TYPE_STYLES[row.barcode_type] ||
                    "bg-base-200 text-base-content border-base-300"
                  }`}
                >
                  {row.barcode_type || "INTERNAL"}
                </span>

                <div className="flex items-center gap-2">
                  {!row.is_primary ? (
                    <div className="tooltip tooltip-top" data-tip="Promote to Primary">
                      <button
                        type="button"
                        disabled={settingPrimaryId === row.id}
                        onClick={() => onSetPrimary?.(row)}
                        className="p-1 rounded-lg text-base-content/35 hover:text-amber-500 hover:bg-amber-500/10 cursor-pointer"
                      >
                        <Star className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/25">
                      <Star className="w-2.5 h-2.5 fill-amber-500 text-amber-500" />
                      Primary
                    </span>
                  )}
                  <div
                    className="tooltip tooltip-left"
                    data-tip={row.is_active ? "Active — Disable" : "Disabled — Enable"}
                  >
                    <input
                      type="checkbox"
                      checked={Boolean(row.is_active)}
                      disabled={togglingId === row.id}
                      onChange={() => onToggleStatus?.(row)}
                      className="toggle toggle-success toggle-sm"
                    />
                  </div>
                </div>
              </div>

              {/* Crisp Vector SVG Preview */}
              <BarcodePreviewBadge
                barcode={row.barcode}
                barcodeType={row.barcode_type}
                isPrimary={row.is_primary}
                size="md"
                copiedKey={copiedKey}
                copyId={`card-bc-${row.id}`}
                onCopy={onCopyText}
                onPrint={handlePrint}
              />

              {/* Details */}
              <div className="flex items-center gap-2.5">
                <BarcodeItemThumb
                  key={resolveImage?.(row) || row.id}
                  src={resolveImage?.(row)}
                  alt={row.product?.name}
                  size="sm"
                />
                <div className="min-w-0 flex-1">
                  <h3 className="font-extrabold text-sm text-base-content truncate">
                    {row.product?.name || `Product #${row.product_id || "—"}`}
                  </h3>
                  <p className="text-xs text-base-content/65 truncate mt-0.5">
                    {row.variant?.name || `Variant #${row.variant_id || "—"}`}
                    {row.variant?.sku ? ` · ${row.variant.sku}` : ""}
                  </p>
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="pt-2.5 border-t border-base-200 flex items-center justify-between gap-2 text-[11px] text-base-content/60">
              <div className="flex items-center gap-1.5 min-w-0 truncate">
                {row.variant?.color?.hex_code && (
                  <span
                    className="w-2.5 h-2.5 rounded-full border border-base-300 shrink-0"
                    style={{ backgroundColor: row.variant.color.hex_code }}
                  />
                )}
                <span className="truncate">
                  {row.variant?.size?.name ? `Size ${row.variant.size.name}` : row.company?.name || `#${row.id}`}
                </span>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <div
                  className="tooltip tooltip-top"
                  data-tip={onOpenPrintStudio ? "Print Multiple Labels (Set Qty)" : "Print Tag"}
                >
                  <button
                    type="button"
                    onClick={() => (onOpenPrintStudio ? onOpenPrintStudio(row) : handlePrint())}
                    className="p-1.5 rounded-lg hover:bg-indigo-500/10 hover:text-indigo-600 cursor-pointer transition-colors"
                  >
                    <Printer className="w-3.5 h-3.5" />
                  </button>
                </div>
                <div className="tooltip tooltip-top" data-tip="Edit">
                  <button
                    type="button"
                    onClick={() => onEdit?.(row)}
                    className="p-1.5 rounded-lg hover:bg-primary/10 hover:text-primary cursor-pointer transition-colors"
                  >
                    <Edit className="w-3.5 h-3.5" />
                  </button>
                </div>
                <div className="tooltip tooltip-left tooltip-error" data-tip="Delete">
                  <button
                    type="button"
                    onClick={() => onDelete?.(row)}
                    className="p-1.5 rounded-lg hover:bg-rose-500/10 hover:text-rose-600 cursor-pointer transition-colors"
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
