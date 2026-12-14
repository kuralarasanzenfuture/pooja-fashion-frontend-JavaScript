import {
  Edit,
  Trash2,
  Star,
  Printer,
  ArrowUp,
  ArrowDown,
  ArrowUpDown,
} from "lucide-react";
import BarcodePreviewBadge from "../../product-variants/components/BarcodePreviewBadge.jsx";
import BarcodeItemThumb from "./BarcodeItemThumb.jsx";
import {
  BARCODE_TYPE_STYLES,
  printBarcodeTag,
  formatCreatedDate,
} from "../utils/barcodeHelper.js";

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

export default function ProductBarcodeTableView({
  barcodes = [],
  sortBy = "created_at",
  sortOrder = "desc",
  onSort,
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
    <div className="bg-base-100 rounded-2xl border border-base-200 shadow-xs overflow-hidden">
      <div className="overflow-x-auto">
        <table className="table table-sm w-full">
          <thead>
            <tr className="bg-base-200/50 border-b border-base-200">
              <th className="py-3 pl-4">
                <SortHeader
                  label="Barcode & Preview"
                  column="barcode"
                  sortBy={sortBy}
                  sortOrder={sortOrder}
                  onSort={onSort}
                />
              </th>
              <th className="py-3 text-[11px] font-bold uppercase tracking-wider text-base-content/60">
                Product & Variant
              </th>
              <th className="py-3 hidden md:table-cell">
                <SortHeader
                  label="Format"
                  column="barcode_type"
                  sortBy={sortBy}
                  sortOrder={sortOrder}
                  onSort={onSort}
                />
              </th>
              <th className="py-3 text-center">
                <SortHeader
                  label="Primary"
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
                <tr key={row.id} className="hover:bg-base-200/35 transition-colors">
                  <td className="py-3 pl-4">
                    <BarcodePreviewBadge
                      barcode={row.barcode}
                      barcodeType={row.barcode_type}
                      isPrimary={row.is_primary}
                      size="sm"
                      copiedKey={copiedKey}
                      copyId={`bc-${row.id}`}
                      onCopy={onCopyText}
                      onPrint={handlePrint}
                    />
                  </td>

                  <td className="py-3 max-w-[290px]">
                    <div className="flex items-center gap-2.5">
                      <BarcodeItemThumb
                        key={resolveImage?.(row) || row.id}
                        src={resolveImage?.(row)}
                        alt={row.product?.name}
                        size="sm"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="font-bold text-xs text-base-content truncate">
                          {row.product?.name || `Product #${row.product_id || "—"}`}
                        </p>
                        <p className="text-[11px] text-base-content/65 truncate">
                          {row.variant?.name || `Variant #${row.variant_id || "—"}`}
                          {row.variant?.sku ? ` · ${row.variant.sku}` : ""}
                        </p>
                        <div className="flex flex-wrap items-center gap-1.5 mt-0.5 text-[10px] text-base-content/55">
                          {row.variant?.color?.name && (
                            <span className="inline-flex items-center gap-1">
                              {row.variant.color.hex_code && (
                                <span
                                  className="w-2 h-2 rounded-full border border-base-300"
                                  style={{ backgroundColor: row.variant.color.hex_code }}
                                />
                              )}
                              {row.variant.color.name}
                            </span>
                          )}
                          {row.variant?.size?.name && (
                            <span className="px-1.5 py-0.2 rounded bg-base-200 font-semibold">
                              Size: {row.variant.size.name}
                            </span>
                          )}
                          {row.company?.name && <span>· {row.company.name}</span>}
                          <span>· {formatCreatedDate(row.created_at)}</span>
                        </div>
                      </div>
                    </div>
                  </td>

                  <td className="py-3 hidden md:table-cell">
                    <span
                      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                        BARCODE_TYPE_STYLES[row.barcode_type] ||
                        "bg-base-200 text-base-content border-base-300"
                      }`}
                    >
                      {row.barcode_type || "INTERNAL"}
                    </span>
                  </td>

                  <td className="py-3 text-center">
                    {row.is_primary ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/25">
                        <Star className="w-3 h-3 fill-amber-500 text-amber-500" />
                        Primary
                      </span>
                    ) : (
                      <div className="tooltip tooltip-top" data-tip="Set as Primary POS Barcode">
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
                      data-tip={row.is_active ? "Active — Click to disable" : "Disabled — Click to activate"}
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
                      <div
                        className="tooltip tooltip-top"
                        data-tip={onOpenPrintStudio ? "Print Multiple Labels (Set Qty)" : "Print Hang-Tag"}
                      >
                        <button
                          type="button"
                          onClick={() => (onOpenPrintStudio ? onOpenPrintStudio(row) : handlePrint())}
                          className="p-1.5 rounded-lg text-base-content/60 hover:text-indigo-600 hover:bg-indigo-500/10 cursor-pointer transition-colors"
                        >
                          <Printer className="w-4 h-4" />
                        </button>
                      </div>
                      <div className="tooltip tooltip-top" data-tip="Edit Barcode">
                        <button
                          type="button"
                          onClick={() => onEdit?.(row)}
                          className="p-1.5 rounded-lg text-base-content/60 hover:text-primary hover:bg-primary/10 cursor-pointer transition-colors"
                        >
                          <Edit className="w-4 h-4" />
                        </button>
                      </div>
                      <div className="tooltip tooltip-left tooltip-error" data-tip="Delete Barcode">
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
