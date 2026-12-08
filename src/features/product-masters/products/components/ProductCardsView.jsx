import React from "react";
import {
  ExternalLink,
  Copy,
  Check,
  Eye,
  Edit2,
  Trash2,
  Tag,
  Building,
  Package,
  Layers,
  ArrowRight,
  TrendingUp,
} from "lucide-react";
import ProductThumb from "./ProductThumb.jsx";
import { formatProductName, formatCurrency } from "../utils/productHelper.js";

/**
 * ProductCardsView
 * Rich visual merchandising cards grid for browsing catalog products.
 */
export default function ProductCardsView({
  products = [],
  copiedKey = null,
  onCopyCode,
  onToggleStatus,
  isStatusPending = false,
  onImageClick,
  onViewDetails,
  onNavigateFullPage,
  onEdit,
  onDelete,
}) {
  if (!products || products.length === 0) return null;

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
      {products.map((product, index) => {
        const name = formatProductName(product.product_name || product.productName);
        const code = product.product_code || product.productCode || "";
        const id = product.id;
        const imageUrl = product.default_image || product.defaultImage;
        const categoryName = product.category?.name || product.category?.categoryName || product.category_name || product.categoryName;
        const subcategoryName = product.subcategory?.name || product.subcategory?.subcategoryName || product.subcategory_name || product.subcategoryName;
        const brandName = product.brand?.name || product.brand?.brandName || product.brand_name || product.brandName;
        const typeName = product.product_type?.name || product.product_type?.typeName || product.type_name || product.typeName;
        const unitSymbol = product.default_unit?.symbol || product.default_unit?.name || product.unit_name || "Pcs";
        const price = product.representative_price !== undefined ? product.representative_price : null;
        const variantCount = Number(product.variant_count || 0);
        const isActive = product.is_active !== undefined ? Boolean(product.is_active) : true;
        const companyName = product.company?.name || product.company_name;

        return (
          <div
            key={id}
            className="group bg-base-100 rounded-3xl border border-base-300 overflow-hidden shadow-2xs hover:shadow-md hover:border-primary/30 transition-all duration-200 flex flex-col animate-in fade-in-50 zoom-in-95 duration-200"
            style={{ animationDelay: `${Math.min(index * 25, 200)}ms` }}
          >
            {/* Image / Header Visual Section */}
            <div className="relative h-44 bg-base-200/50 overflow-hidden flex items-center justify-center p-4">
              <ProductThumb
                url={imageUrl}
                name={name}
                size="xl"
                onImageClick={onImageClick}
                className="w-32 h-32 rounded-2xl shadow-sm"
              />

              {/* Status Badge Top Left */}
              <div className="absolute top-3 left-3">
                <span
                  className={`px-2.5 py-0.5 rounded-full text-xs font-semibold border backdrop-blur-md shadow-xs ${
                    isActive
                      ? "bg-emerald-500/90 text-white border-emerald-400/30"
                      : "bg-rose-500/90 text-white border-rose-400/30"
                  }`}
                >
                  {isActive ? "Active" : "Inactive"}
                </span>
              </div>

              {/* Category Pill Top Right */}
              {categoryName && (
                <div className="absolute top-3 right-3">
                  <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-base-100/90 text-base-content/80 border border-base-300 shadow-xs truncate max-w-[120px] block">
                    {categoryName}
                  </span>
                </div>
              )}
            </div>

            {/* Body Info */}
            <div className="p-4 flex-1 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[11px] font-semibold text-primary bg-primary/10 px-1.5 py-0.5 rounded border border-primary/20">
                    {code || `PRD-${id}`}
                  </span>
                  {code && (
                    <button
                      type="button"
                      onClick={() => onCopyCode?.(code, `prod-card-${id}`)}
                      className="text-base-content/40 hover:text-primary transition-colors cursor-pointer"
                      title="Copy code"
                    >
                      {copiedKey === `prod-card-${id}` ? (
                        <Check className="w-3.5 h-3.5 text-emerald-500" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                    </button>
                  )}
                </div>

                <h3
                  onClick={() => onNavigateFullPage?.(product)}
                  className="font-bold text-sm text-base-content mt-2 line-clamp-2 hover:text-primary transition-colors cursor-pointer"
                  title={name}
                >
                  {name}
                </h3>

                {brandName && (
                  <p className="text-xs text-base-content/50 mt-1 flex items-center gap-1 truncate">
                    <Tag className="w-3 h-3 shrink-0" />
                    <span>{brandName}</span>
                    {typeName && <span>• {typeName}</span>}
                  </p>
                )}
              </div>

              {/* Price & Variants Footer */}
              <div className="mt-4 pt-3 border-t border-base-200">
                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-[10px] text-base-content/50 font-semibold uppercase block">
                      Price
                    </span>
                    <span className="font-bold text-sm text-base-content">
                      {formatCurrency(price)}
                    </span>
                  </div>

                  <div className="text-right">
                    <span className="text-[10px] text-base-content/50 font-semibold uppercase block">
                      Inventory
                    </span>
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-purple-700 dark:text-purple-300">
                      <Layers className="w-3 h-3" />
                      <span>{variantCount} {variantCount === 1 ? "SKU" : "SKUs"}</span>
                    </span>
                  </div>
                </div>

                {/* Toolbar */}
                <div className="mt-3.5 pt-3 border-t border-base-200/80 flex items-center justify-between">
                  {/* Status Switch */}
                  <label className="inline-flex cursor-pointer items-center gap-1.5 select-none">
                    <input
                      type="checkbox"
                      checked={isActive}
                      onChange={() => onToggleStatus?.(product)}
                      disabled={isStatusPending}
                      className="toggle toggle-success toggle-xs"
                    />
                    <span className="text-[11px] font-semibold text-base-content/70">
                      {isActive ? "Active" : "Inactive"}
                    </span>
                  </label>

                  {/* Actions */}
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => onViewDetails?.(product)}
                      className="p-1.5 rounded-lg text-base-content/60 hover:text-primary hover:bg-primary/10 transition-colors cursor-pointer"
                      title="Quick Details"
                    >
                      <Eye className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onNavigateFullPage?.(product)}
                      className="p-1.5 rounded-lg text-base-content/60 hover:text-indigo-600 hover:bg-indigo-500/10 transition-colors cursor-pointer"
                      title="Full Product Page"
                    >
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onEdit?.(product)}
                      className="p-1.5 rounded-lg text-base-content/60 hover:text-amber-600 hover:bg-amber-500/10 transition-colors cursor-pointer"
                      title="Edit Product"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDelete?.(product)}
                      className="p-1.5 rounded-lg text-base-content/60 hover:text-rose-600 hover:bg-rose-500/10 transition-colors cursor-pointer"
                      title="Delete Product"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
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

