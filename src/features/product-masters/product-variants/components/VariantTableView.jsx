import {
  Copy,
  Check,
  Eye,
  Edit2,
  Trash2,
  ExternalLink,
  Plus,
  Layers,
  Star,
  Printer,
  Sparkles,
} from "lucide-react";
import VariantThumb from "./VariantThumb.jsx";
import BarcodePreviewBadge from "./BarcodePreviewBadge.jsx";
import StockQtyBadge from "./StockQtyBadge.jsx";
import {
  formatVariantName,
  formatCurrency,
  calculateDiscountPercentage,
  calculateMarginPercentage,
  printBarcodeTag,
} from "../utils/variantHelper.js";
import { Button } from "../../../../common/components/ui/buttons/index.js";

/**
 * High-density table displaying Variants -> Size SKUs -> Automatic Barcodes -> Active Pricing.
 * Matches CategoryTableView & ProductTableView app tooltips and toggle controls.
 */
export default function VariantTableView({
  variants = [],
  copiedKey = null,
  onCopyCode,
  onToggleStatus,
  isStatusPending = false,
  onGenerateBarcode,
  isGeneratingBarcode = false,
  onImageClick,
  onViewDetails,
  onNavigateFullPage,
  onEdit,
  onDelete,
  onAddVariant,
}) {
  if (!variants || variants.length === 0) {
    return (
      <div className="rounded-3xl border border-base-300 bg-base-100 p-12 text-center shadow-xs">
        <div className="w-16 h-16 rounded-3xl bg-primary/10 text-primary mx-auto flex items-center justify-center mb-4">
          <Layers className="w-8 h-8" />
        </div>
        <h3 className="text-base sm:text-lg font-bold text-base-content">
          No product variants found
        </h3>
        <p className="text-xs sm:text-sm text-base-content/60 mt-1 max-w-md mx-auto">
          No variants match your current search or filter criteria. Add a color/fabric variant with multiple photos, automatic SKUs, GS1 barcodes, and tier pricing.
        </p>
        {onAddVariant && (
          <div className="mt-5">
            <Button variant="clip-six" size="sm" icon={Plus} onClick={onAddVariant}>
              Add Variant
            </Button>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="bg-base-100 rounded-3xl border border-base-300 overflow-hidden shadow-2xs">
      <div className="overflow-x-auto scrollbar-thin">
        <table className="w-full text-left border-collapse table-auto">
          <thead>
            <tr className="border-b border-base-300 bg-base-200/50 text-[11px] font-bold uppercase tracking-wider text-base-content/60 select-none">
              <th className="py-3.5 px-4 first:rounded-tl-3xl">Variant & Product</th>
              <th className="py-3.5 px-3 hidden md:table-cell">SKU & Size Matrix</th>
              <th className="py-3.5 px-3 hidden xl:table-cell">Color / Material</th>
              <th className="py-3.5 px-3">POS Barcode (Auto)</th>
              <th className="py-3.5 px-3 whitespace-nowrap">Retail / MRP / Margin</th>
              <th className="py-3.5 px-3 whitespace-nowrap">Stock Qty</th>
              <th className="py-3.5 px-3 whitespace-nowrap">Catalog Status</th>
              <th className="py-3.5 px-4 text-right whitespace-nowrap last:rounded-tr-3xl">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-base-200 text-sm">
            {variants.map((v, index) => {
              const name = formatVariantName(v.variant_name || v.sku || `Variant #${v.id}`);
              const productName = v.product?.name || v.product_name || `Product #${v.product_id}`;
              const productCode = v.product?.code || v.product_code || "";
              const sku = v.sku || v.variant_code || "";
              const colorName = v.color?.name || v.color_name || "";
              const colorHex = v.color?.hex_code || v.color_hex_code || null;
              const materialName = v.material?.name || v.material_name || "";
              const items = Array.isArray(v.items) ? v.items : [];
              const itemsCount = Number(v.items_count ?? items.length ?? 0);

              const retailPrice = v.active_retail_price;
              const wholesalePrice = v.active_wholesale_price;
              const mrp = v.active_mrp;
              const costPrice = v.active_cost_price;
              const discountPct = calculateDiscountPercentage(mrp, retailPrice);
              const marginPct = calculateMarginPercentage(costPrice, retailPrice);

              const isActive = v.is_active !== undefined ? Boolean(v.is_active) : true;
              const isCopied = copiedKey === `sku-${v.id}`;

              return (
                <tr
                  key={v.id}
                  onClick={() => onNavigateFullPage?.(v.id)}
                  className="hover:bg-base-200/45 transition-all duration-150 group cursor-pointer animate-in fade-in-50 slide-in-from-bottom-2 fill-mode-both"
                  style={{ animationDelay: `${Math.min(index * 20, 200)}ms` }}
                >
                  {/* Variant & Parent Product */}
                  <td className="py-3.5 px-4">
                    <div className="flex items-center gap-2.5 min-w-[175px]">
                      <VariantThumb
                        url={v.default_image}
                        name={name}
                        colorHex={colorHex}
                        imagesCount={v.images_count}
                        size="md"
                        onImageClick={onImageClick}
                      />
                      <div className="flex flex-col min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="font-bold text-sm text-base-content group-hover:text-primary transition-colors truncate max-w-[165px]">
                            {name}
                          </span>
                          {v.is_default && (
                            <div className="tooltip tooltip-top" data-tip="Default product variant">
                              <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full text-[9px] font-bold bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/25 shrink-0">
                                <Star className="w-2.5 h-2.5 fill-current" />
                                Default
                              </span>
                            </div>
                          )}
                        </div>
                        <span className="text-xs text-base-content/65 truncate max-w-[185px]">
                          {productName}
                          {productCode && (
                            <span className="font-mono text-[10px] text-base-content/45 ml-1">
                              ({productCode})
                            </span>
                          )}
                        </span>
                      </div>
                    </div>
                  </td>

                  {/* SKU & Sizes */}
                  <td className="py-3.5 px-3 hidden md:table-cell">
                    <div className="flex flex-col gap-1">
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono text-xs font-bold text-primary bg-primary/8 px-2 py-0.5 rounded-lg border border-primary/15">
                          {sku || "—"}
                        </span>
                        {sku && (
                          <div className="tooltip tooltip-top" data-tip={isCopied ? "Copied!" : "Copy SKU"}>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onCopyCode?.(sku, `sku-${v.id}`);
                              }}
                              className="p-1 rounded-md text-base-content/35 hover:text-primary hover:bg-base-200 transition-colors cursor-pointer"
                              aria-label="Copy SKU"
                            >
                              {isCopied ? (
                                <Check className="w-3 h-3 text-emerald-500" />
                              ) : (
                                <Copy className="w-3 h-3" />
                              )}
                            </button>
                          </div>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-1">
                        {items.length > 0 ? (
                          items.slice(0, 4).map((it) => (
                            <div key={it.id} className="tooltip tooltip-top" data-tip={it.sku || "SKU"}>
                              <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-base-200 text-base-content/75 border border-base-300 inline-block">
                                {it.size_code || it.size_name || "STD"}
                              </span>
                            </div>
                          ))
                        ) : v.size_name ? (
                          <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-base-200 text-base-content/75 border border-base-300">
                            {v.size_code || v.size_name}
                          </span>
                        ) : (
                          <span className="text-[11px] text-base-content/45">Standard Unit</span>
                        )}
                        {itemsCount > 4 && (
                          <span className="text-[10px] font-bold text-primary">
                            +{itemsCount - 4} more
                          </span>
                        )}
                      </div>
                    </div>
                  </td>

                  {/* Color & Material */}
                  <td className="py-3.5 px-3 hidden xl:table-cell">
                    <div className="flex flex-col gap-1">
                      {colorName ? (
                        <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-base-content">
                          {colorHex && (
                            <span
                              className="w-3 h-3 rounded-full border border-base-300 shrink-0"
                              style={{ backgroundColor: colorHex }}
                            />
                          )}
                          <span className="truncate max-w-[120px]">{colorName}</span>
                        </div>
                      ) : (
                        <span className="text-xs text-base-content/40">—</span>
                      )}
                      {materialName && (
                        <span className="text-[11px] text-base-content/60 truncate max-w-[130px]">
                          {materialName}
                        </span>
                      )}
                    </div>
                  </td>

                  {/* Automatic POS Barcode */}
                  <td className="py-3.5 px-3" onClick={(e) => e.stopPropagation()}>
                    {v.primary_barcode ? (
                      <BarcodePreviewBadge
                        barcode={v.primary_barcode}
                        barcodeType={v.primary_barcode_type}
                        copiedKey={copiedKey}
                        copyId={`bc-${v.id}`}
                        onCopy={onCopyCode}
                        onPrint={() =>
                          printBarcodeTag({
                            barcode: v.primary_barcode,
                            barcodeType: v.primary_barcode_type,
                            sku,
                            productName,
                            variantName: name,
                            sizeName: v.size_name || "",
                            mrp,
                            sellingPrice: retailPrice,
                          })
                        }
                        size="sm"
                      />
                    ) : (
                      <div
                        className="tooltip tooltip-top tooltip-primary"
                        data-tip="Generate GS1 EAN-13 barcode on backend"
                      >
                        <button
                          type="button"
                          disabled={isGeneratingBarcode}
                          onClick={() => onGenerateBarcode?.(v)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl text-[11px] font-bold bg-primary/10 hover:bg-primary/20 text-primary border border-primary/20 transition-colors cursor-pointer"
                        >
                          <Sparkles className="w-3 h-3" />
                          Auto-Generate
                        </button>
                      </div>
                    )}
                  </td>

                  {/* Pricing */}
                  <td className="py-3.5 px-3 whitespace-nowrap">
                    <div className="flex flex-col">
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono font-extrabold text-sm text-base-content">
                          {retailPrice !== null && retailPrice !== undefined
                            ? formatCurrency(retailPrice)
                            : mrp !== null && mrp !== undefined
                            ? formatCurrency(mrp)
                            : "Not Priced"}
                        </span>
                        {discountPct > 0 && (
                          <span className="px-1.5 py-0.5 rounded-md text-[10px] font-bold bg-emerald-500/15 text-emerald-700 dark:text-emerald-300">
                            {discountPct}% off
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-2 text-[10px] text-base-content/55 mt-0.5">
                        {mrp !== null && mrp !== undefined && (
                          <span className="line-through font-mono">MRP {formatCurrency(mrp, "INR", false)}</span>
                        )}
                        {wholesalePrice !== null && wholesalePrice !== undefined && (
                          <span className="font-mono text-amber-700 dark:text-amber-300">
                            B2B {formatCurrency(wholesalePrice, "INR", false)}
                          </span>
                        )}
                        {marginPct !== null && (
                          <span className="font-semibold text-indigo-600 dark:text-indigo-300">
                            {marginPct}% margin
                          </span>
                        )}
                      </div>
                    </div>
                  </td>

                  {/* Live Stock Quantity */}
                  <td className="py-3.5 px-3 whitespace-nowrap">
                    <StockQtyBadge item={v} />
                  </td>

                  {/* Status Toggle (Matching ProductTableView & Brand modules) */}
                  <td className="py-3.5 px-3 whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                    <div
                      className="tooltip tooltip-top"
                      data-tip={isActive ? "Active in POS (click to deactivate)" : "Inactive (click to activate)"}
                    >
                      <label className="inline-flex cursor-pointer items-center gap-2 select-none">
                        <input
                          type="checkbox"
                          checked={isActive}
                          onChange={() => onToggleStatus?.(v)}
                          disabled={isStatusPending}
                          className="toggle toggle-success toggle-sm"
                          aria-label={`Toggle active status for ${name}`}
                        />
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-xs font-semibold border ${
                            isActive
                              ? "bg-emerald-50 text-emerald-700 border-emerald-200/80 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800/40"
                              : "bg-rose-50 text-rose-700 border-rose-200/80 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800/40"
                          }`}
                        >
                          {isActive ? "Active" : "Inactive"}
                        </span>
                      </label>
                    </div>
                  </td>

                  {/* Actions (Application Tooltips matching ProductTableView & CategoryTableView) */}
                  <td
                    className="py-3.5 px-4 text-right whitespace-nowrap"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div className="inline-flex items-center justify-end gap-1">
                      <div className="tooltip tooltip-left" data-tip="Quick Overview">
                        <button
                          type="button"
                          onClick={() => onViewDetails?.(v)}
                          className="p-1.5 rounded-lg text-base-content/60 hover:text-primary hover:bg-primary/10 transition-colors cursor-pointer"
                          aria-label="Quick Overview"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                      </div>
                      <div className="tooltip tooltip-left" data-tip="Command Center (SKUs, Pricing & Photos)">
                        <button
                          type="button"
                          onClick={() => onNavigateFullPage?.(v.id)}
                          className="p-1.5 rounded-lg text-base-content/60 hover:text-indigo-600 hover:bg-indigo-500/10 transition-colors cursor-pointer"
                          aria-label="Open Command Center"
                        >
                          <ExternalLink className="w-4 h-4" />
                        </button>
                      </div>
                      {v.primary_barcode && (
                        <div className="tooltip tooltip-left" data-tip="Print Barcode Hang-Tag">
                          <button
                            type="button"
                            onClick={() =>
                              printBarcodeTag({
                                barcode: v.primary_barcode,
                                barcodeType: v.primary_barcode_type,
                                sku,
                                productName,
                                variantName: name,
                                sizeName: v.size_name || "",
                                mrp,
                                sellingPrice: retailPrice,
                              })
                            }
                            className="p-1.5 rounded-lg text-base-content/60 hover:text-indigo-600 hover:bg-indigo-500/10 transition-colors cursor-pointer"
                            aria-label="Print Barcode Hang-Tag"
                          >
                            <Printer className="w-4 h-4" />
                          </button>
                        </div>
                      )}
                      <div className="tooltip tooltip-left" data-tip="Edit Variant & Photos">
                        <button
                          type="button"
                          onClick={() => onEdit?.(v)}
                          className="p-1.5 rounded-lg text-base-content/60 hover:text-amber-600 hover:bg-amber-500/10 transition-colors cursor-pointer"
                          aria-label="Edit Variant"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                      </div>
                      <div className="tooltip tooltip-left tooltip-error" data-tip="Delete Variant">
                        <button
                          type="button"
                          onClick={() => onDelete?.(v)}
                          className="p-1.5 rounded-lg text-base-content/60 hover:text-rose-600 hover:bg-rose-500/10 transition-colors cursor-pointer"
                          aria-label="Delete Variant"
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
