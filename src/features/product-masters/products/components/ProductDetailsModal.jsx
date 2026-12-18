import { useState } from "react";
import {
  X,
  Edit2,
  Trash2,
  ArrowRight,
  Layers,
  Info,
  DollarSign,
  Receipt,
  Image as ImageIcon,
  Star,
} from "lucide-react";
import { Button } from "../../../../common/components/ui/buttons/index.js";
import { SlidingTabs, AnimatedTabContent } from "../../../../common/components/tabs/index.js";
import { useModalAnimation } from "../../../../common/hooks/useModalAnimation.js";
import ProductThumb from "./ProductThumb.jsx";
import StockQtyBadge from "../../product-variants/components/StockQtyBadge.jsx";
import { formatProductName, formatCurrency, normalizeProductImageUrl } from "../utils/productHelper.js";
import { useFullProduct } from "../hooks/useProducts.js";

/**
 * ProductDetailsModal
 * Quick overview modal with composite tabbed views (Overview, Variants, Prices, Taxes).
 */
export default function ProductDetailsModal({
  isOpen = false,
  product = null,
  onClose,
  onEdit,
  onDelete,
  onNavigateFullPage,
  onImageClick,
}) {
  const { isRendered, handleClose, backdropClasses, cardClasses } = useModalAnimation(
    isOpen && Boolean(product),
    onClose
  );

  const [activeTab, setActiveTab] = useState("overview");

  // Query full composite details if available
  const { data: fullResponse } = useFullProduct(product?.id, {
    enabled: Boolean(product?.id) && isRendered,
  });

  const fullProduct = fullResponse?.data || product;

  if (!isRendered || !product) return null;

  const name = formatProductName(fullProduct.product_name || fullProduct.productName);
  const code = fullProduct.product_code || fullProduct.productCode || "";
  const isActive = fullProduct.is_active !== undefined ? Boolean(fullProduct.is_active) : true;
  const categoryName = fullProduct.category?.name || fullProduct.category?.categoryName || fullProduct.category_name || fullProduct.categoryName || "—";
  const subcategoryName = fullProduct.subcategory?.name || fullProduct.subcategory?.subcategoryName || fullProduct.subcategory_name || fullProduct.subcategoryName || "—";
  const brandName = fullProduct.brand?.name || fullProduct.brand?.brandName || fullProduct.brand_name || fullProduct.brandName || "Unbranded / Generic";
  const typeName = fullProduct.product_type?.name || fullProduct.product_type?.typeName || fullProduct.type_name || fullProduct.typeName || "Standard";
  const unitName = fullProduct.default_unit?.name || fullProduct.unit_name || "Pieces";
  const unitSymbol = fullProduct.default_unit?.symbol || "Pcs";
  const companyName = fullProduct.company?.name || fullProduct.company_name;

  const variants = fullProduct.variants || [];
  const prices = fullProduct.prices || [];
  const taxes = fullProduct.taxes || [];
  const images = (Array.isArray(fullProduct.images) && fullProduct.images.length > 0)
    ? fullProduct.images
    : fullProduct.default_image
    ? [{ image_url: fullProduct.default_image, is_primary: true, display_order: 0 }]
    : [];

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center p-4 ${backdropClasses}`}
      onClick={handleClose}
      role="dialog"
      aria-modal="true"
    >
      <div
        className={`w-full max-w-2xl max-h-[90vh] rounded-3xl bg-base-100 border border-base-300 shadow-2xl flex flex-col overflow-hidden ${cardClasses}`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header Hero Banner */}
        <div className="relative p-6 bg-gradient-to-r from-purple-900/10 via-base-200/50 to-indigo-900/10 border-b border-base-200 shrink-0">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-4">
              <ProductThumb
                url={fullProduct.default_image}
                name={name}
                size="lg"
                onImageClick={onImageClick}
                className="w-16 h-16 rounded-2xl shadow-sm ring-2 ring-primary/20"
              />
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h2 className="text-lg font-bold text-base-content truncate">{name}</h2>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-xs font-semibold border ${
                      isActive
                        ? "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800/40"
                        : "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800/40"
                    }`}
                  >
                    {isActive ? "Active" : "Inactive"}
                  </span>
                </div>
                <div className="flex items-center gap-2 mt-1 text-xs text-base-content/60 flex-wrap">
                  <span className="font-mono font-semibold text-primary bg-primary/10 px-1.5 py-0.5 rounded border border-primary/20">
                    {code || `PRD-${fullProduct.id}`}
                  </span>
                  {companyName && <span>• {companyName}</span>}
                  <span>• {categoryName}</span>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={handleClose}
              className="p-1.5 rounded-xl text-base-content/40 hover:text-base-content hover:bg-base-200 transition-colors cursor-pointer"
              aria-label="Close"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Tabs */}
          <div className="flex items-center mt-5 border-b border-base-300/80 -mb-6 pb-2.5 overflow-x-auto scrollbar-none">
            <SlidingTabs
              tabs={[
                { id: "overview", label: "Overview", icon: Info },
                { id: "images", label: `Media (${images.length})`, icon: ImageIcon },
                { id: "variants", label: `Variants (${variants.length})`, icon: Layers },
                { id: "pricing", label: `Prices (${prices.length})`, icon: DollarSign },
                { id: "taxes", label: `Taxes (${taxes.length})`, icon: Receipt },
              ]}
              activeTab={activeTab}
              onChange={setActiveTab}
              variant="segmented"
              size="xs"
            />
          </div>
        </div>

        {/* Modal Scrollable Content */}
        <div className="p-6 overflow-y-auto flex-1 space-y-4 scrollbar-thin">
          <AnimatedTabContent activeTab={activeTab}>
          {/* TAB 1: OVERVIEW */}
          {activeTab === "overview" && (
            <div className="space-y-4 animate-in fade-in-50 duration-150">
              {/* Classification Cards */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-3 rounded-2xl bg-base-200/50 border border-base-300">
                  <span className="text-[11px] font-semibold text-base-content/50 uppercase block">Category</span>
                  <span className="font-bold text-xs text-base-content mt-0.5 block truncate">{categoryName}</span>
                </div>
                <div className="p-3 rounded-2xl bg-base-200/50 border border-base-300">
                  <span className="text-[11px] font-semibold text-base-content/50 uppercase block">Subcategory</span>
                  <span className="font-bold text-xs text-base-content mt-0.5 block truncate">{subcategoryName}</span>
                </div>
                <div className="p-3 rounded-2xl bg-base-200/50 border border-base-300">
                  <span className="text-[11px] font-semibold text-base-content/50 uppercase block">Brand</span>
                  <span className="font-bold text-xs text-base-content mt-0.5 block truncate">{brandName}</span>
                </div>
                <div className="p-3 rounded-2xl bg-base-200/50 border border-base-300">
                  <span className="text-[11px] font-semibold text-base-content/50 uppercase block">Product Type</span>
                  <span className="font-bold text-xs text-base-content mt-0.5 block truncate">{typeName}</span>
                </div>
              </div>

              {/* Specs & Inventory Policy */}
              <div className="p-4 rounded-2xl bg-base-200/30 border border-base-300 space-y-2.5">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <h4 className="text-xs font-bold text-base-content uppercase tracking-wider">Inventory & Measurement</h4>
                  <StockQtyBadge item={fullProduct} unitSymbol={unitSymbol} align="right" />
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
                  <div>
                    <span className="text-base-content/50 block">Default Unit</span>
                    <span className="font-semibold text-base-content">{unitName} ({unitSymbol})</span>
                  </div>
                  <div>
                    <span className="text-base-content/50 block">Is Variant Product</span>
                    <span className="font-semibold text-base-content">
                      {fullProduct.is_variant_product ? "Yes (Multi-SKU)" : "No (Single Item)"}
                    </span>
                  </div>
                  <div>
                    <span className="text-base-content/50 block">Track Stock</span>
                    <span className="font-semibold text-base-content">
                      {fullProduct.track_stock ? "Enabled" : "Disabled"}
                    </span>
                  </div>
                  <div>
                    <span className="text-base-content/50 block">Allow Negative Stock</span>
                    <span className="font-semibold text-base-content">
                      {fullProduct.allow_negative_stock ? "Allowed" : "Blocked"}
                    </span>
                  </div>
                  <div>
                    <span className="text-base-content/50 block">Manufacturer</span>
                    <span className="font-semibold text-base-content">{fullProduct.manufacturer_name || "—"}</span>
                  </div>
                  <div>
                    <span className="text-base-content/50 block">Manufacturer Part #</span>
                    <span className="font-semibold text-base-content">{fullProduct.manufacturer_part_no || "—"}</span>
                  </div>
                </div>
              </div>

              {/* Description */}
              {fullProduct.description && (
                <div className="p-4 rounded-2xl bg-base-200/30 border border-base-300">
                  <h4 className="text-xs font-bold text-base-content uppercase tracking-wider mb-1.5">Description</h4>
                  <p className="text-xs text-base-content/75 leading-relaxed whitespace-pre-line">
                    {fullProduct.description}
                  </p>
                </div>
              )}
            </div>
          )}

          {/* TAB 2: MEDIA / IMAGES */}
          {activeTab === "images" && (
            <div className="space-y-4 animate-in fade-in-50 duration-150">
              {images.length === 0 ? (
                <div className="p-10 text-center text-xs text-base-content/50 bg-base-200/30 rounded-2xl border border-base-300">
                  <ImageIcon className="w-8 h-8 mx-auto text-base-content/30 mb-2" />
                  No product images attached to this product yet.
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                  {images.map((img, idx) => {
                    const imgSrc = normalizeProductImageUrl(img.image_url);
                    const isCover = Boolean(img.is_primary);
                    return (
                      <div
                        key={img.id || idx}
                        onClick={() => onImageClick && onImageClick(imgSrc, img.alt_text || name)}
                        className={`group relative rounded-2xl border overflow-hidden bg-base-200/40 cursor-pointer transition-all duration-200 hover:scale-[1.02] ${
                          isCover
                            ? "border-primary ring-2 ring-primary/20 shadow-sm"
                            : "border-base-300 hover:border-primary/40 shadow-2xs"
                        }`}
                      >
                        <div className="aspect-square w-full relative flex items-center justify-center bg-base-100">
                          <img
                            src={imgSrc}
                            alt={img.alt_text || `Product image ${idx + 1}`}
                            className="w-full h-full object-cover transition-transform duration-200 group-hover:scale-105"
                            onError={(e) => {
                              e.currentTarget.style.display = "none";
                            }}
                          />
                          {isCover && (
                            <div className="absolute top-2 left-2 z-10 flex items-center gap-1 px-2 py-0.5 rounded-full bg-primary text-white text-[9px] font-black uppercase tracking-wider shadow-sm">
                              <Star className="w-2.5 h-2.5 fill-current" />
                              <span>Cover</span>
                            </div>
                          )}
                          <div className="absolute bottom-2 left-2 z-10 px-1.5 py-0.5 rounded-md bg-black/60 backdrop-blur-xs text-white text-[9px] font-mono font-bold">
                            #{idx + 1}
                          </div>
                        </div>
                        {img.alt_text && (
                          <div className="p-2 bg-base-100 border-t border-base-200/80">
                            <p className="text-[10px] text-base-content/70 truncate" title={img.alt_text}>
                              {img.alt_text}
                            </p>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* TAB 2: VARIANTS */}
          {activeTab === "variants" && (
            <div className="space-y-3 animate-in fade-in-50 duration-150">
              {variants.length === 0 ? (
                <div className="p-8 text-center text-xs text-base-content/50 bg-base-200/30 rounded-2xl border border-base-300">
                  No variants defined for this product yet.
                </div>
              ) : (
                <div className="rounded-2xl border border-base-300 overflow-hidden">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-base-200/60 font-semibold text-base-content/70 border-b border-base-300">
                      <tr>
                        <th className="py-2.5 px-3">SKU / Variant</th>
                        <th className="py-2.5 px-3">Size</th>
                        <th className="py-2.5 px-3">Color</th>
                        <th className="py-2.5 px-3">Stock Qty</th>
                        <th className="py-2.5 px-3">Unit</th>
                        <th className="py-2.5 px-3 text-right">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-base-200">
                      {variants.map((v) => (
                        <tr key={v.id} className="hover:bg-base-200/40">
                          <td className="py-2.5 px-3">
                            <span className="font-mono font-bold text-primary">{v.sku || "—"}</span>
                            {v.variant_name && <span className="block text-[11px] text-base-content/60">{v.variant_name}</span>}
                          </td>
                          <td className="py-2.5 px-3 font-semibold">{v.size_name || "—"}</td>
                          <td className="py-2.5 px-3">
                            <div className="flex items-center gap-1.5">
                              {v.hex_code && (
                                <span
                                  className="w-3.5 h-3.5 rounded-full border border-base-300"
                                  style={{ backgroundColor: v.hex_code }}
                                />
                              )}
                              <span>{v.color_name || "—"}</span>
                            </div>
                          </td>
                          <td className="py-2.5 px-3">
                            <StockQtyBadge item={v} unitSymbol={v.unit_code || unitSymbol} />
                          </td>
                          <td className="py-2.5 px-3 text-base-content/60">{v.unit_name || unitSymbol}</td>
                          <td className="py-2.5 px-3 text-right">
                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${v.is_active ? "bg-emerald-100 text-emerald-700" : "bg-rose-100 text-rose-700"}`}>
                              {v.is_active ? "Active" : "Inactive"}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* TAB 3: PRICING */}
          {activeTab === "pricing" && (
            <div className="space-y-3 animate-in fade-in-50 duration-150">
              {prices.length === 0 ? (
                <div className="p-8 text-center text-xs text-base-content/50 bg-base-200/30 rounded-2xl border border-base-300">
                  No pricing tiers configured. Standard base rate applies.
                </div>
              ) : (
                <div className="rounded-2xl border border-base-300 overflow-hidden">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-base-200/60 font-semibold text-base-content/70 border-b border-base-300">
                      <tr>
                        <th className="py-2.5 px-3">Tier</th>
                        <th className="py-2.5 px-3">Selling Price</th>
                        <th className="py-2.5 px-3">MRP</th>
                        <th className="py-2.5 px-3">Cost Price</th>
                        <th className="py-2.5 px-3 text-right">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-base-200">
                      {prices.map((p) => (
                        <tr key={p.id} className="hover:bg-base-200/40">
                          <td className="py-2.5 px-3 font-bold text-primary">{p.price_type}</td>
                          <td className="py-2.5 px-3 font-bold">{formatCurrency(p.selling_price)}</td>
                          <td className="py-2.5 px-3 text-base-content/70">{formatCurrency(p.mrp)}</td>
                          <td className="py-2.5 px-3 text-base-content/50">{formatCurrency(p.cost_price)}</td>
                          <td className="py-2.5 px-3 text-right">
                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${p.is_active ? "bg-emerald-100 text-emerald-700" : "bg-rose-100 text-rose-700"}`}>
                              {p.is_active ? "Active" : "Inactive"}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* TAB 4: TAXES */}
          {activeTab === "taxes" && (
            <div className="space-y-3 animate-in fade-in-50 duration-150">
              {taxes.length === 0 ? (
                <div className="p-8 text-center text-xs text-base-content/50 bg-base-200/30 rounded-2xl border border-base-300">
                  No explicit tax slab assigned to this product.
                </div>
              ) : (
                <div className="rounded-2xl border border-base-300 overflow-hidden">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-base-200/60 font-semibold text-base-content/70 border-b border-base-300">
                      <tr>
                        <th className="py-2.5 px-3">Tax Slab</th>
                        <th className="py-2.5 px-3">Rate</th>
                        <th className="py-2.5 px-3">CGST / SGST</th>
                        <th className="py-2.5 px-3">IGST</th>
                        <th className="py-2.5 px-3 text-right">Primary</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-base-200">
                      {taxes.map((t) => (
                        <tr key={t.id} className="hover:bg-base-200/40">
                          <td className="py-2.5 px-3">
                            <span className="font-bold text-base-content">{t.tax_name || `Tax #${t.tax_id}`}</span>
                            {t.tax_code && <span className="block text-[11px] font-mono text-base-content/50">{t.tax_code}</span>}
                          </td>
                          <td className="py-2.5 px-3 font-bold text-primary">{t.rate !== null ? `${t.rate}%` : "—"}</td>
                          <td className="py-2.5 px-3 text-base-content/70">
                            {t.cgst_rate !== null ? `${t.cgst_rate}% / ${t.sgst_rate}%` : "—"}
                          </td>
                          <td className="py-2.5 px-3 text-base-content/70">{t.igst_rate !== null ? `${t.igst_rate}%` : "—"}</td>
                          <td className="py-2.5 px-3 text-right">
                            {t.is_primary ? (
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-primary/10 text-primary border border-primary/20">
                                Primary
                              </span>
                            ) : (
                              <span className="text-[10px] text-base-content/40">Secondary</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
          </AnimatedTabContent>
        </div>

        {/* Modal Footer Toolbar */}
        <div className="flex items-center justify-between px-6 py-4 border-t border-base-200 bg-base-200/30 shrink-0">
          <Button
            variant="clip-four"
            size="sm"
            onClick={() => {
              handleClose();
              onDelete?.(fullProduct);
            }}
            icon={Trash2}
          >
            Delete
          </Button>

          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              icon={Edit2}
              onClick={() => {
                handleClose();
                onEdit?.(fullProduct);
              }}
            >
              Edit Product
            </Button>

            <Button
              variant="primary"
              size="sm"
              icon={ArrowRight}
              iconPosition="right"
              onClick={() => {
                handleClose();
                onNavigateFullPage?.(fullProduct);
              }}
            >
              Full Details
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

