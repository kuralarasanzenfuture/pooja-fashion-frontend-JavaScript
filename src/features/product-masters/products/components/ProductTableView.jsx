import React from "react";
import {
  ExternalLink,
  Copy,
  Check,
  Eye,
  Edit2,
  Trash2,
  Building,
  Package,
  Plus,
  Layers,
  Sparkles,
  ArrowRight,
  TrendingUp,
  Tag,
} from "lucide-react";
import ProductThumb from "./ProductThumb.jsx";
import { formatProductName, formatCurrency } from "../utils/productHelper.js";
import { Button } from "../../../../common/components/ui/buttons/index.js";

/**
 * ProductTableView
 * High-density data table for managing fashion & textile products.
 */
export default function ProductTableView({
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
  onAddProduct,
}) {
  if (!products || products.length === 0) {
    return (
      <div className="rounded-3xl border border-base-300 bg-base-100 p-12 text-center shadow-xs">
        <div className="w-16 h-16 rounded-3xl bg-primary/10 text-primary mx-auto flex items-center justify-center mb-4">
          <Package className="w-8 h-8" />
        </div>
        <h3 className="text-base sm:text-lg font-bold text-base-content">
          No products found
        </h3>
        <p className="text-xs sm:text-sm text-base-content/60 mt-1 max-w-sm mx-auto">
          No products match your current search or filter criteria. Try adjusting your query or catalogue a new product.
        </p>
        {onAddProduct && (
          <div className="mt-5">
            <Button variant="clip-six" size="sm" icon={Plus} onClick={onAddProduct}>
              Add Product
            </Button>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="bg-base-100 rounded-3xl border border-base-300 overflow-hidden shadow-2xs">
      <div className="overflow-x-auto scrollbar-none">
        <table className="w-full text-left border-collapse table-auto">
          <thead>
            <tr className="border-b border-base-300 bg-base-200/50 text-[11px] font-semibold uppercase tracking-wider text-base-content/60">
              <th className="py-3.5 px-5 first:rounded-tl-3xl">Product Details</th>
              <th className="py-3.5 px-4 hidden md:table-cell">Category</th>
              <th className="py-3.5 px-4 hidden lg:table-cell">Brand & Type</th>
              <th className="py-3.5 px-4 whitespace-nowrap">Price (MRP / Rep)</th>
              <th className="py-3.5 px-4 text-center whitespace-nowrap hidden sm:table-cell">Variants / Unit</th>
              <th className="py-3.5 px-4 whitespace-nowrap hidden xl:table-cell">Stock Tracking</th>
              <th className="py-3.5 px-4 whitespace-nowrap">Status</th>
              <th className="py-3.5 px-5 text-right whitespace-nowrap last:rounded-tr-3xl">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-base-200 text-sm">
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
              const isVariantProduct = Boolean(product.is_variant_product);
              const trackStock = Boolean(product.track_stock);
              const isActive = product.is_active !== undefined ? Boolean(product.is_active) : true;
              const companyName = product.company?.name || product.company_name;

              return (
                <tr
                  key={id}
                  className="hover:bg-base-200/50 transition-all duration-200 group animate-in fade-in-50 slide-in-from-bottom-2 duration-300 fill-mode-both"
                  style={{ animationDelay: `${Math.min(index * 25, 200)}ms` }}
                >
                  {/* Product Details */}
                  <td className="py-4 px-5">
                    <div className="flex items-center gap-3">
                      <ProductThumb
                        url={imageUrl}
                        name={name}
                        size="md"
                        onImageClick={onImageClick}
                      />
                      <div className="flex flex-col min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <button
                            type="button"
                            onClick={() => onNavigateFullPage?.(product)}
                            className="font-bold text-base-content hover:text-primary transition-colors text-left line-clamp-1 truncate cursor-pointer text-sm"
                            title={name}
                          >
                            {name}
                          </button>
                        </div>
                        <div className="flex items-center gap-2 mt-0.5">
                          <span className="font-mono text-[11px] font-semibold text-primary bg-primary/10 px-1.5 py-0.5 rounded border border-primary/20">
                            {code || `PRD-${id}`}
                          </span>
                          {code && (
                            <button
                              type="button"
                              onClick={() => onCopyCode?.(code, `prod-${id}`)}
                              className="text-base-content/40 hover:text-primary transition-colors cursor-pointer"
                              title="Copy Product Code"
                            >
                              {copiedKey === `prod-${id}` ? (
                                <Check className="w-3 h-3 text-emerald-500" />
                              ) : (
                                <Copy className="w-3 h-3" />
                              )}
                            </button>
                          )}
                          {companyName && (
                            <span className="text-[11px] text-base-content/40 hidden sm:inline truncate max-w-[120px]">
                              • {companyName}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  </td>

                  {/* Category & Subcategory */}
                  <td className="py-4 px-4 hidden md:table-cell">
                    <div className="flex flex-col">
                      <span className="font-semibold text-base-content text-xs">
                        {categoryName || "—"}
                      </span>
                      {subcategoryName && (
                        <span className="text-[11px] text-base-content/50">
                          {subcategoryName}
                        </span>
                      )}
                    </div>
                  </td>

                  {/* Brand & Product Type */}
                  <td className="py-4 px-4 hidden lg:table-cell">
                    <div className="flex flex-col">
                      <span className="font-semibold text-base-content text-xs flex items-center gap-1">
                        <Tag className="w-3 h-3 text-base-content/40 shrink-0" />
                        <span>{brandName || "Generic / Unbranded"}</span>
                      </span>
                      {typeName && (
                        <span className="text-[11px] text-base-content/50 mt-0.5">
                          {typeName}
                        </span>
                      )}
                    </div>
                  </td>

                  {/* Representative Price / MRP */}
                  <td className="py-4 px-4 whitespace-nowrap">
                    <div className="flex flex-col">
                      <span className="font-bold text-base-content text-sm">
                        {formatCurrency(price)}
                      </span>
                      <span className="text-[10px] text-base-content/40 font-medium">
                        Standard Base
                      </span>
                    </div>
                  </td>

                  {/* Variants / Unit */}
                  <td className="py-4 px-4 text-center whitespace-nowrap hidden sm:table-cell">
                    <div className="inline-flex items-center gap-1.5">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${
                          variantCount > 0
                            ? "bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-950/40 dark:text-purple-300 dark:border-purple-800/40"
                            : "bg-base-200 text-base-content/60 border-base-300"
                        }`}
                      >
                        <Layers className="w-3 h-3" />
                        <span>{variantCount} {variantCount === 1 ? "SKU" : "SKUs"}</span>
                      </span>
                      <span className="text-xs text-base-content/50 font-medium">
                        / {unitSymbol}
                      </span>
                    </div>
                  </td>

                  {/* Stock Tracking */}
                  <td className="py-4 px-4 whitespace-nowrap hidden xl:table-cell">
                    {trackStock ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/30 dark:text-emerald-300 dark:border-emerald-800/30">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                        Tracked
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-base-200 text-base-content/60 border border-base-300">
                        Non-Tracked
                      </span>
                    )}
                  </td>

                  {/* Status Toggle (Matching Brand / Unit module) */}
                  <td className="py-4 px-4 whitespace-nowrap">
                    <label className="inline-flex cursor-pointer items-center gap-2 select-none">
                      <input
                        type="checkbox"
                        checked={isActive}
                        onChange={() => onToggleStatus?.(product)}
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
                  </td>

                  {/* Actions */}
                  <td className="py-4 px-5 text-right whitespace-nowrap">
                    <div className="flex items-center justify-end gap-1">
                      <div className="tooltip tooltip-left" data-tip="Quick Overview">
                        <button
                          type="button"
                          onClick={() => onViewDetails?.(product)}
                          className="p-1.5 rounded-lg text-base-content/60 hover:text-primary hover:bg-primary/10 transition-colors cursor-pointer"
                          aria-label="Quick Overview"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                      </div>
                      <div className="tooltip tooltip-left" data-tip="Full Product Page">
                        <button
                          type="button"
                          onClick={() => onNavigateFullPage?.(product)}
                          className="p-1.5 rounded-lg text-base-content/60 hover:text-indigo-600 hover:bg-indigo-500/10 transition-colors cursor-pointer"
                          aria-label="Full Product Page"
                        >
                          <ArrowRight className="w-4 h-4" />
                        </button>
                      </div>
                      <div className="tooltip tooltip-left" data-tip="Edit Product">
                        <button
                          type="button"
                          onClick={() => onEdit?.(product)}
                          className="p-1.5 rounded-lg text-base-content/60 hover:text-amber-600 hover:bg-amber-500/10 transition-colors cursor-pointer"
                          aria-label="Edit Product"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                      </div>
                      <div className="tooltip tooltip-left tooltip-error" data-tip="Delete Product">
                        <button
                          type="button"
                          onClick={() => onDelete?.(product)}
                          className="p-1.5 rounded-lg text-base-content/60 hover:text-rose-600 hover:bg-rose-500/10 transition-colors cursor-pointer"
                          aria-label="Delete Product"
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

