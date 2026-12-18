import {
  Copy,
  Check,
  Eye,
  Edit2,
  Trash2,
  ExternalLink,
  Layers,
  Plus,
  Star,
  Sparkles,
  Image as ImageIcon,
} from "lucide-react";
import VariantThumb from "./VariantThumb.jsx";
import BarcodePreviewBadge from "./BarcodePreviewBadge.jsx";
import StockQtyBadge from "./StockQtyBadge.jsx";
import {
  formatVariantName,
  formatCurrency,
  calculateDiscountPercentage,
  printBarcodeTag,
} from "../utils/variantHelper.js";
import { Button } from "../../../../common/components/ui/buttons/index.js";

/**
 * Bento Card Grid View for Product Variants -> Multi-Photos -> SKUs -> Barcodes -> Pricing.
 * Matches ProductCardsView luxury showcase cards and standardized application tooltips.
 */
export default function VariantCardsView({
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
        <h3 className="text-base sm:text-lg font-bold text-base-content">No variants found</h3>
        <p className="text-xs sm:text-sm text-base-content/60 mt-1 max-w-sm mx-auto">
          Try clearing your search or create a new variant with multiple photos, automatic SKU, GS1 barcode, and pricing.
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
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
      {variants.map((v, idx) => {
        const name = formatVariantName(v.variant_name || v.sku || `Variant #${v.id}`);
        const productName = v.product?.name || v.product_name || `Product #${v.product_id}`;
        const productCode = v.product?.code || v.product_code || "";
        const sku = v.sku || v.variant_code || "";
        const colorName = v.color?.name || v.color_name || "";
        const colorHex = v.color?.hex_code || v.color_hex_code || null;
        const materialName = v.material?.name || v.material_name || "";
        const items = Array.isArray(v.items) ? v.items : [];
        const retailPrice = v.active_retail_price;
        const mrp = v.active_mrp;
        const wholesalePrice = v.active_wholesale_price;
        const discountPct = calculateDiscountPercentage(mrp, retailPrice);
        const isActive = v.is_active !== undefined ? Boolean(v.is_active) : true;
        const isCopied = copiedKey === `card-sku-${v.id}`;
        const photosCount = Number(v.images_count || 0);

        return (
          <div
            key={v.id}
            onClick={() => onNavigateFullPage?.(v.id)}
            className="rounded-3xl border border-base-300 bg-base-100 overflow-hidden flex flex-col shadow-2xs hover:shadow-md hover:border-primary/40 transition-all duration-200 cursor-pointer group animate-in fade-in-50 slide-in-from-bottom-2 fill-mode-both"
            style={{ animationDelay: `${Math.min(idx * 30, 220)}ms` }}
          >
            {/* Visual Showcase Header (Matching ProductCardsView) */}
            <div className="relative h-40 bg-base-200/45 border-b border-base-200/80 flex items-center justify-center p-4">
              <VariantThumb
                url={v.default_image}
                name={name}
                colorHex={colorHex}
                imagesCount={photosCount}
                size="xl"
                onImageClick={onImageClick}
                className="shadow-sm"
              />

              {/* Top-left Status Toggle */}
              <div className="absolute top-3 left-3" onClick={(e) => e.stopPropagation()}>
                <div
                  className="tooltip tooltip-top"
                  data-tip={isActive ? "Active in POS (click to deactivate)" : "Inactive (click to activate)"}
                >
                  <button
                    type="button"
                    disabled={isStatusPending}
                    onClick={() => onToggleStatus?.(v)}
                    className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border shadow-xs backdrop-blur-md transition-colors cursor-pointer ${
                      isActive
                        ? "bg-emerald-500/90 text-white border-emerald-400/30 hover:bg-emerald-600"
                        : "bg-rose-500/90 text-white border-rose-400/30 hover:bg-rose-600"
                    }`}
                  >
                    {isActive ? "Active" : "Inactive"}
                  </button>
                </div>
              </div>

              {/* Top-right Default Star & Color Chip */}
              <div className="absolute top-3 right-3 flex items-center gap-1.5">
                {v.is_default && (
                  <div className="tooltip tooltip-top" data-tip="Default variant for this product">
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/90 text-white border border-amber-400/40 shadow-xs">
                      <Star className="w-2.5 h-2.5 fill-current" />
                      Default
                    </span>
                  </div>
                )}
              </div>

              {/* Bottom-left Multi-Photo Badge */}
              {photosCount > 1 && (
                <div className="absolute bottom-2.5 left-3">
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-base-100/90 text-base-content/80 border border-base-300 shadow-xs">
                    <ImageIcon className="w-3 h-3 text-primary" />
                    <span>{photosCount} photos</span>
                  </span>
                </div>
              )}
            </div>

            {/* Card Body */}
            <div className="p-5 flex-1 flex flex-col gap-3.5 justify-between">
              <div className="space-y-2.5">
                <div>
                  <div className="flex items-center justify-between gap-2" onClick={(e) => e.stopPropagation()}>
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="font-mono text-[11px] font-bold text-primary bg-primary/10 px-2 py-0.5 rounded-lg border border-primary/15 truncate">
                        {sku || "—"}
                      </span>
                      {sku && (
                        <div className="tooltip tooltip-top" data-tip={isCopied ? "Copied!" : "Copy SKU"}>
                          <button
                            type="button"
                            onClick={() => onCopyCode?.(sku, `card-sku-${v.id}`)}
                            className="p-1 rounded-md text-base-content/40 hover:text-primary hover:bg-base-200 transition-colors cursor-pointer"
                            aria-label="Copy SKU"
                          >
                            {isCopied ? <Check className="w-3 h-3 text-emerald-500" /> : <Copy className="w-3 h-3" />}
                          </button>
                        </div>
                      )}
                    </div>
                    {productCode && (
                      <span className="font-mono text-[10px] text-base-content/45 shrink-0">
                        {productCode}
                      </span>
                    )}
                  </div>

                  <h4 className="font-extrabold text-sm text-base-content truncate group-hover:text-primary transition-colors mt-2">
                    {name}
                  </h4>
                  <p className="text-xs text-base-content/60 truncate mt-0.5">{productName}</p>
                </div>

                {/* Attributes + Size Matrix */}
                <div className="flex flex-wrap items-center gap-1.5">
                  {colorName && (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-base-200/70 border border-base-300 text-[11px] font-semibold">
                      {colorHex && (
                        <span className="w-2.5 h-2.5 rounded-full border border-base-300" style={{ backgroundColor: colorHex }} />
                      )}
                      {colorName}
                    </span>
                  )}
                  {materialName && (
                    <span className="px-2.5 py-0.5 rounded-full bg-base-200/70 border border-base-300 text-[11px] font-medium text-base-content/75">
                      {materialName}
                    </span>
                  )}
                  {items.slice(0, 4).map((it) => (
                    <div key={it.id} className="tooltip tooltip-top" data-tip={it.sku || "SKU"}>
                      <span className="px-2 py-0.5 rounded-lg bg-primary/8 text-primary border border-primary/15 text-[10px] font-bold inline-block">
                        {it.size_code || it.size_name || "STD"}
                      </span>
                    </div>
                  ))}
                  {items.length > 4 && (
                    <span className="text-[10px] font-bold text-base-content/50">+{items.length - 4}</span>
                  )}
                </div>

                {/* Automatic Barcode Strip */}
                <div onClick={(e) => e.stopPropagation()}>
                  {v.primary_barcode ? (
                    <BarcodePreviewBadge
                      barcode={v.primary_barcode}
                      barcodeType={v.primary_barcode_type}
                      copiedKey={copiedKey}
                      copyId={`card-bc-${v.id}`}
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
                      className="tooltip tooltip-top tooltip-primary w-full"
                      data-tip="Generate GS1 EAN-13 barcode on backend"
                    >
                      <button
                        type="button"
                        disabled={isGeneratingBarcode}
                        onClick={() => onGenerateBarcode?.(v)}
                        className="w-full py-2 px-3 rounded-xl text-xs font-bold bg-primary/10 hover:bg-primary/20 text-primary border border-primary/20 inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        Auto-Generate POS Barcode
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* Pricing & Live Stock Grid + Footer Actions */}
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-2.5">
                  <div className="p-2.5 rounded-2xl bg-base-200/50 border border-base-300/80">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-base-content/50 block">
                      Retail / MRP
                    </span>
                    <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
                      <span className="font-mono font-extrabold text-sm text-base-content">
                        {retailPrice != null ? formatCurrency(retailPrice) : "Not set"}
                      </span>
                      {discountPct > 0 && (
                        <span className="text-[10px] font-bold text-emerald-600">{discountPct}% off</span>
                      )}
                    </div>
                    <span className="font-mono text-[10px] text-base-content/60 block mt-0.5 truncate">
                      {mrp != null ? `MRP ${formatCurrency(mrp, "INR", false)}` : "—"}
                      {wholesalePrice != null ? ` · B2B ${formatCurrency(wholesalePrice, "INR", false)}` : ""}
                    </span>
                  </div>
                  <div className="p-2.5 rounded-2xl bg-base-200/50 border border-base-300/80 flex flex-col justify-between">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-base-content/50 block mb-1">
                      Stock Available
                    </span>
                    <StockQtyBadge item={v} />
                  </div>
                </div>

                {/* Footer actions with standardized app tooltips */}
                <div
                  className="pt-2.5 border-t border-base-200 flex items-center justify-between gap-2"
                  onClick={(e) => e.stopPropagation()}
                >
                  <button
                    type="button"
                    onClick={() => onNavigateFullPage?.(v.id)}
                    className="inline-flex items-center gap-1 text-xs font-bold text-primary hover:underline cursor-pointer"
                  >
                    <span>Manage SKUs & Pricing</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </button>
                  <div className="flex items-center gap-1">
                    <div className="tooltip tooltip-top" data-tip="Quick Overview">
                      <button
                        type="button"
                        onClick={() => onViewDetails?.(v)}
                        className="p-1.5 rounded-lg text-base-content/55 hover:text-primary hover:bg-primary/10 transition-colors cursor-pointer"
                        aria-label="Quick Overview"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                    </div>
                    <div className="tooltip tooltip-top" data-tip="Edit Variant & Photos">
                      <button
                        type="button"
                        onClick={() => onEdit?.(v)}
                        className="p-1.5 rounded-lg text-base-content/55 hover:text-amber-600 hover:bg-amber-500/10 transition-colors cursor-pointer"
                        aria-label="Edit Variant"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                    </div>
                    <div className="tooltip tooltip-top tooltip-error" data-tip="Delete Variant">
                      <button
                        type="button"
                        onClick={() => onDelete?.(v)}
                        className="p-1.5 rounded-lg text-base-content/55 hover:text-rose-600 hover:bg-rose-500/10 transition-colors cursor-pointer"
                        aria-label="Delete Variant"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
