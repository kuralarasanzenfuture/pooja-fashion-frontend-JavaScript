import { useMemo } from "react";
import {
  X,
  ExternalLink,
  Layers,
  ScanBarcode,
  DollarSign,
  Printer,
  Edit2,
  Image as ImageIcon,
} from "lucide-react";
import { Button } from "../../../../common/components/ui/buttons/index.js";
import { useModalAnimation } from "../../../../common/hooks/useModalAnimation.js";
import { useVariantImages } from "../hooks/useProductVariants.js";
import VariantThumb from "./VariantThumb.jsx";
import BarcodePreviewBadge from "./BarcodePreviewBadge.jsx";
import StockQtyBadge from "./StockQtyBadge.jsx";
import {
  formatVariantName,
  formatCurrency,
  normalizeVariantImageUrl,
  printBarcodeTag,
} from "../utils/variantHelper.js";

/**
 * Quick Overview Modal for a Variant showing Multi-Photo Gallery, SKUs, Primary Barcode, and Pricing snapshot.
 */
export default function VariantDetailsModal({
  isOpen = false,
  onClose,
  variant = null,
  onOpenCommandCenter,
  onEdit,
  onImageClick,
}) {
  const { isRendered, handleClose, backdropClasses, cardClasses } = useModalAnimation(
    isOpen && Boolean(variant),
    onClose
  );

  const { data: imagesResp } = useVariantImages(variant?.id, {
    enabled: Boolean(isOpen && variant?.id),
  });

  const galleryImages = useMemo(() => {
    const raw =
      (Array.isArray(imagesResp?.data) && imagesResp.data) ||
      (Array.isArray(imagesResp?.images) && imagesResp.images) ||
      (Array.isArray(imagesResp?.data?.images) && imagesResp.data.images) ||
      (Array.isArray(variant?.images) && variant.images) ||
      [];
    return raw;
  }, [imagesResp, variant]);

  if (!isRendered || !variant) return null;

  const name = formatVariantName(variant.variant_name || variant.sku || `Variant #${variant.id}`);
  const productName = variant.product?.name || variant.product_name || `Product #${variant.product_id}`;
  const sku = variant.sku || variant.variant_code || "—";
  const colorName = variant.color?.name || variant.color_name || "—";
  const colorHex = variant.color?.hex_code || variant.color_hex_code || null;
  const materialName = variant.material?.name || variant.material_name || "—";
  const items = Array.isArray(variant.items) ? variant.items : [];
  const primaryPhoto =
    galleryImages.find((im) => im.is_primary)?.image_url ||
    galleryImages[0]?.image_url ||
    variant.default_image;

  return (
    <div
      className={backdropClasses}
      onClick={handleClose}
      role="dialog"
      aria-modal="true"
    >
      <div
        className={`w-full max-w-2xl rounded-3xl bg-base-100 border border-base-300 shadow-2xl overflow-hidden ${cardClasses}`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-5 border-b border-base-200 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3.5 min-w-0">
            <VariantThumb
              url={primaryPhoto}
              name={name}
              colorHex={colorHex}
              imagesCount={galleryImages.length || variant.images_count}
              size="lg"
              onImageClick={onImageClick}
            />
            <div className="min-w-0">
              <h3 className="text-base sm:text-lg font-extrabold text-base-content truncate">
                {name}
              </h3>
              <p className="text-xs text-base-content/60 truncate">
                {productName} • <span className="font-mono font-bold text-primary">{sku}</span>
              </p>
            </div>
          </div>
          <div className="tooltip tooltip-left" data-tip="Close">
            <button
              type="button"
              onClick={handleClose}
              className="p-1.5 rounded-xl text-base-content/40 hover:text-base-content hover:bg-base-200 cursor-pointer"
              aria-label="Close"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="p-6 space-y-5 max-h-[75vh] overflow-y-auto scrollbar-thin">
          {/* Attributes & Live Stock */}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs">
            <div className="p-3 rounded-2xl bg-base-200/50 border border-base-300">
              <span className="text-[10px] font-bold uppercase text-base-content/50 block">Stock Qty</span>
              <div className="mt-1">
                <StockQtyBadge item={variant} />
              </div>
            </div>
            <div className="p-3 rounded-2xl bg-base-200/50 border border-base-300">
              <span className="text-[10px] font-bold uppercase text-base-content/50 block">Color</span>
              <div className="flex items-center gap-1.5 font-bold mt-1">
                {colorHex && <span className="w-3 h-3 rounded-full border border-base-300" style={{ backgroundColor: colorHex }} />}
                <span className="truncate">{colorName}</span>
              </div>
            </div>
            <div className="p-3 rounded-2xl bg-base-200/50 border border-base-300">
              <span className="text-[10px] font-bold uppercase text-base-content/50 block">Material</span>
              <span className="font-bold mt-1 block truncate">{materialName}</span>
            </div>
            <div className="p-3 rounded-2xl bg-base-200/50 border border-base-300">
              <span className="text-[10px] font-bold uppercase text-base-content/50 block">Size SKUs</span>
              <span className="font-bold mt-1 block">{variant.items_count ?? items.length} SKU(s)</span>
            </div>
            <div className="p-3 rounded-2xl bg-base-200/50 border border-base-300">
              <span className="text-[10px] font-bold uppercase text-base-content/50 block">GST Slab</span>
              <span className="font-bold mt-1 block truncate">
                {variant.primary_tax_rate != null ? `${variant.primary_tax_rate}% GST` : "Parent Product Tax"}
              </span>
            </div>
          </div>

          {/* Multi-Photo Gallery Strip */}
          {galleryImages.length > 0 && (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs font-bold text-base-content">
                <span className="inline-flex items-center gap-2">
                  <ImageIcon className="w-4 h-4 text-primary" />
                  Variant Colorway Gallery ({galleryImages.length})
                </span>
              </div>
              <div className="flex items-center gap-2.5 overflow-x-auto pb-1 scrollbar-thin">
                {galleryImages.map((img, i) => {
                  const src = normalizeVariantImageUrl(img.image_url);
                  return (
                    <div
                      key={img.id || i}
                      onClick={() =>
                        onImageClick?.({
                          src,
                          title: img.alt_text || `${name} - Photo ${i + 1}`,
                        })
                      }
                      className={`relative w-16 h-16 rounded-2xl overflow-hidden shrink-0 border-2 cursor-pointer transition-all hover:scale-105 ${
                        img.is_primary ? "border-primary ring-2 ring-primary/20" : "border-base-300"
                      }`}
                    >
                      <img
                        src={src}
                        alt={img.alt_text || `${name} photo ${i + 1}`}
                        className="w-full h-full object-cover"
                      />
                      {img.is_primary && (
                        <span className="absolute top-1 left-1 text-[8px] font-black uppercase px-1.5 py-0.5 rounded bg-primary text-primary-content">
                          Cover
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Pricing Matrix Snapshot */}
          <div className="rounded-2xl border border-base-300 bg-base-200/30 p-4 space-y-3">
            <div className="flex items-center gap-2 text-xs font-bold text-base-content">
              <DollarSign className="w-4 h-4 text-primary" />
              <span>Active Rate Matrix</span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div>
                <span className="text-[10px] font-bold uppercase text-base-content/50">Retail Price</span>
                <p className="font-mono font-extrabold text-sm text-primary mt-0.5">
                  {formatCurrency(variant.active_retail_price)}
                </p>
              </div>
              <div>
                <span className="text-[10px] font-bold uppercase text-base-content/50">MRP</span>
                <p className="font-mono font-bold text-sm mt-0.5">
                  {formatCurrency(variant.active_mrp)}
                </p>
              </div>
              <div>
                <span className="text-[10px] font-bold uppercase text-base-content/50">Wholesale</span>
                <p className="font-mono font-bold text-sm mt-0.5">
                  {formatCurrency(variant.active_wholesale_price)}
                </p>
              </div>
              <div>
                <span className="text-[10px] font-bold uppercase text-base-content/50">Cost Price</span>
                <p className="font-mono font-bold text-sm mt-0.5">
                  {formatCurrency(variant.active_cost_price)}
                </p>
              </div>
            </div>
          </div>

          {/* Size SKUs list */}
          {items.length > 0 && (
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-xs font-bold text-base-content">
                <Layers className="w-4 h-4 text-primary" />
                <span>Sellable Size / Unit SKUs</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {items.map((it) => (
                  <div
                    key={it.id}
                    className="px-3 py-1.5 rounded-xl bg-base-200/70 border border-base-300 text-xs flex items-center gap-2"
                  >
                    <span className="font-bold text-primary">{it.size_code || it.size_name || "STD"}</span>
                    <span className="font-mono text-[11px] text-base-content/75">{it.sku}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Barcode preview */}
          {variant.primary_barcode && (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs font-bold text-base-content">
                <span className="inline-flex items-center gap-2">
                  <ScanBarcode className="w-4 h-4 text-primary" />
                  Primary POS Barcode Label
                </span>
                <div className="tooltip tooltip-left" data-tip="Print barcode label hang-tag">
                  <button
                    type="button"
                    onClick={() =>
                      printBarcodeTag({
                        barcode: variant.primary_barcode,
                        barcodeType: variant.primary_barcode_type,
                        sku,
                        productName,
                        variantName: name,
                        mrp: variant.active_mrp,
                        sellingPrice: variant.active_retail_price,
                      })
                    }
                    className="inline-flex items-center gap-1 text-[11px] font-bold text-primary hover:underline cursor-pointer"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    Print Label
                  </button>
                </div>
              </div>
              <BarcodePreviewBadge
                barcode={variant.primary_barcode}
                barcodeType={variant.primary_barcode_type}
                isPrimary
                size="lg"
              />
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 bg-base-200/40 border-t border-base-300 flex flex-wrap items-center justify-between gap-2">
          <div className="tooltip tooltip-top" data-tip="Edit variant details and photos">
            <Button
              variant="ghost"
              size="sm"
              icon={Edit2}
              onClick={() => {
                handleClose();
                onEdit?.(variant);
              }}
            >
              Quick Edit
            </Button>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" onClick={handleClose}>
              Close
            </Button>
            <Button
              variant="clip-six"
              size="sm"
              icon={ExternalLink}
              onClick={() => {
                handleClose();
                onOpenCommandCenter?.(variant.id);
              }}
            >
              Open Pricing, Barcodes & SKUs
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
