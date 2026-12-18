import { useState, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  Package,
  Layers,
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
  X,
  ExternalLink,
  AlertTriangle,
  ZoomIn,
  ArrowDownRight,
  ChevronRight,
  Lock,
  RefreshCw,
  Sparkles,
} from "lucide-react";
import { Button } from "../../../../common/components/ui/buttons/index.js";
import { useModalAnimation } from "../../../../common/hooks/useModalAnimation.js";
import { toast } from "../../../../common/components/toast/index.js";
import ImageViewerModal from "../../../../common/components/ui/ImageViewerModal.jsx";
import { SlidingTabs, AnimatedTabContent } from "../../../../common/components/tabs/index.js";
import { queryKeys } from "../../../../query/queryKeys.js";
import barcodeService from "../../product-barcodes/services/barcodeService.js";
import productPriceService from "../../product-prices/services/productPriceService.js";
import {
  PRICE_TYPE_OPTIONS,
  PRICE_TYPE_STYLES,
  calculateMarginPercentage,
  calculateDiscountPercentage,
} from "../../product-prices/utils/priceHelper.js";
import ProductThumb from "../components/ProductThumb.jsx";
import ProductDeleteModal from "../components/ProductDeleteModal.jsx";
import ProductFormModal from "../components/ProductFormModal.jsx";
import StockQtyBadge from "../../product-variants/components/StockQtyBadge.jsx";
import { formatStockQty } from "../../product-variants/utils/variantHelper.js";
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
import {
  formatProductName,
  formatCurrency,
  normalizeProductImageUrl,
} from "../utils/productHelper.js";
import { useSizes } from "../../sizes/hooks/useSizes.js";
import { useColors } from "../../colors/hooks/useColors.js";
import { useTaxes } from "../../taxes/hooks/useTaxes.js";

function normalizeSizeToken(val) {
  return String(val || "FREE")
    .trim()
    .toUpperCase()
    .replace(/^FREE[\s_-]*SIZE$/, "FREE");
}

/**
 * Collapse duplicate SKU items that share the same logical (size, unit) slot on a variant,
 * keeping the canonical active / default / non-suffixed SKU item.
 */
function dedupeVariantItems(items = [], parentVariant = null) {
  if (!Array.isArray(items) || items.length <= 1) return Array.isArray(items) ? items : [];
  const scoreItem = (it) => {
    let score = 0;
    if (it.is_active !== false) score += 100;
    if (it.is_default) score += 20;
    if (it.sku && !/-\d+$/.test(String(it.sku))) score += 10;
    if (it.size_code) score += 2;
    return score;
  };
  const bySlot = new Map();
  for (const it of items) {
    const sizeKey = normalizeSizeToken(
      it.size_code ||
        it.size_name ||
        parentVariant?.size_code ||
        parentVariant?.size_name ||
        "FREE"
    );
    const unitKey = String(
      it.unit_code ||
        it.unit_name ||
        parentVariant?.unit_code ||
        parentVariant?.unit_name ||
        "DEFAULT"
    )
      .trim()
      .toUpperCase();
    const slotKey = `${sizeKey}|${unitKey}`;
    const existing = bySlot.get(slotKey);
    if (!existing) {
      bySlot.set(slotKey, it);
    } else {
      const sNew = scoreItem(it);
      const sOld = scoreItem(existing);
      if (sNew > sOld || (sNew === sOld && Number(it.id || 0) < Number(existing.id || 0))) {
        bySlot.set(slotKey, it);
      }
    }
  }
  return Array.from(bySlot.values());
}

/**
 * Group and deduplicate price rows across multi-SKU items and resolve variant sub-resources.
 */
function groupPriceRows(rows = []) {
  const grouped = [];
  const sigMap = new Map();
  for (const pr of rows) {
    const sig = [
      pr.price_type || "RETAIL",
      pr.selling_price ?? "",
      pr.mrp ?? "",
      pr.min_selling_price ?? "",
      pr.cost_price ?? "",
      pr.purchase_price ?? "",
      pr.currency_code || "INR",
      pr.is_active !== false ? "1" : "0",
    ].join("|");
    if (sigMap.has(sig)) {
      sigMap.get(sig).matchedIds.push(pr.id);
    } else {
      const entry = { ...pr, matchedIds: [pr.id] };
      sigMap.set(sig, entry);
      grouped.push(entry);
    }
  }
  return grouped;
}

function resolveVariantBundle(v, { barcodes = [], prices = [], images = [], taxes = [] } = {}) {
  if (!v) {
    return {
      variantBarcodes: [],
      variantBarcode: null,
      variantPrices: [],
      groupedPrices: [],
      variantImages: [],
      primaryThumb: null,
      variantTaxes: [],
      variantItems: [],
    };
  }
  const variantBarcodes =
    Array.isArray(v.barcodes) && v.barcodes.length > 0
      ? v.barcodes
      : barcodes.filter((b) => Number(b.variant_id) === Number(v.id));
  const variantPrices =
    Array.isArray(v.prices) && v.prices.length > 0
      ? v.prices
      : prices.filter((p) => Number(p.variant_id) === Number(v.id));
  const variantImages =
    Array.isArray(v.images) && v.images.length > 0
      ? v.images
      : images.filter((img) => Number(img.variant_id) === Number(v.id));
  const variantTaxes =
    Array.isArray(v.taxes) && v.taxes.length > 0
      ? v.taxes
      : taxes.filter((t) => Number(t.variant_id) === Number(v.id));
  const variantItems = dedupeVariantItems(Array.isArray(v.items) ? v.items : [], v);
  const primaryThumb =
    variantImages.find((img) => img.is_primary)?.image_url ||
    variantImages[0]?.image_url ||
    null;
  const variantBarcode =
    variantBarcodes.find((b) => b.is_primary) || variantBarcodes[0] || null;
  const groupedPrices = groupPriceRows(variantPrices);

  return {
    variantBarcodes,
    variantBarcode,
    variantPrices,
    groupedPrices,
    variantImages,
    primaryThumb,
    variantTaxes,
    variantItems,
  };
}

/**
 * ProductViewPage
 * Full dedicated view page for inspecting and managing a complete composite product.
 */
export default function ProductViewPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [activeTab, setActiveTab] = useState("overview");
  const [copiedKey, setCopiedKey] = useState(null);
  const [selectedVariantId, setSelectedVariantId] = useState(null);
  const [selectedSizeKey, setSelectedSizeKey] = useState(null);
  const [selectedPriceType, setSelectedPriceType] = useState(null);
  const [activePhotoIndex, setActivePhotoIndex] = useState(0);
  const tabSectionRef = useRef(null);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [imageViewer, setImageViewer] = useState({ isOpen: false, src: "", title: "" });

  // Sub-resource Add / Edit Modal state
  const [subModal, setSubModal] = useState({
    open: false,
    type: null, // "variant" | "barcode" | "price" | "tax" | "image"
    mode: "add",
    editIds: [],
  });
  const [subForm, setSubForm] = useState({});
  const [subError, setSubError] = useState("");
  const [isSubmittingSub, setIsSubmittingSub] = useState(false);

  const closeSubModal = () => {
    setSubModal({ open: false, type: null, mode: "add", editIds: [] });
    setSubError("");
  };

  const subModalAnim = useModalAnimation(subModal.open, closeSubModal);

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

  const sharedImages = images.filter(
    (img) => !img.variant_id || !variants.some((v) => Number(v.id) === Number(img.variant_id))
  );
  const sharedBarcodes = barcodes.filter(
    (b) => !b.variant_id || !variants.some((v) => Number(v.id) === Number(b.variant_id))
  );
  const sharedPrices = prices.filter(
    (p) => !p.variant_id || !variants.some((v) => Number(v.id) === Number(p.variant_id))
  );

  // Showcase Derived Selection (Flipkart-style Variant Configurator when variants exist)
  const hasVariants = variants.length > 0;
  const defaultVariant = variants.find((v) => v.is_default) || variants[0] || null;
  const activeVariant =
    variants.find((v) => Number(v.id) === Number(selectedVariantId)) || defaultVariant;
  const activeBundle = resolveVariantBundle(activeVariant, {
    barcodes,
    prices,
    images,
    taxes,
  });

  // Group swatch cards by color (+ material when needed) so multiple sizes of one color stay unified
  const colorSwatchGroups = [];
  const colorGroupMap = new Map();
  variants.forEach((v, idx) => {
    const bundle = resolveVariantBundle(v, { barcodes, prices, images, taxes });
    const colorKey = v.color_id
      ? `color-${v.color_id}${v.material_id ? `-mat-${v.material_id}` : ""}`
      : v.color_name
      ? `colorname-${v.color_name.trim().toLowerCase()}${v.material_name ? `-${v.material_name.trim().toLowerCase()}` : ""}`
      : `var-${v.id}`;
    if (colorGroupMap.has(colorKey)) {
      colorGroupMap.get(colorKey).variants.push({ v, idx, bundle });
    } else {
      const group = {
        key: colorKey,
        primaryVariant: v,
        primaryBundle: bundle,
        label: v.color_name || v.variant_name || v.sku || `Variant #${idx + 1}`,
        subLabel: v.material_name || "",
        hex: v.hex_code || null,
        thumb: bundle.primaryThumb || sharedImages[0]?.image_url || product.default_image || null,
        variants: [{ v, idx, bundle }],
      };
      colorGroupMap.set(colorKey, group);
      colorSwatchGroups.push(group);
    }
  });

  const activeColorGroup =
    colorSwatchGroups.find((g) =>
      g.variants.some((entry) => Number(entry.v.id) === Number(activeVariant?.id))
    ) || colorSwatchGroups[0] || null;

  // Build clickable size options across the active color group (deduplicated per logical size+unit)
  const rawSizeMap = new Map();
  const pickBetterOption = (prev, candidate) => {
    if (!prev) return candidate;
    const prevScore =
      (prev.isDefault ? 20 : 0) + (prev.sku && !/-\d+$/.test(String(prev.sku)) ? 10 : 0);
    const nextScore =
      (candidate.isDefault ? 20 : 0) +
      (candidate.sku && !/-\d+$/.test(String(candidate.sku)) ? 10 : 0);
    return nextScore > prevScore ? candidate : prev;
  };
  if (activeColorGroup) {
    for (const { v: grpVar, bundle: grpBundle } of activeColorGroup.variants) {
      if (grpBundle.variantItems.length > 0) {
        for (const it of grpBundle.variantItems) {
          const label =
            it.size_code || it.size_name || grpVar.size_code || grpVar.size_name || "Free Size";
          const subLabel = it.unit_code || grpVar.unit_code || unitSymbol || "";
          const slotKey = `${normalizeSizeToken(label)}|${String(subLabel).trim().toUpperCase()}`;
          const candidate = {
            key: `item-${grpVar.id}-${it.id}`,
            variant: grpVar,
            item: it,
            label,
            subLabel,
            sku: it.sku || grpVar.sku,
            isDefault: Boolean(it.is_default),
          };
          rawSizeMap.set(slotKey, pickBetterOption(rawSizeMap.get(slotKey), candidate));
        }
      } else {
        const label = grpVar.size_code || grpVar.size_name || "Standard";
        const subLabel = grpVar.unit_code || unitSymbol || "";
        const slotKey = `${normalizeSizeToken(label)}|${String(subLabel).trim().toUpperCase()}`;
        const candidate = {
          key: `var-${grpVar.id}`,
          variant: grpVar,
          item: null,
          label,
          subLabel,
          sku: grpVar.sku || grpVar.variant_code || `VAR-${grpVar.id}`,
          isDefault: Boolean(grpVar.is_default),
        };
        rawSizeMap.set(slotKey, pickBetterOption(rawSizeMap.get(slotKey), candidate));
      }
    }
  }
  const rawSizeOptions = Array.from(rawSizeMap.values());

  const labelCounts = rawSizeOptions.reduce((acc, opt) => {
    acc[opt.label] = (acc[opt.label] || 0) + 1;
    return acc;
  }, {});
  const sizeOptions = rawSizeOptions.map((opt) => ({
    ...opt,
    displayLabel:
      labelCounts[opt.label] > 1 && opt.subLabel
        ? `${opt.label} (${opt.subLabel})`
        : opt.label,
  }));

  const defaultSizeOption =
    sizeOptions.find(
      (opt) =>
        Number(opt.variant.id) === Number(activeVariant?.id) && opt.isDefault
    ) ||
    sizeOptions.find((opt) => Number(opt.variant.id) === Number(activeVariant?.id)) ||
    sizeOptions[0] ||
    null;

  const activeSizeOption =
    sizeOptions.find(
      (opt) =>
        opt.key === selectedSizeKey &&
        Number(opt.variant.id) === Number(activeVariant?.id)
    ) ||
    sizeOptions.find((opt) => opt.key === selectedSizeKey) ||
    defaultSizeOption;

  // Resolve SKU-specific price tiers if per-item pricing exists, else variant grouped tiers
  const activeItemSpecificPrices = activeSizeOption?.item
    ? activeBundle.variantPrices.filter(
        (pr) => Number(pr.variant_item_id) === Number(activeSizeOption.item.id)
      )
    : [];
  const showcaseGroupedPrices =
    activeItemSpecificPrices.length > 0
      ? groupPriceRows(activeItemSpecificPrices)
      : activeBundle.groupedPrices.length > 0
      ? activeBundle.groupedPrices
      : groupPriceRows(sharedPrices);

  const defaultShowcasePrice =
    showcaseGroupedPrices.find((p) => (p.price_type || "").toUpperCase() === "RETAIL" && p.is_active !== false) ||
    showcaseGroupedPrices.find((p) => p.is_active !== false) ||
    showcaseGroupedPrices[0] ||
    null;
  const activeShowcasePrice =
    showcaseGroupedPrices.find(
      (p) => (p.price_type || "").toUpperCase() === String(selectedPriceType || "").toUpperCase()
    ) || defaultShowcasePrice;

  const showcaseGallery =
    activeBundle.variantImages.length > 0
      ? activeBundle.variantImages
      : sharedImages.length > 0
      ? sharedImages
      : product.default_image
      ? [{ id: "default-thumb", image_url: product.default_image, is_primary: true, alt_text: name }]
      : [];

  const safePhotoOffset =
    showcaseGallery.length > 0 ? Math.min(activePhotoIndex, showcaseGallery.length - 1) : 0;
  const primaryPhoto = showcaseGallery[safePhotoOffset] || null;
  const secondaryPhoto =
    showcaseGallery.length > 1
      ? showcaseGallery[(safePhotoOffset + 1) % showcaseGallery.length]
      : null;

  const showcaseActiveTax =
    activeBundle.variantTaxes.find((t) => t.is_primary) ||
    activeBundle.variantTaxes[0] ||
    taxes.find((t) => t.is_primary) ||
    taxes[0] ||
    null;

  const activeDisplaySku =
    activeSizeOption?.sku ||
    activeVariant?.sku ||
    activeVariant?.variant_code ||
    (activeVariant ? `VAR-${activeVariant.id}` : code);

  const openVariantInDetailsTab = (variantId) => {
    setSelectedVariantId(variantId);
    setActiveTab("variants");
    setTimeout(() => {
      tabSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 60);
  };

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

  const invalidateProductGraphs = () => {
    queryClient.invalidateQueries({ queryKey: queryKeys.products.all });
    queryClient.invalidateQueries({ queryKey: queryKeys.productVariants.all });
    queryClient.invalidateQueries({ queryKey: queryKeys.productBarcodes.all });
    queryClient.invalidateQueries({ queryKey: queryKeys.productPrices.all });
    queryClient.invalidateQueries({ queryKey: queryKeys.productImages.all });
  };

  const handleDeletePriceGroup = async (priceRow) => {
    const ids = Array.isArray(priceRow.matchedIds) && priceRow.matchedIds.length > 0
      ? priceRow.matchedIds
      : [priceRow.id];
    try {
      for (const pid of ids) {
        await productPriceService.deletePrice(pid);
      }
      toast.success("Price tier deleted.");
      invalidateProductGraphs();
      refetch();
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to delete price tier.");
    }
  };

  // Sub-resource submit handler
  const handleSubSubmit = async (e) => {
    e.preventDefault();
    setSubError("");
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
        const targetVarId = Number(subForm.variant_id || variants[0]?.id);
        const bcType = (subForm.barcode_type || "INTERNAL").toUpperCase();
        const isInternal = bcType === "INTERNAL";
        const willRegenerate =
          subModal.mode === "edit" &&
          (Boolean(subForm.regenerate_backend) ||
            (isInternal && subForm.orig_barcode_type && subForm.orig_barcode_type !== "INTERNAL"));

        if (subModal.mode === "edit" && subForm.id) {
          if (willRegenerate) {
            const genRes = await barcodeService.autoGenerateBarcode({
              company_id: product?.company_id ? Number(product.company_id) : undefined,
              product_id: Number(product.id),
              variant_id: targetVarId,
              ...(subForm.variant_item_id
                ? { variant_item_id: Number(subForm.variant_item_id) }
                : {}),
              barcode_type: "INTERNAL",
              is_primary: true,
            });
            const created = genRes?.data || genRes;
            if (created?.id && Number(created.id) !== Number(subForm.id)) {
              await barcodeService.deleteBarcode(subForm.id);
            }
            toast.success(`Backend generated new GS1 barcode: ${created?.barcode || ""}`);
          } else if (isInternal) {
            await barcodeService.updateBarcode(subForm.id, {
              barcode: subForm.orig_barcode || subForm.barcode,
              barcode_type: "INTERNAL",
              is_primary: true,
              is_active: subForm.is_active !== false,
            });
            toast.success("Variant barcode updated successfully.");
          } else {
            const cleanCode = subForm.barcode?.trim() || "";
            if (!cleanCode) {
              setSubError("Enter a barcode value for this manufacturer/custom format.");
              setIsSubmittingSub(false);
              return;
            }
            await barcodeService.updateBarcode(subForm.id, {
              barcode: cleanCode,
              barcode_type: bcType,
              is_primary: true,
              is_active: subForm.is_active !== false,
            });
            toast.success("Variant barcode updated successfully.");
          }
        } else {
          const existingForVar = barcodes.find((b) => Number(b.variant_id) === targetVarId);
          if (existingForVar) {
            setSubError(
              `Variant already has barcode "${existingForVar.barcode}". Only one barcode per variant is allowed.`
            );
            setIsSubmittingSub(false);
            return;
          }
          if (isInternal) {
            const createdRes = await addBarcodeMutation.mutateAsync({
              variant_id: targetVarId,
              barcode_type: "INTERNAL",
              is_primary: true,
              is_active: true,
            });
            const created = createdRes?.data || createdRes;
            toast.success(
              `Backend auto-generated GS1 barcode${
                created?.barcode ? `: ${created.barcode}` : ""
              }.`
            );
          } else {
            const cleanCode = subForm.barcode?.trim() || "";
            if (!cleanCode) {
              setSubError("Enter a manufacturer/custom barcode or select INTERNAL (GS1 Auto).");
              setIsSubmittingSub(false);
              return;
            }
            await addBarcodeMutation.mutateAsync({
              variant_id: targetVarId,
              barcode: cleanCode,
              barcode_type: bcType,
              is_primary: true,
              is_active: true,
            });
            toast.success("Barcode registered successfully.");
          }
        }
      } else if (subModal.type === "price") {
        const targetVarId = Number(subForm.variant_id || variants[0]?.id);
        const sellNum = subForm.selling_price !== "" && subForm.selling_price !== undefined ? Number(subForm.selling_price) : null;
        const mrpNum = subForm.mrp !== "" && subForm.mrp !== undefined ? Number(subForm.mrp) : null;
        const minNum = subForm.min_selling_price !== "" && subForm.min_selling_price !== undefined ? Number(subForm.min_selling_price) : null;
        const costNum = subForm.cost_price !== "" && subForm.cost_price !== undefined ? Number(subForm.cost_price) : null;
        const purNum = subForm.purchase_price !== "" && subForm.purchase_price !== undefined ? Number(subForm.purchase_price) : null;

        if (sellNum === null || Number.isNaN(sellNum) || sellNum < 0) {
          setSubError("Enter a valid non-negative Selling Price.");
          setIsSubmittingSub(false);
          return;
        }
        if (mrpNum !== null && (Number.isNaN(mrpNum) || mrpNum < 0)) {
          setSubError("MRP must be non-negative.");
          setIsSubmittingSub(false);
          return;
        }
        if (mrpNum !== null && sellNum > mrpNum) {
          setSubError("Selling price cannot exceed MRP.");
          setIsSubmittingSub(false);
          return;
        }
        if (minNum !== null && (Number.isNaN(minNum) || minNum < 0)) {
          setSubError("Min selling floor must be non-negative.");
          setIsSubmittingSub(false);
          return;
        }
        if (minNum !== null && minNum > sellNum) {
          setSubError("Min selling floor cannot exceed selling price.");
          setIsSubmittingSub(false);
          return;
        }

        const pricePayload = {
          price_type: (subForm.price_type || "RETAIL").toUpperCase(),
          mrp: mrpNum,
          selling_price: sellNum,
          min_selling_price: minNum,
          cost_price: costNum,
          purchase_price: purNum,
          currency_code: "INR",
          is_active: subForm.is_active !== undefined ? Boolean(subForm.is_active) : true,
          ...(subForm.reason?.trim() ? { reason: subForm.reason.trim() } : {}),
        };

        if (subModal.mode === "edit" && Array.isArray(subModal.editIds) && subModal.editIds.length > 0) {
          for (const pid of subModal.editIds) {
            await productPriceService.updatePrice(pid, {
              ...pricePayload,
              reason: pricePayload.reason || "Updated from Product Details",
            });
          }
          toast.success("Price tier updated successfully.");
        } else {
          const pickedVariant = variants.find((vv) => Number(vv.id) === targetVarId);
          const varItems = dedupeVariantItems(
            Array.isArray(pickedVariant?.items) ? pickedVariant.items : [],
            pickedVariant
          );
          if ((!subForm.variant_item_id || subForm.variant_item_id === "ALL") && varItems.length > 1) {
            for (const it of varItems) {
              await productPriceService.createPrice({
                company_id: String(product.company_id),
                product_id: String(product.id),
                variant_id: String(targetVarId),
                variant_item_id: String(it.id),
                ...pricePayload,
                reason: pricePayload.reason || "Added from Product Details",
              });
            }
          } else {
            await addPriceMutation.mutateAsync({
              variant_id: targetVarId,
              ...(subForm.variant_item_id && subForm.variant_item_id !== "ALL"
                ? { variant_item_id: Number(subForm.variant_item_id) }
                : {}),
              ...pricePayload,
            });
          }
          toast.success("Price tier saved successfully.");
        }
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
      closeSubModal();
      setSubForm({});
      invalidateProductGraphs();
      refetch();
    } catch (err) {
      const msg = err?.response?.data?.message || `Failed to save ${subModal.type}.`;
      setSubError(msg);
      toast.error(msg);
    } finally {
      setIsSubmittingSub(false);
    }
  };

  return (
    <div className="space-y-6 pb-16 animate-in fade-in-50 duration-200">
      {/* Top Breadcrumb & Action Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 text-xs text-base-content/55 flex-wrap">
          <button
            type="button"
            onClick={() => navigate("/products")}
            className="inline-flex items-center gap-1.5 font-bold text-base-content/70 hover:text-primary transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Products</span>
          </button>
          {categoryName && categoryName !== "—" && (
            <>
              <ChevronRight className="w-3.5 h-3.5 text-base-content/35 shrink-0" />
              <span className="truncate max-w-[140px]">{categoryName}</span>
            </>
          )}
          {subcategoryName && (
            <>
              <ChevronRight className="w-3.5 h-3.5 text-base-content/35 shrink-0" />
              <span className="truncate max-w-[140px]">{subcategoryName}</span>
            </>
          )}
          {brandName && brandName !== "Unbranded / Generic" && (
            <>
              <ChevronRight className="w-3.5 h-3.5 text-base-content/35 shrink-0" />
              <span className="truncate max-w-[140px]">{brandName}</span>
            </>
          )}
          <ChevronRight className="w-3.5 h-3.5 text-base-content/35 shrink-0" />
          <span className="font-bold text-base-content truncate max-w-[240px]">
            {name}
          </span>
        </div>

        <div className="flex items-center gap-2 flex-wrap self-start sm:self-auto">
          <span className="text-[11px] text-base-content/45 font-mono px-2.5 py-1 rounded-lg bg-base-200/60 border border-base-300">
            ID #{product.id}
          </span>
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

      {/* HERO SHOWCASE: Flipkart-Inspired Variant Visual Configurator when variants are visible */}
      {hasVariants && activeVariant ? (
        <div className="bg-base-100 rounded-3xl border border-base-300 p-5 sm:p-6 shadow-2xs">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
            {/* LEFT GALLERY STAGE (Flipkart-style side-by-side large product frames) */}
            <div className="lg:col-span-7 space-y-3.5">
              {showcaseGallery.length === 0 ? (
                <div className="rounded-3xl border-2 border-dashed border-base-300 bg-base-200/25 aspect-[16/11] flex flex-col items-center justify-center p-8 text-center">
                  <div className="w-16 h-16 rounded-2xl bg-primary/10 text-primary flex items-center justify-center mb-3">
                    <ImageIcon className="w-8 h-8" />
                  </div>
                  <h3 className="text-sm font-bold text-base-content">
                    No photos uploaded for {activeColorGroup?.label || "this variant"}
                  </h3>
                  <p className="text-xs text-base-content/60 mt-1 max-w-xs">
                    Add high-resolution product photos so they showcase automatically for this variant.
                  </p>
                  <div className="mt-4">
                    <Button
                      variant="primary"
                      size="sm"
                      icon={Plus}
                      onClick={() => {
                        setSubForm({
                          is_primary: activeBundle.variantImages.length === 0,
                          variant_id: String(activeVariant.id),
                        });
                        setSubModal({ open: true, type: "image", mode: "add", editIds: [] });
                      }}
                    >
                      Add Variant Photo
                    </Button>
                  </div>
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    {/* Primary Editorial Frame */}
                    {primaryPhoto && (() => {
                      const src1 = normalizeProductImageUrl(primaryPhoto.image_url) || primaryPhoto.image_url;
                      return (
                        <div
                          className="relative group rounded-2xl overflow-hidden border border-base-300 bg-base-200/35 aspect-[3/4] shadow-2xs cursor-pointer"
                          onClick={() =>
                            setImageViewer({
                              isOpen: true,
                              src: src1,
                              title:
                                primaryPhoto.alt_text ||
                                `${name} — ${activeColorGroup?.label || activeDisplaySku}`,
                            })
                          }
                        >
                          <img
                            src={src1}
                            alt={primaryPhoto.alt_text || `${name} preview`}
                            className="w-full h-full object-cover object-top transition-transform duration-300 group-hover:scale-[1.03]"
                          />
                          {primaryPhoto.is_primary && (
                            <span className="absolute top-3 left-3 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-primary text-white shadow-xs">
                              Primary View
                            </span>
                          )}
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setImageViewer({
                                isOpen: true,
                                src: src1,
                                title: primaryPhoto.alt_text || name,
                              });
                            }}
                            className="absolute top-3 right-3 w-9 h-9 rounded-full bg-base-100/90 border border-base-300 text-base-content/80 hover:text-primary shadow-sm flex items-center justify-center opacity-90 group-hover:opacity-100 transition-opacity cursor-pointer"
                            title="Zoom photo"
                          >
                            <ZoomIn className="w-4 h-4" />
                          </button>
                        </div>
                      );
                    })()}

                    {/* Second Frame (Second Angle or Add Angle Card when single image) */}
                    {secondaryPhoto ? (() => {
                      const src2 = normalizeProductImageUrl(secondaryPhoto.image_url) || secondaryPhoto.image_url;
                      return (
                        <div
                          className="relative group rounded-2xl overflow-hidden border border-base-300 bg-base-200/35 aspect-[3/4] shadow-2xs cursor-pointer"
                          onClick={() =>
                            setImageViewer({
                              isOpen: true,
                              src: src2,
                              title:
                                secondaryPhoto.alt_text ||
                                `${name} — ${activeColorGroup?.label || activeDisplaySku}`,
                            })
                          }
                        >
                          <img
                            src={src2}
                            alt={secondaryPhoto.alt_text || `${name} alternate view`}
                            className="w-full h-full object-cover object-top transition-transform duration-300 group-hover:scale-[1.03]"
                          />
                          <div className="absolute top-3 right-3 flex flex-col gap-2">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setImageViewer({
                                  isOpen: true,
                                  src: src2,
                                  title: secondaryPhoto.alt_text || name,
                                });
                              }}
                              className="w-9 h-9 rounded-full bg-base-100/90 border border-base-300 text-base-content/80 hover:text-primary shadow-sm flex items-center justify-center cursor-pointer"
                              title="Zoom photo"
                            >
                              <ZoomIn className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setSubForm({
                                  is_primary: activeBundle.variantImages.length === 0,
                                  variant_id: String(activeVariant.id),
                                });
                                setSubModal({ open: true, type: "image", mode: "add", editIds: [] });
                              }}
                              className="w-9 h-9 rounded-full bg-base-100/90 border border-base-300 text-base-content/80 hover:text-primary shadow-sm flex items-center justify-center cursor-pointer"
                              title="Add variant photo"
                            >
                              <Plus className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      );
                    })() : (
                      <button
                        type="button"
                        onClick={() => {
                          setSubForm({
                            is_primary: false,
                            variant_id: String(activeVariant.id),
                          });
                          setSubModal({ open: true, type: "image", mode: "add", editIds: [] });
                        }}
                        className="rounded-2xl border-2 border-dashed border-base-300 bg-base-200/20 hover:bg-base-200/45 hover:border-primary/45 aspect-[3/4] flex flex-col items-center justify-center p-6 text-center transition-all cursor-pointer group"
                      >
                        <div className="w-12 h-12 rounded-2xl bg-base-200 group-hover:bg-primary/10 text-base-content/50 group-hover:text-primary flex items-center justify-center transition-colors mb-2.5">
                          <Plus className="w-6 h-6" />
                        </div>
                        <span className="text-xs font-bold text-base-content">
                          Add Secondary Photo
                        </span>
                        <span className="text-[11px] text-base-content/50 mt-1 max-w-[180px]">
                          Upload a side or back angle for {activeColorGroup?.label || "this variant"}
                        </span>
                      </button>
                    )}
                  </div>

                  {/* Additional Thumbnail Strip when 3+ photos exist */}
                  {showcaseGallery.length > 2 && (
                    <div className="flex items-center gap-2.5 overflow-x-auto pb-1 scrollbar-thin">
                      {showcaseGallery.map((img, i) => {
                        const thumbUrl = normalizeProductImageUrl(img.image_url) || img.image_url;
                        const isFocused = i === safePhotoOffset;
                        return (
                          <button
                            key={img.id || i}
                            type="button"
                            onClick={() => setActivePhotoIndex(i)}
                            className={`w-14 h-16 rounded-xl overflow-hidden border-2 shrink-0 transition-all cursor-pointer ${
                              isFocused
                                ? "border-base-content ring-2 ring-base-content/15"
                                : "border-base-300 opacity-75 hover:opacity-100"
                            }`}
                          >
                            <img
                              src={thumbUrl}
                              alt={img.alt_text || `${name} thumb ${i + 1}`}
                              className="w-full h-full object-cover object-top"
                            />
                          </button>
                        );
                      })}
                    </div>
                  )}
                </>
              )}
            </div>

            {/* RIGHT VARIANT CONFIGURATOR & DETAILS PANEL (No Buy Now / No Add to Cart) */}
            <div className="lg:col-span-5 space-y-5">
              {/* 1. Selected Color / Variant Swatch Thumbnails */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-sm">
                    <span className="font-bold text-base-content">Selected Color:</span>
                    {activeColorGroup?.hex && (
                      <span
                        className="w-3.5 h-3.5 rounded-full border border-base-300 inline-block shrink-0"
                        style={{ backgroundColor: activeColorGroup.hex }}
                      />
                    )}
                    <span className="font-semibold text-base-content/85">
                      {activeColorGroup?.label}
                    </span>
                    {activeColorGroup?.subLabel && (
                      <span className="text-xs text-base-content/50">
                        • {activeColorGroup.subLabel}
                      </span>
                    )}
                  </div>
                  <span className="text-[11px] font-semibold text-base-content/45 shrink-0">
                    {colorSwatchGroups.length}{" "}
                    {colorSwatchGroups.length === 1 ? "Variant" : "Variants"}
                  </span>
                </div>

                <div className="flex items-center gap-2.5 flex-wrap">
                  {colorSwatchGroups.map((group) => {
                    const isSelectedGroup = group.key === activeColorGroup?.key;
                    const swatchSrc = group.thumb
                      ? normalizeProductImageUrl(group.thumb) || group.thumb
                      : null;
                    return (
                      <button
                        key={group.key}
                        type="button"
                        onClick={() => {
                          setSelectedVariantId(group.primaryVariant.id);
                          setSelectedSizeKey(null);
                          setActivePhotoIndex(0);
                        }}
                        title={
                          group.subLabel ? `${group.label} (${group.subLabel})` : group.label
                        }
                        className={`group relative w-16 h-20 rounded-xl p-0.5 bg-base-100 border-2 transition-all cursor-pointer overflow-hidden ${
                          isSelectedGroup
                            ? "border-base-content ring-2 ring-base-content/15 shadow-sm"
                            : "border-base-300 hover:border-primary/60"
                        }`}
                      >
                        {swatchSrc ? (
                          <img
                            src={swatchSrc}
                            alt={group.label}
                            className="w-full h-full object-cover object-top rounded-[9px]"
                          />
                        ) : (
                          <div className="w-full h-full rounded-[9px] bg-base-200/70 flex flex-col items-center justify-center gap-1 p-1">
                            {group.hex ? (
                              <span
                                className="w-5 h-5 rounded-full border border-base-300 shadow-2xs"
                                style={{ backgroundColor: group.hex }}
                              />
                            ) : (
                              <Layers className="w-4 h-4 text-base-content/40" />
                            )}
                            <span className="text-[9px] font-bold text-base-content/75 truncate w-full text-center">
                              {group.label}
                            </span>
                          </div>
                        )}
                      </button>
                    );
                  })}

                  <button
                    type="button"
                    onClick={() => {
                      setSubError("");
                      setSubForm({ track_stock: true });
                      setSubModal({ open: true, type: "variant", mode: "add", editIds: [] });
                    }}
                    title="Add Variant SKU"
                    className="w-14 h-20 rounded-xl border-2 border-dashed border-base-300 hover:border-primary/50 hover:bg-primary/5 flex flex-col items-center justify-center gap-1 text-base-content/45 hover:text-primary transition-colors cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span className="text-[9px] font-bold">Add</span>
                  </button>
                </div>
              </div>

              {/* 2. Size Selector */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-bold text-base-content">Select Size</span>
                  <button
                    type="button"
                    onClick={() => navigate(`/products/variants/${activeVariant.id}`)}
                    className="inline-flex items-center gap-1 text-xs font-bold text-primary hover:underline cursor-pointer"
                  >
                    <span>Manage Variant</span>
                    <ExternalLink className="w-3 h-3" />
                  </button>
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  {sizeOptions.map((opt) => {
                    const isSelectedSize = opt.key === activeSizeOption?.key;
                    return (
                      <button
                        key={opt.key}
                        type="button"
                        onClick={() => {
                          if (Number(opt.variant.id) !== Number(activeVariant?.id)) {
                            setSelectedVariantId(opt.variant.id);
                            setActivePhotoIndex(0);
                          }
                          setSelectedSizeKey(opt.key);
                        }}
                        className={`min-w-[52px] px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                          isSelectedSize
                            ? "border-2 border-base-content bg-base-content text-base-100 shadow-xs"
                            : "border border-base-300 bg-base-100 text-base-content hover:border-base-content/50"
                        }`}
                      >
                        {opt.displayLabel}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 3. Product Title, Brand, SKU & ERP Badges */}
              <div className="pt-3 border-t border-base-200 space-y-2">
                <div className="flex items-center gap-2 text-xs flex-wrap">
                  <span className="font-bold text-primary">
                    {brandName !== "Unbranded / Generic" ? brandName : companyName || "Pooja Fashion"}
                  </span>
                  <span className="text-base-content/40">•</span>
                  <span className="text-base-content/60">
                    {categoryName}
                    {subcategoryName ? ` / ${subcategoryName}` : ""}
                  </span>
                  <span
                    className={`ml-auto px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                      isActive && activeVariant.is_active
                        ? "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800/40"
                        : "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800/40"
                    }`}
                  >
                    {isActive && activeVariant.is_active ? "Active" : "Inactive"}
                  </span>
                </div>

                <h1 className="text-xl sm:text-2xl font-black text-base-content tracking-tight leading-snug">
                  {name}
                </h1>

                {activeVariant.variant_name && (
                  <p className="text-xs font-semibold text-base-content/65">
                    {activeVariant.variant_name}
                  </p>
                )}

                <div className="flex items-center gap-1.5 flex-wrap pt-1">
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-base-200/75 border border-base-300 font-mono text-[11px] font-bold text-base-content">
                    <span>SKU: {activeDisplaySku}</span>
                    <button
                      type="button"
                      onClick={() => handleCopyCode(activeDisplaySku, "showcase-sku")}
                      className="text-base-content/45 hover:text-primary cursor-pointer"
                      title="Copy SKU"
                    >
                      {copiedKey === "showcase-sku" ? (
                        <Check className="w-3 h-3 text-emerald-500" />
                      ) : (
                        <Copy className="w-3 h-3" />
                      )}
                    </button>
                  </span>

                  {activeVariant.material_name && (
                    <span className="px-2.5 py-1 rounded-lg bg-base-200/50 border border-base-300 text-[11px] font-semibold text-base-content/75">
                      {activeVariant.material_name}
                    </span>
                  )}

                  <StockQtyBadge
                    item={activeVariant}
                    unitSymbol={activeVariant.unit_code || unitSymbol}
                    showSubline={false}
                  />

                  <span
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold ${
                      activeVariant.track_stock
                        ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                        : "bg-base-200 text-base-content/60"
                    }`}
                  >
                    {activeVariant.track_stock ? "Stock Tracked" : "Non-tracked"}
                  </span>

                  {showcaseActiveTax && (
                    <span className="px-2.5 py-1 rounded-lg bg-primary/10 text-primary text-[11px] font-bold">
                      GST {showcaseActiveTax.rate ?? 0}%
                    </span>
                  )}
                </div>
              </div>

              {/* 4. Flipkart-Style Price Callout & ERP Price Tiers */}
              <div className="rounded-2xl bg-base-200/35 border border-base-300 p-4 space-y-3">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {showcaseGroupedPrices.length > 0 ? (
                      showcaseGroupedPrices.map((pr) => {
                        const pt = (pr.price_type || "RETAIL").toUpperCase();
                        const isSelectedTier =
                          (activeShowcasePrice?.price_type || "").toUpperCase() === pt;
                        return (
                          <button
                            key={pr.id || pt}
                            type="button"
                            onClick={() => setSelectedPriceType(pt)}
                            className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border transition-all cursor-pointer ${
                              isSelectedTier
                                ? "bg-primary text-white border-primary shadow-2xs"
                                : "bg-base-100 text-base-content/65 border-base-300 hover:border-primary/40"
                            }`}
                          >
                            {pt}
                          </button>
                        );
                      })
                    ) : (
                      <span className="text-[11px] font-bold uppercase tracking-wider text-base-content/50">
                        Pricing Not Set
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5">
                    {activeShowcasePrice && (
                      <button
                        type="button"
                        onClick={() => {
                          setSubError("");
                          setSubForm({
                            variant_id: String(activeVariant.id),
                            price_type: activeShowcasePrice.price_type || "RETAIL",
                            selling_price:
                              activeShowcasePrice.selling_price != null
                                ? String(activeShowcasePrice.selling_price)
                                : "",
                            mrp:
                              activeShowcasePrice.mrp != null
                                ? String(activeShowcasePrice.mrp)
                                : "",
                            min_selling_price:
                              activeShowcasePrice.min_selling_price != null
                                ? String(activeShowcasePrice.min_selling_price)
                                : "",
                            cost_price:
                              activeShowcasePrice.cost_price != null
                                ? String(activeShowcasePrice.cost_price)
                                : "",
                            purchase_price:
                              activeShowcasePrice.purchase_price != null
                                ? String(activeShowcasePrice.purchase_price)
                                : "",
                            is_active: activeShowcasePrice.is_active !== false,
                            reason: "",
                          });
                          setSubModal({
                            open: true,
                            type: "price",
                            mode: "edit",
                            editIds: activeShowcasePrice.matchedIds || [activeShowcasePrice.id],
                          });
                        }}
                        className="inline-flex items-center gap-1 text-[11px] font-bold text-primary hover:underline cursor-pointer"
                      >
                        <Edit2 className="w-3 h-3" />
                        <span>Edit Price</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setSubError("");
                        setSubForm({
                          price_type: showcaseGroupedPrices.length === 0 ? "RETAIL" : "WHOLESALE",
                          variant_id: String(activeVariant.id),
                          variant_item_id:
                            activeBundle.variantItems.length > 1
                              ? "ALL"
                              : activeBundle.variantItems[0]?.id
                              ? String(activeBundle.variantItems[0].id)
                              : "",
                          is_active: true,
                        });
                        setSubModal({ open: true, type: "price", mode: "add", editIds: [] });
                      }}
                      className="inline-flex items-center gap-0.5 text-[11px] font-bold text-base-content/65 hover:text-primary cursor-pointer"
                    >
                      <Plus className="w-3 h-3" />
                      <span>Add Tier</span>
                    </button>
                  </div>
                </div>

                {activeShowcasePrice ? (() => {
                  const disc = calculateDiscountPercentage(
                    activeShowcasePrice.mrp,
                    activeShowcasePrice.selling_price
                  );
                  const margin = calculateMarginPercentage(
                    activeShowcasePrice.cost_price,
                    activeShowcasePrice.selling_price
                  );
                  const showMrpStrike =
                    activeShowcasePrice.mrp != null &&
                    Number(activeShowcasePrice.mrp) >
                      Number(activeShowcasePrice.selling_price ?? 0);
                  return (
                    <>
                      <div className="flex items-baseline gap-2.5 flex-wrap">
                        {disc > 0 && (
                          <span className="inline-flex items-center gap-0.5 text-xl font-black text-emerald-600">
                            <ArrowDownRight className="w-5 h-5" />
                            <span>{disc}%</span>
                          </span>
                        )}
                        {showMrpStrike && (
                          <span className="text-base font-semibold text-base-content/45 line-through tabular-nums">
                            {formatCurrency(activeShowcasePrice.mrp)}
                          </span>
                        )}
                        <span className="text-2xl sm:text-3xl font-black text-base-content tracking-tight tabular-nums">
                          {formatCurrency(activeShowcasePrice.selling_price)}
                        </span>
                      </div>

                      <div className="grid grid-cols-3 gap-2 pt-2 border-t border-base-300/70 text-[11px]">
                        <div>
                          <span className="text-base-content/50 block">Min Floor</span>
                          <span className="font-bold text-base-content tabular-nums">
                            {formatCurrency(activeShowcasePrice.min_selling_price)}
                          </span>
                        </div>
                        <div>
                          <span className="text-base-content/50 block">Cost / Purchase</span>
                          <span className="font-bold text-base-content tabular-nums">
                            {formatCurrency(activeShowcasePrice.cost_price)} /{" "}
                            {formatCurrency(activeShowcasePrice.purchase_price)}
                          </span>
                        </div>
                        <div>
                          <span className="text-base-content/50 block">Margin</span>
                          <span className="font-bold text-indigo-600 tabular-nums">
                            {margin !== null ? `${margin}%` : "—"}
                          </span>
                        </div>
                      </div>
                    </>
                  );
                })() : (
                  <p className="text-xs text-base-content/55">
                    No price tiers configured yet for this variant. Click "+ Add Tier" to set Retail or Wholesale rates.
                  </p>
                )}
              </div>

              {/* 5. Single Barcode (1 per variant) & ERP Quick Bar (Strictly NO Buy / Add to Cart) */}
              <div className="rounded-2xl border border-base-300 bg-base-100 p-3.5 flex items-center justify-between gap-3 flex-wrap">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                    <ScanBarcode className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-base-content/50">
                        Variant Barcode
                      </span>
                      {activeBundle.variantBarcode?.barcode_type && (
                        <span className="px-1.5 py-0.2 rounded bg-base-200 text-[9px] font-mono font-bold text-base-content/70">
                          {activeBundle.variantBarcode.barcode_type}
                        </span>
                      )}
                    </div>
                    {activeBundle.variantBarcode ? (
                      <div className="flex items-center gap-1.5 mt-0.5">
                        <span className="font-mono text-xs font-extrabold text-primary tracking-wider truncate">
                          {activeBundle.variantBarcode.barcode}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            handleCopyCode(
                              activeBundle.variantBarcode.barcode,
                              `showcase-bc-${activeBundle.variantBarcode.id}`
                            )
                          }
                          className="text-base-content/40 hover:text-primary cursor-pointer"
                          title="Copy barcode"
                        >
                          {copiedKey === `showcase-bc-${activeBundle.variantBarcode.id}` ? (
                            <Check className="w-3 h-3 text-emerald-500" />
                          ) : (
                            <Copy className="w-3 h-3" />
                          )}
                        </button>
                      </div>
                    ) : (
                      <span className="text-xs text-base-content/50">Not assigned</span>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {activeBundle.variantBarcode ? (
                    <Button
                      variant="outline"
                      size="xs"
                      icon={Edit2}
                      onClick={() => {
                        setSubError("");
                        setSubForm({
                          id: activeBundle.variantBarcode.id,
                          variant_id: String(activeVariant.id),
                          variant_item_id: activeBundle.variantBarcode.variant_item_id || null,
                          barcode: activeBundle.variantBarcode.barcode || "",
                          orig_barcode: activeBundle.variantBarcode.barcode || "",
                          barcode_type: activeBundle.variantBarcode.barcode_type || "INTERNAL",
                          orig_barcode_type: activeBundle.variantBarcode.barcode_type || "INTERNAL",
                          is_primary: true,
                          is_active: activeBundle.variantBarcode.is_active !== false,
                          regenerate_backend: false,
                        });
                        setSubModal({
                          open: true,
                          type: "barcode",
                          mode: "edit",
                          editIds: [activeBundle.variantBarcode.id],
                        });
                      }}
                    >
                      Edit Barcode
                    </Button>
                  ) : (
                    <Button
                      variant="outline"
                      size="xs"
                      icon={Plus}
                      onClick={() => {
                        setSubError("");
                        setSubForm({
                          barcode_type: "INTERNAL",
                          barcode: "",
                          is_primary: true,
                          variant_id: String(activeVariant.id),
                          regenerate_backend: false,
                        });
                        setSubModal({
                          open: true,
                          type: "barcode",
                          mode: "add",
                          editIds: [],
                        });
                      }}
                    >
                      Register Barcode
                    </Button>
                  )}
                  <Button
                    variant="ghost"
                    size="xs"
                    onClick={() => openVariantInDetailsTab(activeVariant.id)}
                  >
                    All Specs ↓
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* Compact Hero Header Card when product has no variants yet */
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
          </div>
        </div>
      )}

      {/* Tabbed Management Bar & Detailed Tables */}
      <div
        ref={tabSectionRef}
        className="bg-base-100 rounded-3xl border border-base-300 p-6 shadow-2xs space-y-6"
      >
        <div className="flex items-center pb-4 border-b border-base-200 overflow-x-auto scrollbar-none">
          <SlidingTabs
            tabs={[
              { id: "overview", label: "Overview & Specs", icon: Package },
              {
                id: "variants",
                label: `Variants, Barcodes, Pricing & Gallery (${variants.length})`,
                icon: Layers,
              },
              { id: "taxes", label: `Tax Slabs (${taxes.length})`, icon: Receipt },
            ]}
            activeTab={activeTab}
            onChange={setActiveTab}
            variant="segmented"
            size="sm"
          />
        </div>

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

            {/* Inventory Policies & Live Stock Overview */}
            <div className="p-5 rounded-2xl bg-base-200/30 border border-base-300 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h3 className="text-xs font-bold text-base-content uppercase tracking-wider">
                  Inventory &amp; Stock Summary ({variants.length} Variant{variants.length === 1 ? "" : "s"})
                </h3>
                <StockQtyBadge item={product} unitSymbol={unitSymbol} align="right" />
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div className="p-3 rounded-xl bg-base-100 border border-base-300">
                  <span className="text-[10px] font-bold uppercase text-base-content/50 block">On Hand</span>
                  <span className="font-mono font-black text-base text-base-content mt-0.5 block">
                    {formatStockQty(product.stock_on_hand)} {unitSymbol}
                  </span>
                </div>
                <div className="p-3 rounded-xl bg-base-100 border border-base-300">
                  <span className="text-[10px] font-bold uppercase text-base-content/50 block">Reserved</span>
                  <span className="font-mono font-black text-base text-warning mt-0.5 block">
                    {formatStockQty(product.stock_reserved)} {unitSymbol}
                  </span>
                </div>
                <div className="p-3 rounded-xl bg-base-100 border border-base-300">
                  <span className="text-[10px] font-bold uppercase text-base-content/50 block">Sellable Floor</span>
                  <span className="font-mono font-black text-base text-primary mt-0.5 block">
                    {formatStockQty(product.sellable_stock)} {unitSymbol}
                  </span>
                </div>
                <div className="p-3 rounded-xl bg-base-100 border border-base-300">
                  <span className="text-[10px] font-bold uppercase text-base-content/50 block">Damaged / Hold</span>
                  <span className="font-mono font-black text-base text-error mt-0.5 block">
                    {formatStockQty(product.damaged_stock)} {unitSymbol}
                  </span>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs pt-2 border-t border-base-200/80">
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

        {/* TAB 2: UNIFIED VARIANTS, BARCODES, PRICING TIERS & GALLERY */}
        {activeTab === "variants" && (
          <div className="space-y-6 animate-in fade-in-50 duration-150">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-bold text-base-content">
                  Variants, Barcodes, Price Tiers & Photo Gallery
                </h3>
                <p className="text-xs text-base-content/60">
                  All SKUs, barcodes, rate slabs, and photos grouped cleanly by variant ID.
                </p>
              </div>
              <div className="flex items-center gap-2 flex-wrap">
                {variants.length === 0 && (
                  <Button
                    variant="outline"
                    size="sm"
                    icon={ImageIcon}
                    onClick={() => {
                      setSubForm({ is_primary: images.length === 0, variant_id: "" });
                      setSubModal({ open: true, type: "image" });
                    }}
                  >
                    Add Photo
                  </Button>
                )}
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
            </div>

            {variants.length === 0 ? (
              <div className="p-12 text-center bg-base-200/30 rounded-2xl border border-base-300">
                <Layers className="w-8 h-8 text-base-content/30 mx-auto mb-2" />
                <h4 className="text-sm font-bold text-base-content">No variants created yet</h4>
                <p className="text-xs text-base-content/60 mt-1 max-w-sm mx-auto">
                  Click "Add Variant SKU" above to add sizes, colors, barcodes, pricing, and photos for this product.
                </p>
              </div>
            ) : (
              <div className="space-y-6">
                {variants.map((v, vIdx) => {
                  const {
                    variantBarcode,
                    groupedPrices,
                    variantImages,
                    variantTaxes,
                    variantItems,
                    primaryThumb,
                  } = resolveVariantBundle(v, { barcodes, prices, images, taxes });

                  return (
                    <div
                      key={v.id}
                      className={`rounded-3xl border bg-base-100 shadow-2xs overflow-hidden transition-all ${
                        Number(activeVariant?.id) === Number(v.id)
                          ? "border-primary/50 ring-1 ring-primary/15"
                          : "border-base-300"
                      }`}
                    >
                      {/* Variant Header */}
                      <div className="px-5 py-4 bg-base-200/45 border-b border-base-300 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                        <div className="flex items-start sm:items-center gap-3.5 min-w-0">
                          <ProductThumb
                            url={primaryThumb}
                            name={v.variant_name || name}
                            size="md"
                            onImageClick={primaryThumb ? setImageViewer : null}
                          />
                          <div className="min-w-0 space-y-1">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="px-2 py-0.5 rounded-md text-[10px] font-mono font-bold bg-base-300/70 text-base-content/75">
                                Variant #{vIdx + 1} • ID {v.id}
                              </span>
                              <button
                                type="button"
                                onClick={() => navigate(`/products/variants/${v.id}`)}
                                className="inline-flex items-center gap-1 font-mono text-xs font-extrabold text-primary hover:underline cursor-pointer"
                              >
                                <span>{v.sku || v.variant_code || `VAR-${v.id}`}</span>
                                <ExternalLink className="w-3 h-3" />
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  handleCopyCode(
                                    v.sku || v.variant_code || `VAR-${v.id}`,
                                    `var-${v.id}`
                                  )
                                }
                                className="text-base-content/40 hover:text-primary cursor-pointer"
                                title="Copy SKU"
                              >
                                {copiedKey === `var-${v.id}` ? (
                                  <Check className="w-3.5 h-3.5 text-emerald-500" />
                                ) : (
                                  <Copy className="w-3.5 h-3.5" />
                                )}
                              </button>
                              {v.is_default && (
                                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-500/10 text-indigo-600 border border-indigo-500/20">
                                  Default
                                </span>
                              )}
                              <span
                                className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                                  v.is_active
                                    ? "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800/40"
                                    : "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800/40"
                                }`}
                              >
                                {v.is_active ? "Active" : "Inactive"}
                              </span>
                            </div>

                            {v.variant_name && (
                              <div className="text-sm font-extrabold text-base-content truncate">
                                {v.variant_name}
                              </div>
                            )}

                            <div className="flex items-center gap-3 text-xs text-base-content/70 flex-wrap">
                              <span>
                                Size: <strong className="text-base-content">{v.size_name || "—"}</strong>
                              </span>
                              <span className="inline-flex items-center gap-1.5">
                                Color:
                                {v.hex_code && (
                                  <span
                                    className="w-3 h-3 rounded-full border border-base-300 inline-block"
                                    style={{ backgroundColor: v.hex_code }}
                                  />
                                )}
                                <strong className="text-base-content">{v.color_name || "—"}</strong>
                              </span>
                              {v.material_name && (
                                <span>
                                  Material: <strong className="text-base-content">{v.material_name}</strong>
                                </span>
                              )}
                              <span>
                                Unit: <strong className="text-base-content">{v.unit_name || unitSymbol}</strong>
                              </span>
                              <StockQtyBadge
                                item={v}
                                unitSymbol={v.unit_code || unitSymbol}
                                showSubline={false}
                              />
                              <span
                                className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                  v.track_stock
                                    ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300"
                                    : "bg-base-200 text-base-content/60"
                                }`}
                              >
                                {v.track_stock ? "Stock Tracked" : "Non-tracked"}
                              </span>
                              {variantTaxes.length > 0 && (
                                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-primary/10 text-primary">
                                  Tax: {variantTaxes[0].rate ?? 0}%
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 flex-wrap shrink-0">
                          <Button
                            variant="outline"
                            size="xs"
                            icon={ExternalLink}
                            onClick={() => navigate(`/products/variants/${v.id}`)}
                          >
                            Manage Variant
                          </Button>
                        </div>
                      </div>

                      {/* Variant Details Body */}
                      <div className="p-5 space-y-5">
                        {/* Canonical Variant SKU(s) per size/unit */}
                        {variantItems.length > 0 && (
                          <div className="flex items-center gap-2 flex-wrap text-[11px]">
                            <span className="font-bold uppercase tracking-wider text-base-content/50 mr-1">
                              {variantItems.length === 1
                                ? "Variant SKU:"
                                : `Variant SKUs (${variantItems.length}):`}
                            </span>
                            {variantItems.map((it) => (
                              <span
                                key={it.id}
                                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-base-200/70 border border-base-300 font-mono font-semibold text-base-content"
                              >
                                <span>{it.sku}</span>
                                {(it.size_name || it.size_code) && (
                                  <span className="text-primary font-sans font-bold">
                                    • {it.size_name || it.size_code}
                                  </span>
                                )}
                                {it.unit_code && (
                                  <span className="text-base-content/55 font-sans">
                                    ({it.unit_code})
                                  </span>
                                )}
                              </span>
                            ))}
                          </div>
                        )}

                        {/* Price Tiers & Rates for this Variant */}
                        <div className="space-y-2.5">
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <DollarSign className="w-4 h-4 text-primary" />
                              <h4 className="text-xs font-extrabold uppercase tracking-wider text-base-content">
                                Price Tiers & Rates ({groupedPrices.length})
                              </h4>
                            </div>
                            <Button
                              variant="outline"
                              size="xs"
                              icon={Plus}
                              onClick={() => {
                                setSubError("");
                                setSubForm({
                                  price_type: "RETAIL",
                                  variant_id: String(v.id),
                                  variant_item_id: variantItems.length > 1 ? "ALL" : (variantItems[0]?.id ? String(variantItems[0].id) : ""),
                                  is_active: true,
                                });
                                setSubModal({ open: true, type: "price", mode: "add", editIds: [] });
                              }}
                            >
                              Add Price Tier
                            </Button>
                          </div>

                          {groupedPrices.length === 0 ? (
                            <div className="p-4 rounded-2xl bg-base-200/30 border border-dashed border-base-300 text-xs text-base-content/55">
                              No price tiers configured for this variant.
                            </div>
                          ) : (
                            <div className="rounded-2xl border border-base-300 overflow-x-auto">
                              <table className="w-full text-left text-xs">
                                <thead className="bg-base-200/60 font-semibold text-base-content/70 border-b border-base-300">
                                  <tr>
                                    <th className="py-2.5 px-3.5">Price Tier</th>
                                    <th className="py-2.5 px-3.5">Selling Price</th>
                                    <th className="py-2.5 px-3.5">MRP</th>
                                    <th className="py-2.5 px-3.5">Min Floor</th>
                                    <th className="py-2.5 px-3.5">Cost / Purchase</th>
                                    <th className="py-2.5 px-3.5">Status</th>
                                    <th className="py-2.5 px-3.5 text-right">Actions</th>
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-base-200">
                                  {groupedPrices.map((p) => {
                                    const disc = calculateDiscountPercentage(p.mrp, p.selling_price);
                                    const margin = calculateMarginPercentage(p.cost_price, p.selling_price);
                                    return (
                                      <tr key={p.id} className="hover:bg-base-200/35">
                                        <td className="py-2.5 px-3.5">
                                          <div className="flex items-center gap-1.5 flex-wrap">
                                            <span
                                              className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                                                PRICE_TYPE_STYLES[p.price_type] ||
                                                "bg-base-200 text-primary border-base-300"
                                              }`}
                                            >
                                              {p.price_type}
                                            </span>
                                            {p.matchedIds.length > 1 && (
                                              <span className="text-[10px] text-base-content/50 font-mono">
                                                ({p.matchedIds.length} SKUs)
                                              </span>
                                            )}
                                          </div>
                                        </td>
                                        <td className="py-2.5 px-3.5">
                                          <div className="flex items-center gap-1.5">
                                            <span className="font-extrabold text-sm text-base-content tabular-nums">
                                              {formatCurrency(p.selling_price)}
                                            </span>
                                            {disc > 0 && (
                                              <span className="text-[10px] font-bold text-emerald-600 bg-emerald-500/10 px-1.5 py-0.5 rounded">
                                                -{disc}%
                                              </span>
                                            )}
                                          </div>
                                        </td>
                                        <td className="py-2.5 px-3.5 font-semibold text-base-content/75 tabular-nums">
                                          {formatCurrency(p.mrp)}
                                        </td>
                                        <td className="py-2.5 px-3.5 text-base-content/65 tabular-nums">
                                          {formatCurrency(p.min_selling_price)}
                                        </td>
                                        <td className="py-2.5 px-3.5 text-base-content/70 tabular-nums">
                                          <div className="flex items-center gap-1.5 flex-wrap">
                                            <span>{formatCurrency(p.cost_price)}</span>
                                            <span className="text-base-content/40">/</span>
                                            <span>{formatCurrency(p.purchase_price)}</span>
                                            {margin !== null && (
                                              <span className="text-[10px] font-bold text-indigo-600 bg-indigo-500/10 px-1.5 py-0.5 rounded">
                                                {margin}%
                                              </span>
                                            )}
                                          </div>
                                        </td>
                                        <td className="py-2.5 px-3.5">
                                          <span
                                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                              p.is_active
                                                ? "bg-emerald-100 text-emerald-700"
                                                : "bg-rose-100 text-rose-700"
                                            }`}
                                          >
                                            {p.is_active ? "Active" : "Inactive"}
                                          </span>
                                        </td>
                                        <td className="py-2.5 px-3.5 text-right whitespace-nowrap">
                                          <div className="inline-flex items-center gap-1">
                                            <div className="tooltip tooltip-left" data-tip="Edit Price Tier">
                                              <button
                                                type="button"
                                                onClick={() => {
                                                  setSubError("");
                                                  setSubForm({
                                                    variant_id: String(v.id),
                                                    price_type: p.price_type || "RETAIL",
                                                    selling_price:
                                                      p.selling_price != null ? String(p.selling_price) : "",
                                                    mrp: p.mrp != null ? String(p.mrp) : "",
                                                    min_selling_price:
                                                      p.min_selling_price != null
                                                        ? String(p.min_selling_price)
                                                        : "",
                                                    cost_price:
                                                      p.cost_price != null ? String(p.cost_price) : "",
                                                    purchase_price:
                                                      p.purchase_price != null
                                                        ? String(p.purchase_price)
                                                        : "",
                                                    is_active: p.is_active !== false,
                                                    reason: "",
                                                  });
                                                  setSubModal({
                                                    open: true,
                                                    type: "price",
                                                    mode: "edit",
                                                    editIds: p.matchedIds,
                                                  });
                                                }}
                                                className="p-1.5 rounded-lg text-base-content/55 hover:text-primary hover:bg-primary/10 cursor-pointer"
                                                aria-label="Edit Price Tier"
                                              >
                                                <Edit2 className="w-3.5 h-3.5" />
                                              </button>
                                            </div>
                                            <div
                                              className="tooltip tooltip-left tooltip-error"
                                              data-tip="Delete Price Tier"
                                            >
                                              <button
                                                type="button"
                                                onClick={() => handleDeletePriceGroup(p)}
                                                className="p-1.5 rounded-lg text-base-content/55 hover:text-rose-600 hover:bg-rose-500/10 cursor-pointer"
                                                aria-label="Delete Price Tier"
                                              >
                                                <Trash2 className="w-3.5 h-3.5" />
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
                          )}
                        </div>

                        {/* Barcodes (One per variant) + Photo Gallery for this Variant */}
                        <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
                          {/* Single Variant Barcode */}
                          <div className="space-y-2.5">
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-2">
                                <ScanBarcode className="w-4 h-4 text-primary" />
                                <h4 className="text-xs font-extrabold uppercase tracking-wider text-base-content">
                                  Barcode ({variantBarcode ? 1 : 0})
                                </h4>
                                <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-base-200 text-base-content/60">
                                  1 per variant
                                </span>
                              </div>
                              {!variantBarcode ? (
                                <Button
                                  variant="outline"
                                  size="xs"
                                  icon={Plus}
                                  onClick={() => {
                                    setSubError("");
                                    setSubForm({
                                      barcode_type: "INTERNAL",
                                      barcode: "",
                                      is_primary: true,
                                      variant_id: String(v.id),
                                      regenerate_backend: false,
                                    });
                                    setSubModal({
                                      open: true,
                                      type: "barcode",
                                      mode: "add",
                                      editIds: [],
                                    });
                                  }}
                                >
                                  Register Barcode
                                </Button>
                              ) : (
                                <Button
                                  variant="outline"
                                  size="xs"
                                  icon={Edit2}
                                  onClick={() => {
                                    setSubError("");
                                    setSubForm({
                                      id: variantBarcode.id,
                                      variant_id: String(v.id),
                                      variant_item_id: variantBarcode.variant_item_id || null,
                                      barcode: variantBarcode.barcode || "",
                                      orig_barcode: variantBarcode.barcode || "",
                                      barcode_type: variantBarcode.barcode_type || "INTERNAL",
                                      orig_barcode_type: variantBarcode.barcode_type || "INTERNAL",
                                      is_primary: true,
                                      is_active: variantBarcode.is_active !== false,
                                      regenerate_backend: false,
                                    });
                                    setSubModal({
                                      open: true,
                                      type: "barcode",
                                      mode: "edit",
                                      editIds: [variantBarcode.id],
                                    });
                                  }}
                                >
                                  Edit Barcode
                                </Button>
                              )}
                            </div>

                            {!variantBarcode ? (
                              <div className="p-4 rounded-2xl bg-base-200/30 border border-dashed border-base-300 text-xs text-base-content/55">
                                No barcode assigned to this variant yet.
                              </div>
                            ) : (
                              <div className="rounded-2xl border border-base-300 overflow-x-auto">
                                <table className="w-full text-left text-xs">
                                  <thead className="bg-base-200/60 font-semibold text-base-content/70 border-b border-base-300">
                                    <tr>
                                      <th className="py-2.5 px-3.5">Barcode Label</th>
                                      <th className="py-2.5 px-3.5">Type</th>
                                      <th className="py-2.5 px-3.5">Primary</th>
                                      <th className="py-2.5 px-3.5 text-right">Status</th>
                                    </tr>
                                  </thead>
                                  <tbody className="divide-y divide-base-200">
                                    <tr className="hover:bg-base-200/35">
                                      <td className="py-2.5 px-3.5">
                                        <div className="flex items-center gap-1.5">
                                          <span className="font-mono font-bold text-primary tracking-wider">
                                            {variantBarcode.barcode}
                                          </span>
                                          <button
                                            type="button"
                                            onClick={() =>
                                              handleCopyCode(
                                                variantBarcode.barcode,
                                                `bar-${variantBarcode.id}`
                                              )
                                            }
                                            className="text-base-content/40 hover:text-primary cursor-pointer"
                                            title="Copy barcode"
                                          >
                                            {copiedKey === `bar-${variantBarcode.id}` ? (
                                              <Check className="w-3 h-3 text-emerald-500" />
                                            ) : (
                                              <Copy className="w-3 h-3" />
                                            )}
                                          </button>
                                        </div>
                                      </td>
                                      <td className="py-2.5 px-3.5">
                                        <span className="px-2 py-0.5 rounded-md text-[10px] font-mono font-bold bg-base-200 border border-base-300">
                                          {variantBarcode.barcode_type}
                                        </span>
                                      </td>
                                      <td className="py-2.5 px-3.5">
                                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-primary/10 text-primary border border-primary/20">
                                          Primary
                                        </span>
                                      </td>
                                      <td className="py-2.5 px-3.5 text-right">
                                        <span
                                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                            variantBarcode.is_active
                                              ? "bg-emerald-100 text-emerald-700"
                                              : "bg-rose-100 text-rose-700"
                                          }`}
                                        >
                                          {variantBarcode.is_active ? "Active" : "Inactive"}
                                        </span>
                                      </td>
                                    </tr>
                                  </tbody>
                                </table>
                              </div>
                            )}
                          </div>

                          {/* Product Photo Gallery for this Variant */}
                          <div className="space-y-2.5">
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-2">
                                <ImageIcon className="w-4 h-4 text-primary" />
                                <h4 className="text-xs font-extrabold uppercase tracking-wider text-base-content">
                                  Product Photo Gallery ({variantImages.length})
                                </h4>
                              </div>
                              <Button
                                variant="outline"
                                size="xs"
                                icon={Plus}
                                onClick={() => {
                                  setSubForm({
                                    is_primary: variantImages.length === 0,
                                    variant_id: String(v.id),
                                  });
                                  setSubModal({ open: true, type: "image" });
                                }}
                              >
                                Add Photo
                              </Button>
                            </div>

                            {variantImages.length === 0 ? (
                              <div className="p-4 rounded-2xl bg-base-200/30 border border-dashed border-base-300 text-xs text-base-content/55">
                                No photos assigned to this variant yet.
                              </div>
                            ) : (
                              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                                {variantImages.map((img) => {
                                  const imgSrc = normalizeProductImageUrl(img.image_url) || img.image_url;
                                  return (
                                    <div
                                      key={img.id}
                                      className="relative group rounded-2xl overflow-hidden border border-base-300 bg-base-200/50 aspect-square shadow-2xs cursor-pointer"
                                      onClick={() =>
                                        setImageViewer({
                                          isOpen: true,
                                          src: imgSrc,
                                          title:
                                            img.alt_text ||
                                            `${name} — ${v.variant_name || v.sku || `Variant #${v.id}`}`,
                                        })
                                      }
                                    >
                                      <img
                                        src={imgSrc}
                                        alt={img.alt_text || v.variant_name || name}
                                        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                                        loading="lazy"
                                      />
                                      {img.is_primary && (
                                        <span className="absolute top-2 left-2 px-2 py-0.5 rounded-full text-[10px] font-bold bg-primary text-white shadow-xs">
                                          Primary
                                        </span>
                                      )}
                                      {img.alt_text && (
                                        <div className="absolute inset-x-0 bottom-0 p-1.5 bg-gradient-to-t from-black/80 to-transparent text-[10px] text-white truncate">
                                          {img.alt_text}
                                        </div>
                                      )}
                                    </div>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Shared / Product-Level Gallery, Barcodes or Prices (not tied to a specific variant) */}
            {sharedImages.length > 0 && (
              <div className="rounded-3xl border border-base-300 bg-base-100 p-5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h4 className="text-xs font-extrabold uppercase tracking-wider text-base-content flex items-center gap-2">
                      <ImageIcon className="w-4 h-4 text-primary" />
                      <span>Shared Product Photo Gallery ({sharedImages.length})</span>
                    </h4>
                    <p className="text-[11px] text-base-content/55 mt-0.5">
                      Product-level gallery photos shared across variants without a specific variant ID.
                    </p>
                  </div>
                  <Button
                    variant="outline"
                    size="xs"
                    icon={Plus}
                    onClick={() => {
                      setSubForm({ is_primary: false, variant_id: "" });
                      setSubModal({ open: true, type: "image" });
                    }}
                  >
                    Add Product Photo
                  </Button>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 gap-3">
                  {sharedImages.map((img) => {
                    const imgSrc = normalizeProductImageUrl(img.image_url) || img.image_url;
                    return (
                      <div
                        key={img.id}
                        className="relative group rounded-2xl overflow-hidden border border-base-300 bg-base-200/50 aspect-square shadow-2xs cursor-pointer"
                        onClick={() =>
                          setImageViewer({
                            isOpen: true,
                            src: imgSrc,
                            title: img.alt_text || name,
                          })
                        }
                      >
                        <img
                          src={imgSrc}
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
                          <div className="absolute inset-x-0 bottom-0 p-1.5 bg-gradient-to-t from-black/80 to-transparent text-[10px] text-white truncate">
                            {img.alt_text}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {(sharedPrices.length > 0 || sharedBarcodes.length > 0) && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {sharedPrices.length > 0 && (
                  <div className="rounded-2xl border border-base-300 p-4 space-y-2">
                    <h4 className="text-xs font-bold uppercase text-base-content/70">
                      Other Price Tiers ({sharedPrices.length})
                    </h4>
                    {sharedPrices.map((p) => (
                      <div key={p.id} className="flex items-center justify-between text-xs py-1 border-b border-base-200 last:border-none">
                        <span className="font-bold text-primary">{p.price_type}</span>
                        <span className="font-extrabold">{formatCurrency(p.selling_price)}</span>
                      </div>
                    ))}
                  </div>
                )}
                {sharedBarcodes.length > 0 && (
                  <div className="rounded-2xl border border-base-300 p-4 space-y-2">
                    <h4 className="text-xs font-bold uppercase text-base-content/70">
                      Other Barcodes ({sharedBarcodes.length})
                    </h4>
                    {sharedBarcodes.map((b) => (
                      <div key={b.id} className="flex items-center justify-between text-xs py-1 border-b border-base-200 last:border-none">
                        <span className="font-mono font-bold text-primary">{b.barcode}</span>
                        <span className="text-base-content/60">{b.barcode_type}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* TAB 3: TAXES */}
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
                {subModal.mode === "edit" ? `Edit ${subModal.type}` : `Add ${subModal.type}`}
              </h3>
              <button
                type="button"
                onClick={subModalAnim.handleClose}
                className="text-base-content/40 hover:text-base-content cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {subError && (
              <div className="p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/25 text-xs font-semibold text-rose-600">
                {subError}
              </div>
            )}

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
              {subModal.type === "barcode" && (() => {
                const isInternalFmt = (subForm.barcode_type || "INTERNAL") === "INTERNAL";
                const willBackendGen =
                  (subModal.mode !== "edit" && isInternalFmt) ||
                  Boolean(subForm.regenerate_backend) ||
                  (subModal.mode === "edit" &&
                    isInternalFmt &&
                    subForm.orig_barcode_type &&
                    subForm.orig_barcode_type !== "INTERNAL");

                return (
                  <>
                    <div className="space-y-1">
                      <label className="font-semibold text-base-content">Barcode Type</label>
                      <select
                        value={subForm.barcode_type || "INTERNAL"}
                        onChange={(e) => {
                          const nextFmt = e.target.value;
                          setSubForm((p) => {
                            const switchingFromInternal =
                              (p.barcode_type || "INTERNAL") === "INTERNAL" && nextFmt !== "INTERNAL";
                            return {
                              ...p,
                              barcode_type: nextFmt,
                              barcode:
                                switchingFromInternal && p.orig_barcode_type === "INTERNAL"
                                  ? ""
                                  : nextFmt === "INTERNAL" && p.orig_barcode_type === "INTERNAL"
                                  ? p.orig_barcode || ""
                                  : p.barcode || "",
                              regenerate_backend:
                                subModal.mode === "edit" &&
                                nextFmt === "INTERNAL" &&
                                Boolean(p.orig_barcode_type) &&
                                p.orig_barcode_type !== "INTERNAL",
                            };
                          });
                        }}
                        className="select select-sm select-bordered w-full rounded-xl text-xs"
                      >
                        <option value="INTERNAL">INTERNAL (GS1 EAN-13 Auto)</option>
                        <option value="EAN">EAN</option>
                        <option value="EAN13">EAN13</option>
                        <option value="UPC">UPC</option>
                        <option value="CODE128">CODE128</option>
                        <option value="CODE39">CODE39</option>
                        <option value="QR">QR</option>
                      </select>
                    </div>

                    <div className="space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <label className="font-semibold text-base-content">
                          Barcode Value {!isInternalFmt && <span className="text-rose-500">*</span>}
                        </label>
                        {isInternalFmt && subModal.mode === "edit" && (
                          subForm.orig_barcode_type === "INTERNAL" ? (
                            <button
                              type="button"
                              onClick={() =>
                                setSubForm((p) => ({
                                  ...p,
                                  regenerate_backend: !p.regenerate_backend,
                                }))
                              }
                              className="inline-flex items-center gap-1 text-[11px] font-bold text-primary hover:underline cursor-pointer"
                            >
                              <RefreshCw className="w-3 h-3" />
                              {subForm.regenerate_backend ? "Keep Current Code" : "Generate New Code"}
                            </button>
                          ) : (
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-700 dark:text-emerald-300">
                              Backend Auto-Gen
                            </span>
                          )
                        )}
                      </div>

                      {isInternalFmt ? (
                        <div className="space-y-1">
                          <div className="w-full px-3.5 py-2.5 rounded-xl border border-base-300 bg-base-200/55 text-xs font-mono font-bold flex items-center justify-between gap-2 select-none">
                            {willBackendGen ? (
                              <span className="text-emerald-700 dark:text-emerald-300 font-sans font-semibold flex items-center gap-1.5">
                                <Sparkles className="w-3.5 h-3.5 shrink-0" />
                                Auto-generated by backend (GS1 EAN-13)
                              </span>
                            ) : (
                              <span className="text-primary">{subForm.orig_barcode || subForm.barcode || "—"}</span>
                            )}
                            <Lock className="w-3.5 h-3.5 text-base-content/45 shrink-0" />
                          </div>
                          <p className="text-[10px] text-base-content/55">
                            {willBackendGen
                              ? "Server generates a unique GS1 India (890...) barcode automatically when saved."
                              : "Locked to backend-generated GS1 code."}
                          </p>
                        </div>
                      ) : (
                        <input
                          type="text"
                          required
                          value={subForm.barcode || ""}
                          onChange={(e) => setSubForm((p) => ({ ...p, barcode: e.target.value }))}
                          placeholder="Scan or enter manufacturer barcode value"
                          className="input input-sm input-bordered w-full rounded-xl font-mono text-xs"
                        />
                      )}
                    </div>

                    {variants.length > 0 && subModal.mode !== "edit" && (
                      <div className="space-y-1">
                        <label className="font-semibold text-base-content">Assign to Variant SKU</label>
                        <select
                          value={subForm.variant_id || ""}
                          onChange={(e) => setSubForm((p) => ({ ...p, variant_id: e.target.value }))}
                          className="select select-sm select-bordered w-full rounded-xl text-xs"
                        >
                          {variants.map((v) => (
                            <option key={v.id} value={v.id}>
                              {v.sku || v.variant_code || `Variant #${v.id}`}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}
                  </>
                );
              })()}

              {/* PRICE FORM */}
              {subModal.type === "price" && (() => {
                const pickedVar = variants.find(
                  (vv) => String(vv.id) === String(subForm.variant_id || variants[0]?.id)
                );
                const varItems = dedupeVariantItems(
                  Array.isArray(pickedVar?.items) ? pickedVar.items : [],
                  pickedVar
                );
                const liveMargin = calculateMarginPercentage(subForm.cost_price, subForm.selling_price);
                const liveDisc = calculateDiscountPercentage(subForm.mrp, subForm.selling_price);

                return (
                <>
                  {variants.length > 0 && subModal.mode !== "edit" && (
                    <div className="space-y-1">
                      <label className="font-semibold text-base-content">Target Variant</label>
                      <select
                        value={subForm.variant_id || String(variants[0]?.id || "")}
                        onChange={(e) =>
                          setSubForm((p) => ({
                            ...p,
                            variant_id: e.target.value,
                            variant_item_id: "ALL",
                          }))
                        }
                        className="select select-sm select-bordered w-full rounded-xl text-xs"
                      >
                        {variants.map((v) => (
                          <option key={v.id} value={v.id}>
                            {v.sku || v.variant_code || `Variant #${v.id}`}
                            {v.variant_name ? ` — ${v.variant_name}` : ""}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  {subModal.mode !== "edit" && varItems.length > 1 && (
                    <div className="space-y-1">
                      <label className="font-semibold text-base-content">Target Size / SKU</label>
                      <select
                        value={subForm.variant_item_id || "ALL"}
                        onChange={(e) =>
                          setSubForm((p) => ({ ...p, variant_item_id: e.target.value }))
                        }
                        className="select select-sm select-bordered w-full rounded-xl text-xs"
                      >
                        <option value="ALL">All {varItems.length} SKUs of this Variant</option>
                        {varItems.map((it) => (
                          <option key={it.id} value={it.id}>
                            {it.sku} {it.size_name ? `(${it.size_name})` : ""}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  <div className="flex items-center justify-between gap-2">
                    <div className="flex-1 space-y-1">
                      <label className="font-semibold text-base-content">Price Tier *</label>
                      <select
                        value={subForm.price_type || "RETAIL"}
                        onChange={(e) => setSubForm((p) => ({ ...p, price_type: e.target.value }))}
                        className="select select-sm select-bordered w-full rounded-xl text-xs font-bold"
                      >
                        {PRICE_TYPE_OPTIONS.map((pt) => (
                          <option key={pt.value} value={pt.value}>
                            {pt.label}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="flex items-end gap-1.5 pb-1">
                      {liveDisc !== null && liveDisc > 0 && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/10 text-emerald-700 border border-emerald-500/20">
                          -{liveDisc}% Off
                        </span>
                      )}
                      {liveMargin !== null && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-500/10 text-indigo-700 border border-indigo-500/20">
                          {liveMargin}% Margin
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div className="space-y-1">
                      <label className="font-semibold text-base-content">
                        Selling Price (₹) <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        required
                        value={subForm.selling_price || ""}
                        onChange={(e) => setSubForm((p) => ({ ...p, selling_price: e.target.value }))}
                        placeholder="0.00"
                        className="input input-sm input-bordered w-full rounded-xl text-xs font-mono font-bold"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="font-semibold text-base-content">MRP (₹)</label>
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        value={subForm.mrp || ""}
                        onChange={(e) => setSubForm((p) => ({ ...p, mrp: e.target.value }))}
                        placeholder="0.00"
                        className="input input-sm input-bordered w-full rounded-xl text-xs font-mono"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <div className="space-y-1">
                      <label className="font-semibold text-base-content">Min Floor (₹)</label>
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        value={subForm.min_selling_price || ""}
                        onChange={(e) =>
                          setSubForm((p) => ({ ...p, min_selling_price: e.target.value }))
                        }
                        placeholder="0.00"
                        className="input input-sm input-bordered w-full rounded-xl text-xs font-mono"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="font-semibold text-base-content">Cost Price (₹)</label>
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        value={subForm.cost_price || ""}
                        onChange={(e) => setSubForm((p) => ({ ...p, cost_price: e.target.value }))}
                        placeholder="0.00"
                        className="input input-sm input-bordered w-full rounded-xl text-xs font-mono"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="font-semibold text-base-content">Purchase (₹)</label>
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        value={subForm.purchase_price || ""}
                        onChange={(e) => setSubForm((p) => ({ ...p, purchase_price: e.target.value }))}
                        placeholder="0.00"
                        className="input input-sm input-bordered w-full rounded-xl text-xs font-mono"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2 items-center pt-1">
                    <div className="space-y-1">
                      <label className="font-semibold text-base-content">Audit Reason</label>
                      <input
                        type="text"
                        value={subForm.reason || ""}
                        onChange={(e) => setSubForm((p) => ({ ...p, reason: e.target.value }))}
                        placeholder="Rate update note"
                        className="input input-sm input-bordered w-full rounded-xl text-xs"
                      />
                    </div>
                    <label className="flex items-center gap-2 cursor-pointer pt-4 pl-2">
                      <input
                        type="checkbox"
                        checked={subForm.is_active !== false}
                        onChange={(e) => setSubForm((p) => ({ ...p, is_active: e.target.checked }))}
                        className="toggle toggle-success toggle-xs"
                      />
                      <span className="font-semibold text-base-content">Active Rule</span>
                    </label>
                  </div>
                </>
                );
              })()}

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
                  {variants.length > 0 && (
                    <div className="space-y-1">
                      <label className="font-semibold text-base-content">Target Variant</label>
                      <select
                        value={subForm.variant_id || ""}
                        onChange={(e) => setSubForm((p) => ({ ...p, variant_id: e.target.value }))}
                        className="select select-sm select-bordered w-full rounded-xl text-xs"
                      >
                        <option value="">Shared Product Gallery (All Variants)</option>
                        {variants.map((v) => (
                          <option key={v.id} value={v.id}>
                            {v.sku || v.variant_code || `Variant #${v.id}`}
                            {v.variant_name ? ` — ${v.variant_name}` : ""}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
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
                  <label className="flex items-center gap-2 cursor-pointer pt-1">
                    <input
                      type="checkbox"
                      checked={Boolean(subForm.is_primary)}
                      onChange={(e) => setSubForm((p) => ({ ...p, is_primary: e.target.checked }))}
                      className="checkbox checkbox-xs checkbox-primary"
                    />
                    <span className="font-semibold text-base-content">Set as primary photo</span>
                  </label>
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
                  icon={subModal.mode === "edit" ? Check : Plus}
                  loading={isSubmittingSub}
                >
                  {subModal.mode === "edit" ? "Save Changes" : "Confirm & Add"}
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
            toast.error(err?.response?.data?.message || "Failed to update product.");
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

