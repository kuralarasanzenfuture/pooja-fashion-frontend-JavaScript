import React, { useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Package,
  Layers,
  Tag,
  Building,
  DollarSign,
  Receipt,
  ScanBarcode,
  Image as ImageIcon,
  Edit2,
  Trash2,
  Copy,
  Check,
  Plus,
  CheckCircle2,
  XCircle,
  ExternalLink,
  Calendar,
  AlertTriangle,
  Sparkles,
} from "lucide-react";
import { Button } from "../../../../common/components/ui/buttons/index.js";
import { useModalAnimation } from "../../../../common/hooks/useModalAnimation.js";
import { toast } from "../../../../common/components/toast/index.js";
import ImageViewerModal from "../../../../common/components/ui/ImageViewerModal.jsx";
import { SlidingTabs, AnimatedTabContent } from "../../../../common/components/tabs/index.js";
import ProductThumb from "../components/ProductThumb.jsx";
import ProductDeleteModal from "../components/ProductDeleteModal.jsx";
import ProductFormModal from "../components/ProductFormModal.jsx";
import {
  useFullProduct,
  useUpdateProductStatus,
  useDeleteProduct,
  useAddProductVariant,
  useAddProductBarcode,
  useAddProductPrice,
  useAddProductTax,
  useAddProductImage,
} from "../hooks/useProducts.js";
import { formatProductName, formatCurrency } from "../utils/productHelper.js";
import { useSizes } from "../../sizes/hooks/useSizes.js";
import { useColors } from "../../colors/hooks/useColors.js";
import { useTaxes } from "../../taxes/hooks/useTaxes.js";

/**
 * ProductViewPage
 * Full dedicated view page for inspecting and managing a complete composite product.
 */
export default function ProductViewPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState("overview");
  const [copiedKey, setCopiedKey] = useState(null);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [imageViewer, setImageViewer] = useState({ isOpen: false, src: "", title: "" });

  // Sub-resource Add Modal state
  const [subModal, setSubModal] = useState({ open: false, type: null }); // type: "variant" | "barcode" | "price" | "tax" | "image"
  const [subForm, setSubForm] = useState({});
  const [isSubmittingSub, setIsSubmittingSub] = useState(false);

  const subModalAnim = useModalAnimation(
    subModal.open,
    () => setSubModal({ open: false, type: null })
  );

  // Fetch full product composite
  const { data: response, isLoading, isError, refetch } = useFullProduct(id);
  const product = response?.data || response;

  // Mutations
  const updateStatusMutation = useUpdateProductStatus();
  const deleteMutation = useDeleteProduct();
  const addVariantMutation = useAddProductVariant(id);
  const addBarcodeMutation = useAddProductBarcode(id);
  const addPriceMutation = useAddProductPrice(id);
  const addTaxMutation = useAddProductTax(id);
  const addImageMutation = useAddProductImage(id);

  // Auxiliary dropdown data for sub-modals
  const { data: sizesResp } = useSizes({ company_id: product?.company_id, limit: 100, is_active: true });
  const sizesList = sizesResp?.data || [];

  const { data: colorsResp } = useColors({ company_id: product?.company_id, limit: 100, is_active: true });
  const colorsList = colorsResp?.data || [];

  const { data: taxesResp } = useTaxes({ company_id: product?.company_id, limit: 100, is_active: true });
  const taxesList = taxesResp?.data || [];

  if (isLoading) {
    return (
      <div className="space-y-6 pb-12 animate-pulse">
        <div className="h-8 bg-base-200 rounded-xl w-48" />
        <div className="h-44 bg-base-200 rounded-3xl w-full" />
        <div className="h-96 bg-base-200 rounded-3xl w-full" />
      </div>
    );
  }

  if (isError || !product) {
    return (
      <div className="p-12 text-center bg-base-100 rounded-3xl border border-base-300 shadow-sm max-w-lg mx-auto my-12 space-y-4">
        <div className="w-14 h-14 rounded-2xl bg-rose-500/10 text-rose-600 flex items-center justify-center mx-auto">
          <AlertTriangle className="w-7 h-7" />
        </div>
        <h3 className="text-lg font-bold text-base-content">Product Not Found</h3>
        <p className="text-xs text-base-content/60">
          The requested product ID does not exist or has been deleted.
        </p>
        <Button variant="primary" size="sm" icon={ArrowLeft} onClick={() => navigate("/products")}>
          Back to Products Catalog
        </Button>
      </div>
    );
  }

  const name = formatProductName(product.product_name || product.productName);
  const code = product.product_code || product.productCode || "";
  const isActive = Boolean(product.is_active);
  const categoryName = product.category?.name || product.category_name || "—";
  const subcategoryName = product.subcategory?.name || product.subcategory_name;
  const brandName = product.brand?.name || product.brand_name || "Unbranded / Generic";
  const typeName = product.product_type?.name || product.type_name || "Standard";
  const unitSymbol = product.default_unit?.symbol || "Pcs";
  const companyName = product.company?.name || product.company_name;

  const variants = product.variants || [];
  const prices = product.prices || [];
  const taxes = product.taxes || [];
  const barcodes = product.barcodes || [];
  const images = product.images || [];

  const handleCopyCode = async (val, key) => {
    if (!val) return;
    try {
      await navigator.clipboard.writeText(val);
      setCopiedKey(key);
      toast.success(`Copied "${val}" to clipboard!`);
      setTimeout(() => setCopiedKey(null), 2000);
    } catch {
      toast.error("Failed to copy.");
    }
  };

  const handleToggleStatus = async () => {
    const nextStatus = !isActive;
    try {
      await updateStatusMutation.mutateAsync({ id: product.id, isActive: nextStatus });
      toast.success(`Product "${name}" is now ${nextStatus ? "Active" : "Inactive"}.`);
      refetch();
    } catch (err) {
      toast.error("Failed to update status.");
    }
  };

  const handleDeleteConfirm = async () => {
    setIsDeleting(true);
    try {
      await deleteMutation.mutateAsync(product.id);
      toast.success(`Product "${name}" deleted successfully.`);
      navigate("/products");
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to delete product.");
    } finally {
      setIsDeleting(false);
      setIsDeleteModalOpen(false);
    }
  };

  // Sub-resource submit handler
  const handleSubSubmit = async (e) => {
    e.preventDefault();
    setIsSubmittingSub(true);
    try {
      if (subModal.type === "variant") {
        await addVariantMutation.mutateAsync({
          sku: subForm.sku?.trim() || undefined,
          variant_name: subForm.variant_name?.trim() || undefined,
          size_id: subForm.size_id ? Number(subForm.size_id) : undefined,
          color_id: subForm.color_id ? Number(subForm.color_id) : undefined,
          track_stock: subForm.track_stock !== undefined ? Boolean(subForm.track_stock) : true,
          is_active: true,
        });
        toast.success("Variant SKU added successfully.");
      } else if (subModal.type === "barcode") {
        await addBarcodeMutation.mutateAsync({
          variant_id: Number(subForm.variant_id || variants[0]?.id),
          barcode: subForm.barcode?.trim() || undefined,
          barcode_type: subForm.barcode_type || "INTERNAL",
          is_primary: Boolean(subForm.is_primary),
          is_active: true,
        });
        toast.success(
          subForm.barcode?.trim()
            ? "Barcode registered successfully."
            : "Backend auto-generated GS1 barcode registered successfully."
        );
      } else if (subModal.type === "price") {
        await addPriceMutation.mutateAsync({
          variant_id: Number(subForm.variant_id || variants[0]?.id),
          price_type: subForm.price_type || "RETAIL",
          mrp: subForm.mrp ? Number(subForm.mrp) : undefined,
          selling_price: subForm.selling_price ? Number(subForm.selling_price) : undefined,
          cost_price: subForm.cost_price ? Number(subForm.cost_price) : undefined,
          purchase_price: subForm.purchase_price ? Number(subForm.purchase_price) : undefined,
          currency_code: "INR",
          is_active: true,
        });
        toast.success("Price tier saved successfully.");
      } else if (subModal.type === "tax") {
        await addTaxMutation.mutateAsync({
          variant_id: subForm.variant_id ? Number(subForm.variant_id) : undefined,
          tax_id: Number(subForm.tax_id),
          is_primary: Boolean(subForm.is_primary ?? true),
          is_active: true,
        });
        toast.success("Tax slab linked successfully.");
      } else if (subModal.type === "image") {
        await addImageMutation.mutateAsync({
          variant_id: subForm.variant_id ? Number(subForm.variant_id) : undefined,
          image_url: subForm.image_url?.trim(),
          alt_text: subForm.alt_text?.trim() || undefined,
          is_primary: Boolean(subForm.is_primary),
          is_active: true,
        });
        toast.success("Product image uploaded successfully.");
      }
      setSubModal({ open: false, type: null });
      setSubForm({});
      refetch();
    } catch (err) {
      toast.error(err?.response?.data?.message || `Failed to add ${subModal.type}.`);
    } finally {
      setIsSubmittingSub(false);
    }
  };

  return (
    <div className="space-y-6 pb-16 animate-in fade-in-50 duration-200">
      {/* Top Breadcrumb & Back */}
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={() => navigate("/products")}
          className="inline-flex items-center gap-1.5 text-xs font-bold text-base-content/60 hover:text-primary transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Products</span>
        </button>

        <div className="text-xs text-base-content/40 font-mono">
          Product ID: #{product.id}
        </div>
      </div>

      {/* Hero Header Card */}
      <div className="bg-base-100 rounded-3xl border border-base-300 p-6 shadow-2xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-start sm:items-center gap-4">
            <ProductThumb
              url={product.default_image}
              name={name}
              size="xl"
              onImageClick={setImageViewer}
              className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl shadow-md ring-2 ring-primary/20 shrink-0"
            />
            <div className="space-y-1.5 min-w-0">
              <div className="flex items-center gap-2.5 flex-wrap">
                <h1 className="text-xl sm:text-2xl font-black text-base-content tracking-tight">
                  {name}
                </h1>
                <span
                  className={`px-3 py-0.5 rounded-full text-xs font-bold border ${
                    isActive
                      ? "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800/40"
                      : "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800/40"
                  }`}
                >
                  {isActive ? "Catalog Active" : "Catalog Inactive"}
                </span>
              </div>

              <div className="flex items-center gap-2 text-xs text-base-content/60 flex-wrap">
                <span className="font-mono font-bold text-primary bg-primary/10 px-2 py-0.5 rounded border border-primary/20">
                  {code || `PRD-${product.id}`}
                </span>
                {code && (
                  <button
                    type="button"
                    onClick={() => handleCopyCode(code, "hero-code")}
                    className="text-base-content/40 hover:text-primary transition-colors cursor-pointer"
                    title="Copy code"
                  >
                    {copiedKey === "hero-code" ? (
                      <Check className="w-3.5 h-3.5 text-emerald-500" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                  </button>
                )}
                {companyName && (
                  <span className="inline-flex items-center gap-1 font-medium text-base-content/75">
                    <Building className="w-3.5 h-3.5 text-base-content/40" />
                    <span>{companyName}</span>
                  </span>
                )}
                <span>• {categoryName} {subcategoryName ? `/ ${subcategoryName}` : ""}</span>
              </div>
            </div>
          </div>

          {/* Action Toolbar */}
          <div className="flex items-center gap-2.5 self-start md:self-center flex-wrap">
            <Button
              variant="outline"
              size="sm"
              icon={Edit2}
              onClick={() => navigate(`/products/edit/${product.id}`)}
            >
              Edit Product
            </Button>

            <Button
              variant="clip-four"
              size="sm"
              icon={Trash2}
              onClick={() => setIsDeleteModalOpen(true)}
            >
              Delete
            </Button>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="flex items-center mt-6 pt-4 border-t border-base-200 overflow-x-auto scrollbar-none">
          <SlidingTabs
            tabs={[
              { id: "overview", label: "Overview & Specs", icon: Package },
              { id: "variants", label: `Variants (${variants.length})`, icon: Layers },
              { id: "barcodes", label: `Barcodes (${barcodes.length})`, icon: ScanBarcode },
              { id: "pricing", label: `Pricing Tiers (${prices.length})`, icon: DollarSign },
              { id: "taxes", label: `Tax Slabs (${taxes.length})`, icon: Receipt },
              { id: "images", label: `Gallery (${images.length})`, icon: ImageIcon },
            ]}
            activeTab={activeTab}
            onChange={setActiveTab}
            variant="segmented"
            size="sm"
          />
        </div>
      </div>

      {/* Main Tab Content */}
      <div className="bg-base-100 rounded-3xl border border-base-300 p-6 shadow-2xs">
        <AnimatedTabContent activeTab={activeTab}>
        {/* TAB 1: OVERVIEW & SPECS */}
        {activeTab === "overview" && (
          <div className="space-y-6 animate-in fade-in-50 duration-150">
            {/* Quick Metadata Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div className="p-4 rounded-2xl bg-base-200/50 border border-base-300">
                <span className="text-[11px] font-semibold text-base-content/50 uppercase block">Category</span>
                <span className="font-bold text-sm text-base-content mt-1 block">{categoryName}</span>
                {subcategoryName && <span className="text-xs text-base-content/60">{subcategoryName}</span>}
              </div>
              <div className="p-4 rounded-2xl bg-base-200/50 border border-base-300">
                <span className="text-[11px] font-semibold text-base-content/50 uppercase block">Brand</span>
                <span className="font-bold text-sm text-base-content mt-1 block">{brandName}</span>
              </div>
              <div className="p-4 rounded-2xl bg-base-200/50 border border-base-300">
                <span className="text-[11px] font-semibold text-base-content/50 uppercase block">Product Type</span>
                <span className="font-bold text-sm text-base-content mt-1 block">{typeName}</span>
              </div>
              <div className="p-4 rounded-2xl bg-base-200/50 border border-base-300">
                <span className="text-[11px] font-semibold text-base-content/50 uppercase block">Default Unit</span>
                <span className="font-bold text-sm text-base-content mt-1 block">
                  {product.default_unit?.name || "Pieces"} ({unitSymbol})
                </span>
              </div>
            </div>

            {/* Inventory Policies */}
            <div className="p-5 rounded-2xl bg-base-200/30 border border-base-300 space-y-3">
              <h3 className="text-xs font-bold text-base-content uppercase tracking-wider">
                Inventory & Stock Management Settings
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                <div className="flex items-center gap-2">
                  {product.is_variant_product ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  ) : (
                    <XCircle className="w-4 h-4 text-base-content/40" />
                  )}
                  <span className="font-medium text-base-content">
                    Variant Matrix Product ({variants.length} SKUs)
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  {product.track_stock ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  ) : (
                    <XCircle className="w-4 h-4 text-base-content/40" />
                  )}
                  <span className="font-medium text-base-content">
                    Inventory Stock Tracking Enabled
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  {product.allow_negative_stock ? (
                    <CheckCircle2 className="w-4 h-4 text-amber-600" />
                  ) : (
                    <XCircle className="w-4 h-4 text-base-content/40" />
                  )}
                  <span className="font-medium text-base-content">
                    Negative Stock Allowed (Overselling)
                  </span>
                </div>
              </div>
            </div>

            {/* Manufacturer & Descriptions */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-5 rounded-2xl bg-base-200/30 border border-base-300 space-y-2">
                <h4 className="text-xs font-bold text-base-content uppercase tracking-wider">
                  Manufacturer Specifications
                </h4>
                <div className="space-y-1.5 text-xs">
                  <div className="flex justify-between py-1 border-b border-base-200">
                    <span className="text-base-content/50">Mill / Manufacturer</span>
                    <span className="font-semibold text-base-content">{product.manufacturer_name || "—"}</span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-base-200">
                    <span className="text-base-content/50">Manufacturer Part #</span>
                    <span className="font-mono font-semibold text-base-content">{product.manufacturer_part_no || "—"}</span>
                  </div>
                  <div className="flex justify-between py-1">
                    <span className="text-base-content/50">Created On</span>
                    <span className="font-semibold text-base-content">
                      {product.created_at ? new Date(product.created_at).toLocaleDateString() : "—"}
                    </span>
                  </div>
                </div>
              </div>

              <div className="p-5 rounded-2xl bg-base-200/30 border border-base-300 space-y-2">
                <h4 className="text-xs font-bold text-base-content uppercase tracking-wider">
                  Catalog Description
                </h4>
                {product.short_description && (
                  <p className="text-xs font-semibold text-primary">
                    {product.short_description}
                  </p>
                )}
                <p className="text-xs text-base-content/70 leading-relaxed whitespace-pre-line">
                  {product.description || "No full description provided for this catalog item."}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: VARIANTS */}
        {activeTab === "variants" && (
          <div className="space-y-4 animate-in fade-in-50 duration-150">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-base-content">Product Variants & SKUs</h3>
                <p className="text-xs text-base-content/60">
                  Each variant maintains individual barcode, size, color, stock balance, and pricing.
                </p>
              </div>
              <Button
                variant="primary"
                size="sm"
                icon={Plus}
                onClick={() => {
                  setSubForm({ track_stock: true });
                  setSubModal({ open: true, type: "variant" });
                }}
              >
                Add Variant SKU
              </Button>
            </div>

            {variants.length === 0 ? (
              <div className="p-12 text-center bg-base-200/30 rounded-2xl border border-base-300">
                <Layers className="w-8 h-8 text-base-content/30 mx-auto mb-2" />
                <h4 className="text-sm font-bold text-base-content">No variants created yet</h4>
                <p className="text-xs text-base-content/60 mt-1 max-w-sm mx-auto">
                  Click "Add Variant SKU" above to add sizes, colors, and SKUs to this product.
                </p>
              </div>
            ) : (
              <div className="rounded-2xl border border-base-300 overflow-hidden">
                <table className="w-full text-left text-xs">
                  <thead className="bg-base-200/60 font-semibold text-base-content/70 border-b border-base-300">
                    <tr>
                      <th className="py-3 px-4">Variant SKU</th>
                      <th className="py-3 px-4">Size</th>
                      <th className="py-3 px-4">Color</th>
                      <th className="py-3 px-4">Unit</th>
                      <th className="py-3 px-4">Stock Policy</th>
                      <th className="py-3 px-4 text-right">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-base-200">
                    {variants.map((v) => (
                      <tr
                        key={v.id}
                        onClick={() => navigate(`/products/variants/${v.id}`)}
                        className="hover:bg-primary/5 transition-colors cursor-pointer group"
                      >
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-1.5">
                            <span className="font-mono font-bold text-primary group-hover:underline">
                              {v.sku || v.variant_code || `VAR-${v.id}`}
                            </span>
                            <ExternalLink className="w-3 h-3 text-base-content/30 group-hover:text-primary transition-colors" />
                          </div>
                          {v.variant_name && (
                            <span className="block text-[11px] text-base-content/60 font-medium">
                              {v.variant_name}
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-4 font-semibold">{v.size_name || "—"}</td>
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-1.5">
                            {v.hex_code && (
                              <span
                                className="w-3.5 h-3.5 rounded-full border border-base-300"
                                style={{ backgroundColor: v.hex_code }}
                              />
                            )}
                            <span className="font-semibold">{v.color_name || "—"}</span>
                          </div>
                        </td>
                        <td className="py-3 px-4 text-base-content/70">{v.unit_name || unitSymbol}</td>
                        <td className="py-3 px-4">
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${v.track_stock ? "bg-emerald-100 text-emerald-700" : "bg-base-200 text-base-content/60"}`}>
                            {v.track_stock ? "Tracked" : "Non-tracked"}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right">
                          <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${v.is_active ? "bg-emerald-50 text-emerald-700 border-emerald-200" : "bg-rose-50 text-rose-700 border-rose-200"}`}>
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

        {/* TAB 3: BARCODES */}
        {activeTab === "barcodes" && (
          <div className="space-y-4 animate-in fade-in-50 duration-150">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-base-content">Registered Product Barcodes</h3>
                <p className="text-xs text-base-content/60">
                  Manage EAN-13, UPC, Code 128, and internal scanner labels for POS checkout.
                </p>
              </div>
              <Button
                variant="primary"
                size="sm"
                icon={Plus}
                onClick={() => {
                  setSubForm({ barcode_type: "INTERNAL", is_primary: true });
                  setSubModal({ open: true, type: "barcode" });
                }}
              >
                Register Barcode
              </Button>
            </div>

            {barcodes.length === 0 ? (
              <div className="p-12 text-center bg-base-200/30 rounded-2xl border border-base-300">
                <ScanBarcode className="w-8 h-8 text-base-content/30 mx-auto mb-2" />
                <h4 className="text-sm font-bold text-base-content">No barcodes registered</h4>
                <p className="text-xs text-base-content/60 mt-1 max-w-sm mx-auto">
                  Click "Register Barcode" to add scannable labels for this product.
                </p>
              </div>
            ) : (
              <div className="rounded-2xl border border-base-300 overflow-hidden">
                <table className="w-full text-left text-xs">
                  <thead className="bg-base-200/60 font-semibold text-base-content/70 border-b border-base-300">
                    <tr>
                      <th className="py-3 px-4">Barcode Label</th>
                      <th className="py-3 px-4">Type</th>
                      <th className="py-3 px-4">Assigned Variant SKU</th>
                      <th className="py-3 px-4">Primary</th>
                      <th className="py-3 px-4 text-right">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-base-200">
                    {barcodes.map((b) => (
                      <tr key={b.id} className="hover:bg-base-200/40">
                        <td className="py-3 px-4">
                          <span className="font-mono font-bold text-sm text-primary tracking-wider">
                            {b.barcode}
                          </span>
                        </td>
                        <td className="py-3 px-4">
                          <span className="px-2 py-0.5 rounded-md text-[11px] font-mono font-bold bg-base-200 border border-base-300">
                            {b.barcode_type}
                          </span>
                        </td>
                        <td className="py-3 px-4 font-mono text-base-content/80">
                          {b.variant_sku || "Main Product"}
                        </td>
                        <td className="py-3 px-4">
                          {b.is_primary ? (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-primary/10 text-primary border border-primary/20">
                              Primary Label
                            </span>
                          ) : (
                            <span className="text-base-content/40 text-[11px]">Secondary</span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-right">
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${b.is_active ? "bg-emerald-100 text-emerald-700" : "bg-rose-100 text-rose-700"}`}>
                            {b.is_active ? "Active" : "Inactive"}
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

        {/* TAB 4: PRICING */}
        {activeTab === "pricing" && (
          <div className="space-y-4 animate-in fade-in-50 duration-150">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-base-content">Price Tiers & Rates</h3>
                <p className="text-xs text-base-content/60">
                  Configured rates for Retail POS, Wholesale, and Maximum Retail Price (MRP).
                </p>
              </div>
              <Button
                variant="primary"
                size="sm"
                icon={Plus}
                onClick={() => {
                  setSubForm({ price_type: "RETAIL" });
                  setSubModal({ open: true, type: "price" });
                }}
              >
                Add Price Tier
              </Button>
            </div>

            {prices.length === 0 ? (
              <div className="p-12 text-center bg-base-200/30 rounded-2xl border border-base-300">
                <DollarSign className="w-8 h-8 text-base-content/30 mx-auto mb-2" />
                <h4 className="text-sm font-bold text-base-content">No specific price tiers configured</h4>
                <p className="text-xs text-base-content/60 mt-1 max-w-sm mx-auto">
                  Click "Add Price Tier" to configure Retail, Wholesale, or MRP rate slabs.
                </p>
              </div>
            ) : (
              <div className="rounded-2xl border border-base-300 overflow-hidden">
                <table className="w-full text-left text-xs">
                  <thead className="bg-base-200/60 font-semibold text-base-content/70 border-b border-base-300">
                    <tr>
                      <th className="py-3 px-4">Price Tier</th>
                      <th className="py-3 px-4">Selling Price</th>
                      <th className="py-3 px-4">MRP</th>
                      <th className="py-3 px-4">Cost Price</th>
                      <th className="py-3 px-4">Purchase Price</th>
                      <th className="py-3 px-4">Variant</th>
                      <th className="py-3 px-4 text-right">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-base-200">
                    {prices.map((p) => (
                      <tr key={p.id} className="hover:bg-base-200/40">
                        <td className="py-3 px-4 font-bold text-primary">{p.price_type}</td>
                        <td className="py-3 px-4 font-bold text-sm text-base-content">
                          {formatCurrency(p.selling_price)}
                        </td>
                        <td className="py-3 px-4 font-semibold text-base-content/70">{formatCurrency(p.mrp)}</td>
                        <td className="py-3 px-4 text-base-content/60">{formatCurrency(p.cost_price)}</td>
                        <td className="py-3 px-4 text-base-content/60">{formatCurrency(p.purchase_price)}</td>
                        <td className="py-3 px-4 font-mono text-base-content/60">{p.variant_sku || "All Variants"}</td>
                        <td className="py-3 px-4 text-right">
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

        {/* TAB 5: TAXES */}
        {activeTab === "taxes" && (
          <div className="space-y-4 animate-in fade-in-50 duration-150">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-base-content">Tax Slabs & GST Breakup</h3>
                <p className="text-xs text-base-content/60">
                  GST rate rules applied for intra-state (CGST/SGST) and inter-state (IGST) invoices.
                </p>
              </div>
              <Button
                variant="primary"
                size="sm"
                icon={Plus}
                onClick={() => {
                  setSubForm({ is_primary: true });
                  setSubModal({ open: true, type: "tax" });
                }}
              >
                Link Tax Slab
              </Button>
            </div>

            {taxes.length === 0 ? (
              <div className="p-12 text-center bg-base-200/30 rounded-2xl border border-base-300">
                <Receipt className="w-8 h-8 text-base-content/30 mx-auto mb-2" />
                <h4 className="text-sm font-bold text-base-content">No tax slabs linked</h4>
                <p className="text-xs text-base-content/60 mt-1 max-w-sm mx-auto">
                  Click "Link Tax Slab" to assign GST 5%, 12%, 18%, or luxury cess rules.
                </p>
              </div>
            ) : (
              <div className="rounded-2xl border border-base-300 overflow-hidden">
                <table className="w-full text-left text-xs">
                  <thead className="bg-base-200/60 font-semibold text-base-content/70 border-b border-base-300">
                    <tr>
                      <th className="py-3 px-4">Tax Slab Name</th>
                      <th className="py-3 px-4">Total Rate</th>
                      <th className="py-3 px-4">CGST & SGST Split</th>
                      <th className="py-3 px-4">IGST Rate</th>
                      <th className="py-3 px-4 text-right">Primary</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-base-200">
                    {taxes.map((t) => (
                      <tr key={t.id} className="hover:bg-base-200/40">
                        <td className="py-3 px-4">
                          <span className="font-bold text-base-content">{t.tax_name || `Tax #${t.tax_id}`}</span>
                          {t.tax_code && <span className="block font-mono text-[11px] text-base-content/50">{t.tax_code}</span>}
                        </td>
                        <td className="py-3 px-4 font-bold text-primary text-sm">
                          {t.rate !== null ? `${t.rate}%` : "—"}
                        </td>
                        <td className="py-3 px-4 text-base-content/80">
                          {t.cgst_rate !== null ? `${t.cgst_rate}% CGST + ${t.sgst_rate}% SGST` : "—"}
                        </td>
                        <td className="py-3 px-4 text-base-content/80">
                          {t.igst_rate !== null ? `${t.igst_rate}%` : "—"}
                        </td>
                        <td className="py-3 px-4 text-right">
                          {t.is_primary ? (
                            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-primary/10 text-primary border border-primary/20">
                              Primary GST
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

        {/* TAB 6: IMAGES & GALLERY */}
        {activeTab === "images" && (
          <div className="space-y-4 animate-in fade-in-50 duration-150">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-base-content">Product Photo Gallery</h3>
                <p className="text-xs text-base-content/60">
                  Visual previews shown on POS billing screen, lookbooks, and online storefronts.
                </p>
              </div>
              <Button
                variant="primary"
                size="sm"
                icon={Plus}
                onClick={() => {
                  setSubForm({ is_primary: false });
                  setSubModal({ open: true, type: "image" });
                }}
              >
                Add Image URL
              </Button>
            </div>

            {images.length === 0 ? (
              <div className="p-12 text-center bg-base-200/30 rounded-2xl border border-base-300">
                <ImageIcon className="w-8 h-8 text-base-content/30 mx-auto mb-2" />
                <h4 className="text-sm font-bold text-base-content">No gallery photos added</h4>
                <p className="text-xs text-base-content/60 mt-1 max-w-sm mx-auto">
                  Click "Add Image URL" above to attach fabric swatch or apparel photos.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                {images.map((img) => (
                  <div
                    key={img.id}
                    className="relative group rounded-2xl overflow-hidden border border-base-300 bg-base-200/50 aspect-square shadow-2xs cursor-pointer"
                    onClick={() => setImageViewer({ isOpen: true, src: img.image_url, title: img.alt_text || name })}
                  >
                    <img
                      src={img.image_url}
                      alt={img.alt_text || name}
                      className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                      loading="lazy"
                    />
                    {img.is_primary && (
                      <span className="absolute top-2 left-2 px-2 py-0.5 rounded-full text-[10px] font-bold bg-primary text-white shadow-xs">
                        Primary Photo
                      </span>
                    )}
                    {img.alt_text && (
                      <div className="absolute inset-x-0 bottom-0 p-2 bg-gradient-to-t from-black/80 to-transparent text-[10px] text-white truncate">
                        {img.alt_text}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
        </AnimatedTabContent>
      </div>

      {/* SUB-RESOURCE ADD MODAL */}
      {subModalAnim.isRendered && (
        <div
          className={subModalAnim.backdropClasses}
          onClick={subModalAnim.handleClose}
          role="dialog"
          aria-modal="true"
        >
          <div
            className={`w-full max-w-md rounded-3xl bg-base-100 border border-base-300 shadow-2xl p-6 space-y-4 ${subModalAnim.cardClasses}`}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-base-200 pb-3">
              <h3 className="text-sm font-bold text-base-content capitalize">
                Add {subModal.type}
              </h3>
              <button
                type="button"
                onClick={subModalAnim.handleClose}
                className="text-base-content/40 hover:text-base-content cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubSubmit} className="space-y-3 text-xs">
              {/* VARIANT FORM */}
              {subModal.type === "variant" && (
                <>
                  <div className="space-y-1">
                    <label className="font-semibold text-base-content">SKU Code</label>
                    <input
                      type="text"
                      value={subForm.sku || ""}
                      onChange={(e) => setSubForm((p) => ({ ...p, sku: e.target.value.toUpperCase() }))}
                      placeholder="e.g. SILK-RED-XL"
                      className="input input-sm input-bordered w-full rounded-xl font-mono text-xs"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="font-semibold text-base-content">Variant Name</label>
                    <input
                      type="text"
                      value={subForm.variant_name || ""}
                      onChange={(e) => setSubForm((p) => ({ ...p, variant_name: e.target.value }))}
                      placeholder="e.g. Crimson Red / Extra Large"
                      className="input input-sm input-bordered w-full rounded-xl text-xs"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div className="space-y-1">
                      <label className="font-semibold text-base-content">Size</label>
                      <select
                        value={subForm.size_id || ""}
                        onChange={(e) => setSubForm((p) => ({ ...p, size_id: e.target.value }))}
                        className="select select-sm select-bordered w-full rounded-xl text-xs"
                      >
                        <option value="">Select Size</option>
                        {sizesList.map((s) => (
                          <option key={s.id} value={s.id}>{s.size_name || s.name}</option>
                        ))}
                      </select>
                    </div>
                    <div className="space-y-1">
                      <label className="font-semibold text-base-content">Color</label>
                      <select
                        value={subForm.color_id || ""}
                        onChange={(e) => setSubForm((p) => ({ ...p, color_id: e.target.value }))}
                        className="select select-sm select-bordered w-full rounded-xl text-xs"
                      >
                        <option value="">Select Color</option>
                        {colorsList.map((c) => (
                          <option key={c.id} value={c.id}>{c.color_name || c.name}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                </>
              )}

              {/* BARCODE FORM */}
              {subModal.type === "barcode" && (
                <>
                  <div className="space-y-1">
                    <div className="flex items-center justify-between">
                      <label className="font-semibold text-base-content">Barcode Number</label>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-700 dark:text-emerald-300">
                        Optional — Auto-generated if empty
                      </span>
                    </div>
                    <input
                      type="text"
                      value={subForm.barcode || ""}
                      onChange={(e) => setSubForm((p) => ({ ...p, barcode: e.target.value }))}
                      placeholder="Leave blank to let backend auto-generate GS1 EAN-13"
                      className="input input-sm input-bordered w-full rounded-xl font-mono text-xs"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="font-semibold text-base-content">Barcode Type</label>
                    <select
                      value={subForm.barcode_type || "INTERNAL"}
                      onChange={(e) => setSubForm((p) => ({ ...p, barcode_type: e.target.value }))}
                      className="select select-sm select-bordered w-full rounded-xl text-xs"
                    >
                      <option value="INTERNAL">INTERNAL (GS1 Auto)</option>
                      <option value="EAN">EAN</option>
                      <option value="EAN13">EAN13</option>
                      <option value="UPC">UPC</option>
                      <option value="CODE128">CODE128</option>
                    </select>
                  </div>
                  {variants.length > 0 && (
                    <div className="space-y-1">
                      <label className="font-semibold text-base-content">Assign to Variant SKU</label>
                      <select
                        value={subForm.variant_id || ""}
                        onChange={(e) => setSubForm((p) => ({ ...p, variant_id: e.target.value }))}
                        className="select select-sm select-bordered w-full rounded-xl text-xs"
                      >
                        {variants.map((v) => (
                          <option key={v.id} value={v.id}>{v.sku || v.variant_code || `Variant #${v.id}`}</option>
                        ))}
                      </select>
                    </div>
                  )}
                </>
              )}

              {/* PRICE FORM */}
              {subModal.type === "price" && (
                <>
                  <div className="space-y-1">
                    <label className="font-semibold text-base-content">Price Type</label>
                    <select
                      value={subForm.price_type || "RETAIL"}
                      onChange={(e) => setSubForm((p) => ({ ...p, price_type: e.target.value }))}
                      className="select select-sm select-bordered w-full rounded-xl text-xs"
                    >
                      <option value="RETAIL">RETAIL</option>
                      <option value="WHOLESALE">WHOLESALE</option>
                      <option value="SPECIAL">SPECIAL</option>
                      <option value="ONLINE">ONLINE</option>
                    </select>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div className="space-y-1">
                      <label className="font-semibold text-base-content">Selling Price (₹)</label>
                      <input
                        type="number"
                        step="0.01"
                        value={subForm.selling_price || ""}
                        onChange={(e) => setSubForm((p) => ({ ...p, selling_price: e.target.value }))}
                        className="input input-sm input-bordered w-full rounded-xl text-xs font-mono"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="font-semibold text-base-content">MRP (₹)</label>
                      <input
                        type="number"
                        step="0.01"
                        value={subForm.mrp || ""}
                        onChange={(e) => setSubForm((p) => ({ ...p, mrp: e.target.value }))}
                        className="input input-sm input-bordered w-full rounded-xl text-xs font-mono"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div className="space-y-1">
                      <label className="font-semibold text-base-content">Cost Price (₹)</label>
                      <input
                        type="number"
                        step="0.01"
                        value={subForm.cost_price || ""}
                        onChange={(e) => setSubForm((p) => ({ ...p, cost_price: e.target.value }))}
                        className="input input-sm input-bordered w-full rounded-xl text-xs font-mono"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="font-semibold text-base-content">Purchase Price (₹)</label>
                      <input
                        type="number"
                        step="0.01"
                        value={subForm.purchase_price || ""}
                        onChange={(e) => setSubForm((p) => ({ ...p, purchase_price: e.target.value }))}
                        className="input input-sm input-bordered w-full rounded-xl text-xs font-mono"
                      />
                    </div>
                  </div>
                </>
              )}

              {/* TAX FORM */}
              {subModal.type === "tax" && (
                <div className="space-y-1">
                  <label className="font-semibold text-base-content">Select Tax Slab *</label>
                  <select
                    required
                    value={subForm.tax_id || ""}
                    onChange={(e) => setSubForm((p) => ({ ...p, tax_id: e.target.value }))}
                    className="select select-sm select-bordered w-full rounded-xl text-xs"
                  >
                    <option value="">Choose Tax Slab</option>
                    {taxesList.map((t) => (
                      <option key={t.id} value={t.id}>{t.tax_name || t.name} ({t.rate}% GST)</option>
                    ))}
                  </select>
                </div>
              )}

              {/* IMAGE FORM */}
              {subModal.type === "image" && (
                <>
                  <div className="space-y-1">
                    <label className="font-semibold text-base-content">Image Web URL *</label>
                    <input
                      type="url"
                      required
                      value={subForm.image_url || ""}
                      onChange={(e) => setSubForm((p) => ({ ...p, image_url: e.target.value }))}
                      placeholder="https://images.unsplash.com/..."
                      className="input input-sm input-bordered w-full rounded-xl text-xs"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="font-semibold text-base-content">Alt Text Description</label>
                    <input
                      type="text"
                      value={subForm.alt_text || ""}
                      onChange={(e) => setSubForm((p) => ({ ...p, alt_text: e.target.value }))}
                      placeholder="e.g. Front pallu view in bright sunlight"
                      className="input input-sm input-bordered w-full rounded-xl text-xs"
                    />
                  </div>
                </>
              )}

              {/* Submit Buttons */}
              <div className="flex items-center justify-end gap-2 pt-3 border-t border-base-200">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={subModalAnim.handleClose}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="clip-six"
                  size="sm"
                  icon={Plus}
                  loading={isSubmittingSub}
                >
                  Confirm & Add
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Modal */}
      <ProductFormModal
        isOpen={isEditModalOpen}
        mode="edit"
        initialData={product}
        initialCompanyId={product.company_id}
        onClose={() => setIsEditModalOpen(false)}
        onSubmit={async (payload) => {
          try {
            await updateStatusMutation.mutateAsync({ id: product.id, isActive: payload.is_active });
            refetch();
            setIsEditModalOpen(false);
          } catch (err) {
            toast.error("Failed to update product.");
          }
        }}
      />

      {/* Delete Confirmation Modal (with variant="clip-four") */}
      <ProductDeleteModal
        isOpen={isDeleteModalOpen}
        product={product}
        isDeleting={isDeleting}
        onClose={() => setIsDeleteModalOpen(false)}
        onConfirm={handleDeleteConfirm}
      />

      {/* High-Resolution Image Viewer */}
      <ImageViewerModal
        isOpen={imageViewer.isOpen}
        src={imageViewer.src}
        title={imageViewer.title}
        onClose={() => setImageViewer({ isOpen: false, src: "", title: "" })}
      />
    </div>
  );
}

