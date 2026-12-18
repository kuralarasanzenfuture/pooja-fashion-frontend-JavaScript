import { useState, useMemo, useEffect, useRef } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import {
  ChevronLeft,
  Layers,
  ScanBarcode,
  Image as ImageIcon,
  Receipt,
  Plus,
  Edit2,
  Trash2,
  Star,
  Copy,
  Check,
  RefreshCw,
  AlertCircle,
  Upload,
  X,
  ExternalLink,
  Ruler,
  Package,
} from "lucide-react";
import { Button } from "../../../../common/components/ui/buttons/index.js";
import { useModalAnimation } from "../../../../common/hooks/useModalAnimation.js";
import { toast } from "../../../../common/components/toast/index.js";
import ImageViewerModal from "../../../../common/components/ui/ImageViewerModal.jsx";
import FormSelect from "../../products/components/FormSelect.jsx";
import { queryKeys } from "../../../../query/queryKeys.js";
import { syncVariantMedia } from "../services/variantService.js";
import { useAllSizes } from "../../sizes/hooks/useSizes.js";
import { useAllUnits } from "../../units/hooks/useUnits.js";
import { useAllTaxes } from "../../taxes/hooks/useTaxes.js";
import {
  useFullProductVariant,
  useUpdateProductVariant,
  useUpdateProductVariantStatus,
  useSetDefaultProductVariant,
  useDeleteProductVariant,
  useCreateVariantItem,
  useUpdateVariantItem,
  useUpdateVariantItemStatus,
  useDeleteVariantItem,
  useUploadVariantImage,
  useSetPrimaryVariantImage,
  useDeleteVariantImage,
  useCreateVariantTax,
  useSetPrimaryVariantTax,
  useDeleteVariantTax,
  useAutoGenerateBarcode,
} from "../hooks/useProductVariants.js";
import {
  VariantThumb,
  BarcodePreviewBadge,
  VariantFormModal,
  VariantDeleteModal,
  StockQtyBadge,
} from "../components/index.js";
import VariantPricingPanel from "../components/VariantPricingPanel.jsx";
import VariantBarcodesPanel from "../components/VariantBarcodesPanel.jsx";
import {
  formatVariantName,
  formatCurrency,
  formatStockQty,
  normalizeVariantImageUrl,
  printBarcodeTag,
} from "../utils/variantHelper.js";

const extractArray = (resp, keys = []) => {
  if (!resp) return [];
  if (Array.isArray(resp)) return resp;
  if (Array.isArray(resp.data)) return resp.data;
  for (const k of keys) {
    if (Array.isArray(resp?.[k])) return resp[k];
    if (Array.isArray(resp?.data?.[k])) return resp.data[k];
  }
  if (Array.isArray(resp?.data?.items)) return resp.data.items;
  return [];
};

/**
 * ProductVariantViewPage
 * End-to-End Variant Command Center: Variant -> Size SKUs -> Multi-Tier Pricing -> Automatic Barcodes -> Images -> GST Tax.
 */
export default function ProductVariantViewPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const pricingSectionRef = useRef(null);
  const [copiedKey, setCopiedKey] = useState(null);
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [imageViewer, setImageViewer] = useState({ isOpen: false, src: "", title: "" });

  // Size SKU Modal
  const [skuModal, setSkuModal] = useState({ open: false, mode: "add", item: null });
  const [skuForm, setSkuForm] = useState({
    size_id: "",
    unit_id: "",
    sku: "",
    track_stock: true,
    allow_negative_stock: false,
    is_default: false,
  });

  const queryClient = useQueryClient();
  const [isUpdatingVariant, setIsUpdatingVariant] = useState(false);

  // Multi-Image Upload Modal
  const [imgModalOpen, setImgModalOpen] = useState(false);
  const [imgQueue, setImgQueue] = useState([]);
  const [imgUrlInput, setImgUrlInput] = useState("");
  const [imgAltText, setImgAltText] = useState("");
  const [imgPrimary, setImgPrimary] = useState(true);
  const [isUploadingImages, setIsUploadingImages] = useState(false);
  const imgBlobUrlsRef = useRef([]);

  useEffect(() => {
    const urls = imgBlobUrlsRef.current;
    return () => {
      urls.forEach((u) => URL.revokeObjectURL(u));
    };
  }, []);

  const clearImgQueue = () => {
    imgBlobUrlsRef.current.forEach((u) => URL.revokeObjectURL(u));
    imgBlobUrlsRef.current = [];
    setImgQueue([]);
  };

  const handleCloseImgModal = () => {
    setImgModalOpen(false);
    clearImgQueue();
    setImgUrlInput("");
    setImgAltText("");
  };

  // Tax Modal
  const [taxModalOpen, setTaxModalOpen] = useState(false);
  const [taxForm, setTaxForm] = useState({ tax_id: "", is_primary: true });

  // Standardized crystal-clear unblurred modal animations (matching Categories master)
  const skuModalAnim = useModalAnimation(
    skuModal.open,
    () => setSkuModal({ open: false, mode: "add", item: null })
  );
  const imgModalAnim = useModalAnimation(imgModalOpen, handleCloseImgModal);
  const taxModalAnim = useModalAnimation(taxModalOpen, () => setTaxModalOpen(false));

  // Fetch Full Variant
  const {
    data: fullResp,
    isLoading,
    isFetching,
    isError,
    error,
    refetch,
  } = useFullProductVariant(id);

  const variant = fullResp?.data || fullResp || null;
  const items = Array.isArray(variant?.items) ? variant.items : [];
  const barcodes = Array.isArray(variant?.barcodes) ? variant.barcodes : [];
  const prices = Array.isArray(variant?.prices) ? variant.prices : [];
  const priceHistory = Array.isArray(variant?.price_history) ? variant.price_history : [];
  const images = Array.isArray(variant?.images) ? variant.images : [];
  const taxes = Array.isArray(variant?.taxes) ? variant.taxes : [];

  const companyId = variant?.company_id || undefined;
  const { data: sizesResp } = useAllSizes({ company_id: companyId, is_active: true }, { enabled: Boolean(companyId) });
  const sizesList = useMemo(() => extractArray(sizesResp, ["sizes"]), [sizesResp]);

  const { data: unitsResp } = useAllUnits({ company_id: companyId, is_active: true }, { enabled: Boolean(companyId) });
  const unitsList = useMemo(() => extractArray(unitsResp, ["units"]), [unitsResp]);

  const { data: taxesResp } = useAllTaxes({ company_id: companyId, is_active: true }, { enabled: Boolean(companyId) });
  const taxesList = useMemo(() => extractArray(taxesResp, ["taxes"]), [taxesResp]);

  // Mutations
  const updateVariantMutation = useUpdateProductVariant();
  const statusVariantMutation = useUpdateProductVariantStatus();
  const setDefaultVariantMutation = useSetDefaultProductVariant();
  const deleteVariantMutation = useDeleteProductVariant();
  const autoGenBarcodeMutation = useAutoGenerateBarcode();

  const createItemMutation = useCreateVariantItem();
  const updateItemMutation = useUpdateVariantItem();
  const statusItemMutation = useUpdateVariantItemStatus();
  const deleteItemMutation = useDeleteVariantItem();

  const uploadImgMutation = useUploadVariantImage();
  const setPrimaryImgMutation = useSetPrimaryVariantImage();
  const deleteImgMutation = useDeleteVariantImage();

  const createTaxMutation = useCreateVariantTax();
  const setPrimaryTaxMutation = useSetPrimaryVariantTax();
  const deleteTaxMutation = useDeleteVariantTax();

  const handleCopy = (val, key) => {
    navigator.clipboard?.writeText(val);
    setCopiedKey(key);
    toast.success(`Copied ${val}`);
    setTimeout(() => setCopiedKey((p) => (p === key ? null : p)), 1500);
  };

  // Primary SKU & Primary Barcode snapshots
  const primaryItem = items.find((it) => it.is_default) || items[0] || null;
  const primaryBarcode = barcodes.find((b) => b.is_primary) || barcodes[0] || null;
  const primaryImage = images.find((im) => im.is_primary) || images[0] || null;

  // Variant Header Handlers
  const handleVariantUpdate = async (payload, media) => {
    setIsUpdatingVariant(true);
    try {
      await updateVariantMutation.mutateAsync({ id: variant.id, data: payload });

      if (media?.images?.length || media?.removedImageIds?.length) {
        await syncVariantMedia({
          companyId: payload.company_id || variant.company_id,
          productId: payload.product_id || variant.product_id,
          variantId: variant.id,
          images: media.images || [],
          removedImageIds: media.removedImageIds || [],
        });
      }

      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.productVariants.all }),
        queryClient.invalidateQueries({ queryKey: queryKeys.productImages.all }),
      ]);

      toast.success("Variant updated successfully.");
      setEditOpen(false);
      refetch();
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to update variant.");
    } finally {
      setIsUpdatingVariant(false);
    }
  };

  const handleVariantDelete = async () => {
    try {
      await deleteVariantMutation.mutateAsync(variant.id);
      toast.success("Variant deleted.");
      navigate("/products/variants");
    } catch (err) {
      toast.error(err?.response?.data?.message || "Cannot delete variant with pricing history.");
    }
  };

  // SKU Handlers
  const openAddSkuModal = () => {
    setSkuForm({
      size_id: "",
      unit_id: variant?.unit_id ? String(variant.unit_id) : "",
      sku: "",
      track_stock: true,
      allow_negative_stock: false,
      is_default: items.length === 0,
    });
    setSkuModal({ open: true, mode: "add", item: null });
  };

  const openEditSkuModal = (it) => {
    setSkuForm({
      size_id: it.size_id ? String(it.size_id) : "",
      unit_id: it.unit_id ? String(it.unit_id) : "",
      sku: it.sku || "",
      track_stock: Boolean(it.track_stock),
      allow_negative_stock: Boolean(it.allow_negative_stock),
      is_default: Boolean(it.is_default),
    });
    setSkuModal({ open: true, mode: "edit", item: it });
  };

  const handleSaveSku = async (e) => {
    e.preventDefault();
    try {
      if (skuModal.mode === "edit" && skuModal.item?.id) {
        await updateItemMutation.mutateAsync({
          id: skuModal.item.id,
          data: {
            size_id: skuForm.size_id ? Number(skuForm.size_id) : null,
            unit_id: skuForm.unit_id ? Number(skuForm.unit_id) : undefined,
            sku: skuForm.sku?.trim() ? skuForm.sku.trim().toUpperCase() : undefined,
            track_stock: Boolean(skuForm.track_stock),
            allow_negative_stock: Boolean(skuForm.allow_negative_stock),
            is_default: Boolean(skuForm.is_default),
          },
        });
        toast.success("Size SKU updated.");
      } else {
        await createItemMutation.mutateAsync({
          company_id: Number(variant.company_id),
          product_id: Number(variant.product_id),
          variant_id: Number(variant.id),
          size_id: skuForm.size_id ? Number(skuForm.size_id) : null,
          unit_id: skuForm.unit_id ? Number(skuForm.unit_id) : undefined,
          sku: skuForm.sku?.trim() ? skuForm.sku.trim().toUpperCase() : undefined,
          track_stock: Boolean(skuForm.track_stock),
          allow_negative_stock: Boolean(skuForm.allow_negative_stock),
          is_default: Boolean(skuForm.is_default),
          is_active: true,
        });
        toast.success("Size SKU added with unique code.");
      }
      setSkuModal({ open: false, mode: "add", item: null });
      refetch();
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to save size SKU.");
    }
  };

  const handleDeleteSku = async (it) => {
    try {
      await deleteItemMutation.mutateAsync(it.id);
      toast.success(`Deleted SKU ${it.sku}`);
      refetch();
    } catch (err) {
      toast.error(err?.response?.data?.message || "Cannot delete SKU referenced by price records.");
    }
  };

  // Multi-Image Handlers
  const handleImgFilesAdded = (fileList) => {
    const files = Array.from(fileList || []).filter((f) => f && f.type?.startsWith("image/"));
    if (!files.length) return;
    const next = files.map((file, i) => {
      const previewUrl = URL.createObjectURL(file);
      imgBlobUrlsRef.current.push(previewUrl);
      return {
        id: `q-${Date.now()}-${i}-${Math.random().toString(36).slice(2, 6)}`,
        file,
        previewUrl,
        name: file.name,
      };
    });
    setImgQueue((prev) => [...prev, ...next]);
  };

  const handleRemoveQueuedImg = (itemId) => {
    setImgQueue((prev) => {
      const target = prev.find((x) => x.id === itemId);
      if (target?.previewUrl) {
        URL.revokeObjectURL(target.previewUrl);
        imgBlobUrlsRef.current = imgBlobUrlsRef.current.filter((u) => u !== target.previewUrl);
      }
      return prev.filter((x) => x.id !== itemId);
    });
  };

  const handleUploadImage = async (e) => {
    e.preventDefault();
    const trimmedUrl = imgUrlInput.trim();
    const uploadQueue = [
      ...imgQueue.map((q) => ({ file: q.file, image_url: "" })),
      ...(trimmedUrl ? [{ file: null, image_url: trimmedUrl }] : []),
    ];

    if (!uploadQueue.length) {
      toast.error("Please select one or more photos or enter an image URL.");
      return;
    }

    setIsUploadingImages(true);
    try {
      const shouldSetPrimary = imgPrimary || images.length === 0;
      for (let i = 0; i < uploadQueue.length; i += 1) {
        const entry = uploadQueue[i];
        await uploadImgMutation.mutateAsync({
          company_id: variant.company_id,
          product_id: variant.product_id,
          variant_id: variant.id,
          file: entry.file,
          image_url: entry.image_url,
          alt_text: imgAltText.trim() || variant.variant_name,
          display_order: images.length + i,
          is_primary: shouldSetPrimary && i === 0,
        });
      }

      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.productVariants.all }),
        queryClient.invalidateQueries({ queryKey: queryKeys.productImages.all }),
      ]);

      toast.success(
        uploadQueue.length > 1
          ? `${uploadQueue.length} variant photos uploaded.`
          : "Variant image uploaded."
      );
      handleCloseImgModal();
      refetch();
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to upload image.");
    } finally {
      setIsUploadingImages(false);
    }
  };

  // Tax Handler
  const handleLinkTax = async (e) => {
    e.preventDefault();
    if (!taxForm.tax_id) return;
    try {
      await createTaxMutation.mutateAsync({
        company_id: String(variant.company_id),
        product_id: String(variant.product_id),
        variant_id: String(variant.id),
        tax_id: String(taxForm.tax_id),
        is_primary: Boolean(taxForm.is_primary),
        is_active: true,
      });
      toast.success("Variant GST tax override linked.");
      setTaxModalOpen(false);
      setTaxForm({ tax_id: "", is_primary: true });
      refetch();
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to link tax slab.");
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-6 pb-12 animate-pulse">
        <div className="h-6 w-56 bg-base-300 rounded-lg" />
        <div className="h-48 w-full bg-base-200 rounded-3xl border border-base-300" />
        <div className="h-80 w-full bg-base-200 rounded-3xl border border-base-300" />
      </div>
    );
  }

  if (isError || !variant) {
    return (
      <div className="space-y-6 pb-12">
        <Link
          to="/products/variants"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline"
        >
          <ChevronLeft className="w-4 h-4" />
          <span>Back to Product Variants</span>
        </Link>
        <div className="p-10 rounded-3xl border border-rose-500/20 bg-rose-500/5 text-center">
          <AlertCircle className="w-10 h-10 text-rose-500 mx-auto mb-2" />
          <h2 className="text-base font-bold text-base-content">Variant Not Found</h2>
          <p className="text-xs text-base-content/60 mt-1">
            {error?.response?.data?.message || "The requested product variant could not be found."}
          </p>
          <div className="mt-4">
            <Button variant="outline" size="sm" onClick={() => navigate("/products/variants")}>
              Return to Variants List
            </Button>
          </div>
        </div>
      </div>
    );
  }

  const variantName = formatVariantName(variant.variant_name || variant.sku || `Variant #${variant.id}`);
  const productName = variant.product?.name || variant.product_name || `Product #${variant.product_id}`;
  const productCode = variant.product?.code || variant.product_code || "";
  const colorName = variant.color?.name || variant.color_name || "";
  const colorHex = variant.color?.hex_code || variant.color_hex_code || null;
  const materialName = variant.material?.name || variant.material_name || "";

  const activeTierCount = new Set(
    prices.filter((p) => p.is_active !== false).map((p) => p.price_type)
  ).size;
  const primaryTax = taxes.find((t) => t.is_primary) || taxes[0] || null;
  const discountPct =
    variant.active_mrp &&
    variant.active_retail_price != null &&
    Number(variant.active_mrp) > Number(variant.active_retail_price)
      ? Math.round(
          ((Number(variant.active_mrp) - Number(variant.active_retail_price)) /
            Number(variant.active_mrp)) *
            100
        )
      : null;

  return (
    <div className="space-y-6 pb-14">
      {/* Breadcrumb Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs text-base-content/60">
          <Link
            to="/products/variants"
            className="inline-flex items-center gap-1 font-semibold text-primary hover:underline"
          >
            <ChevronLeft className="w-4 h-4" />
            <span>Variants Master</span>
          </Link>
          <span>/</span>
          <Link
            to={`/products/${variant.product_id}`}
            className="hover:text-primary font-medium truncate max-w-[180px]"
          >
            {productName}
          </Link>
          <span>/</span>
          <span className="font-bold text-base-content truncate max-w-[200px]">{variantName}</span>
        </div>

        <div className="flex items-center gap-2">
          <div className="tooltip tooltip-bottom" data-tip="Refresh Variant Details">
            <button
              type="button"
              onClick={() => refetch()}
              disabled={isFetching}
              className="p-2 rounded-full border border-base-300 bg-base-100 hover:bg-base-200 text-base-content/60 hover:text-primary cursor-pointer"
            >
              <RefreshCw className={`w-4 h-4 ${isFetching ? "animate-spin text-primary" : ""}`} />
            </button>
          </div>
          <Button
            variant="outline"
            size="sm"
            icon={Edit2}
            onClick={() => setEditOpen(true)}
          >
            Edit Variant
          </Button>
          <Button
            variant="clip-four"
            size="sm"
            icon={Trash2}
            onClick={() => setDeleteOpen(true)}
          >
            Delete
          </Button>
        </div>
      </div>

      {/* HERO COMMAND CARD */}
      <div className="rounded-3xl border border-base-300 bg-base-100 p-5 sm:p-6 shadow-2xs grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        {/* Left Identity */}
        <div className="lg:col-span-8 flex flex-col sm:flex-row items-start sm:items-center gap-5">
          <VariantThumb
            url={primaryImage?.image_url || variant.default_image}
            name={variantName}
            colorHex={colorHex}
            imagesCount={images.length}
            size="xl"
            onImageClick={(img) => setImageViewer({ isOpen: true, ...img })}
          />

          <div className="space-y-2 min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl sm:text-2xl font-black text-base-content truncate">
                {variantName}
              </h1>
              {variant.is_default ? (
                <div
                  className="tooltip tooltip-top"
                  data-tip="Default colorway selected for quick billing"
                >
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/25">
                    <Star className="w-3 h-3 fill-current" />
                    Default Variant
                  </span>
                </div>
              ) : (
                <div
                  className="tooltip tooltip-top"
                  data-tip="Set as default colorway for this product"
                >
                  <button
                    type="button"
                    onClick={async () => {
                      await setDefaultVariantMutation.mutateAsync(variant.id);
                      toast.success("Set as default variant.");
                      refetch();
                    }}
                    className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-base-200 hover:bg-amber-500/15 text-base-content/70 hover:text-amber-700 border border-base-300 cursor-pointer"
                  >
                    Set as Default
                  </button>
                </div>
              )}
              <div
                className="tooltip tooltip-top"
                data-tip={variant.is_active ? "Click to deactivate in POS" : "Click to activate in POS"}
              >
                <button
                  type="button"
                  onClick={async () => {
                    await statusVariantMutation.mutateAsync({
                      id: variant.id,
                      is_active: !variant.is_active,
                    });
                    toast.success(`Variant ${!variant.is_active ? "activated" : "deactivated"}.`);
                    refetch();
                  }}
                  className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border cursor-pointer ${
                    variant.is_active
                      ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/25"
                      : "bg-rose-500/10 text-rose-600 border-rose-500/25"
                  }`}
                >
                  {variant.is_active ? "Active in POS" : "Inactive"}
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs text-base-content/70">
              <Link
                to={`/products/${variant.product_id}`}
                className="inline-flex items-center gap-1 font-semibold text-primary hover:underline"
              >
                <Package className="w-3.5 h-3.5" />
                <span>{productName}</span>
                {productCode && <span className="font-mono text-[11px]">({productCode})</span>}
                <ExternalLink className="w-3 h-3" />
              </Link>
              <span>•</span>
              <span className="font-mono font-bold text-base-content">
                SKU: {primaryItem?.sku || variant.sku || variant.variant_code}
              </span>
              {colorName && (
                <>
                  <span>•</span>
                  <span className="inline-flex items-center gap-1 font-semibold">
                    {colorHex && (
                      <span
                        className="w-3 h-3 rounded-full border border-base-300"
                        style={{ backgroundColor: colorHex }}
                      />
                    )}
                    {colorName}
                  </span>
                </>
              )}
              {materialName && (
                <>
                  <span>•</span>
                  <span>{materialName}</span>
                </>
              )}
            </div>

            {/* Summary KPI Chips */}
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <div className="px-3 py-1.5 rounded-xl bg-base-200/70 border border-base-300 text-xs flex items-center gap-1.5">
                <span className="text-base-content/55">Retail:</span>
                <span className="font-mono font-extrabold text-primary">
                  {formatCurrency(variant.active_retail_price)}
                </span>
                {discountPct > 0 && (
                  <span className="text-[10px] font-bold text-emerald-600 bg-emerald-500/10 px-1.5 py-0.5 rounded">
                    -{discountPct}%
                  </span>
                )}
              </div>
              <div className="px-3 py-1.5 rounded-xl bg-base-200/70 border border-base-300 text-xs">
                <span className="text-base-content/55 mr-1">MRP:</span>
                <span className="font-mono font-bold">{formatCurrency(variant.active_mrp)}</span>
              </div>
              <div className="px-3 py-1.5 rounded-xl bg-base-200/70 border border-base-300 text-xs flex items-center gap-1.5">
                <span className="text-base-content/55">Stock:</span>
                <StockQtyBadge item={variant} showSubline={false} />
              </div>
              <div className="px-3 py-1.5 rounded-xl bg-base-200/70 border border-base-300 text-xs">
                <span className="text-base-content/55 mr-1">SKUs:</span>
                <span className="font-bold">{items.length}</span>
              </div>
              <div className="px-3 py-1.5 rounded-xl bg-base-200/70 border border-base-300 text-xs">
                <span className="text-base-content/55 mr-1">Tiers:</span>
                <span className="font-bold">{activeTierCount || prices.length}</span>
              </div>
              <div className="px-3 py-1.5 rounded-xl bg-base-200/70 border border-base-300 text-xs">
                <span className="text-base-content/55 mr-1">Barcode:</span>
                <span className={`font-bold ${primaryBarcode ? "text-emerald-600" : "text-base-content/60"}`}>
                  {primaryBarcode ? "1 Assigned" : "Missing"}
                </span>
              </div>
              <div className="px-3 py-1.5 rounded-xl bg-base-200/70 border border-base-300 text-xs">
                <span className="text-base-content/55 mr-1">GST:</span>
                <span className="font-bold text-primary">
                  {primaryTax?.rate != null ? `${primaryTax.rate}%` : "Product Default"}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Right Primary Barcode Card */}
        <div className="lg:col-span-4">
          {primaryBarcode ? (
            <BarcodePreviewBadge
              barcode={primaryBarcode.barcode}
              barcodeType={primaryBarcode.barcode_type}
              isPrimary
              copiedKey={copiedKey}
              copyId="hero-bc"
              onCopy={handleCopy}
              onPrint={() =>
                printBarcodeTag({
                  barcode: primaryBarcode.barcode,
                  barcodeType: primaryBarcode.barcode_type,
                  sku: primaryItem?.sku || variant.sku,
                  productName,
                  variantName,
                  sizeName: primaryItem?.size?.name || "",
                  mrp: variant.active_mrp,
                  sellingPrice: variant.active_retail_price,
                })
              }
              size="lg"
            />
          ) : (
            <div className="p-4 rounded-2xl border border-dashed border-base-300 bg-base-200/35 text-center space-y-2">
              <p className="text-xs font-bold text-base-content/70">No primary POS barcode yet</p>
              <Button
                variant="primary"
                size="sm"
                icon={ScanBarcode}
                loading={autoGenBarcodeMutation.isPending}
                onClick={async () => {
                  const res = await autoGenBarcodeMutation.mutateAsync({
                    company_id: Number(variant.company_id),
                    product_id: Number(variant.product_id),
                    variant_id: Number(variant.id),
                    is_primary: true,
                  });
                  toast.success(`Generated GS1 barcode ${res?.data?.barcode || ""}`);
                  refetch();
                }}
              >
                Generate GS1 Barcode
              </Button>
            </div>
          )}
        </div>
      </div>

      {/* UNIFIED SINGLE-PAGE SECTIONS (NO TABS) */}
      <div className="space-y-6">
        {/* SECTION 1: SIZE & UNIT SKUS */}
        <section className="rounded-3xl border border-base-300 bg-base-100 p-5 sm:p-6 shadow-2xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-extrabold text-base-content flex items-center gap-2">
                <Ruler className="w-4 h-4 text-primary" />
                <span>Sellable Size & Unit SKUs ({items.length})</span>
              </h3>
              <p className="text-xs text-base-content/60">
                Each size creates an individually priceable, stock-tracked SKU under this color/style variant.
              </p>
            </div>
            <Button variant="clip-six" size="sm" icon={Plus} onClick={openAddSkuModal}>
              Add Size SKU
            </Button>
          </div>

          {items.length === 0 ? (
            <div className="p-10 text-center rounded-2xl border border-base-300 bg-base-200/30">
              <Layers className="w-8 h-8 text-base-content/30 mx-auto mb-2" />
              <h4 className="text-sm font-bold text-base-content">No SKU items configured</h4>
              <p className="text-xs text-base-content/60 mt-1">
                Add a Size or Standard SKU so pricing and stock tracking can bind to it.
              </p>
            </div>
          ) : (
            <div className="rounded-2xl border border-base-300 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-base-200/60 font-semibold text-base-content/70 border-b border-base-300">
                  <tr>
                    <th className="py-3 px-4">SKU Code</th>
                    <th className="py-3 px-4">Size</th>
                    <th className="py-3 px-4">Unit</th>
                    <th className="py-3 px-4">Active Retail / MRP</th>
                    <th className="py-3 px-4">Inventory Policy</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-base-200">
                  {items.map((it) => {
                    const matchedRetailPrice =
                      prices.find(
                        (p) =>
                          p.price_type === "RETAIL" &&
                          p.is_active !== false &&
                          Number(p.variant_item_id) === Number(it.id)
                      ) ||
                      prices.find(
                        (p) =>
                          p.price_type === "RETAIL" &&
                          p.is_active !== false &&
                          !p.variant_item_id
                      ) ||
                      (items.length === 1
                        ? prices.find((p) => p.price_type === "RETAIL" && p.is_active !== false)
                        : null);
                    const displaySell =
                      it.active_selling_price ??
                      matchedRetailPrice?.selling_price ??
                      (items.length === 1 ? variant.active_retail_price : null);
                    const displayMrp =
                      it.active_mrp ??
                      matchedRetailPrice?.mrp ??
                      (items.length === 1 ? variant.active_mrp : null);

                    return (
                      <tr key={it.id} className="hover:bg-base-200/40">
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-1.5">
                            <span className="font-mono font-bold text-primary">{it.sku}</span>
                            {it.is_default && (
                              <span className="px-1.5 py-0.5 rounded-full text-[9px] font-bold bg-amber-500/15 text-amber-700 border border-amber-500/25">
                                Default
                              </span>
                            )}
                            <div
                              className="tooltip tooltip-top"
                              data-tip={copiedKey === `item-${it.id}` ? "SKU copied!" : "Copy Size SKU"}
                            >
                              <button
                                type="button"
                                onClick={() => handleCopy(it.sku, `item-${it.id}`)}
                                className="p-1 text-base-content/35 hover:text-primary cursor-pointer"
                              >
                                {copiedKey === `item-${it.id}` ? (
                                  <Check className="w-3 h-3 text-emerald-500" />
                                ) : (
                                  <Copy className="w-3 h-3" />
                                )}
                              </button>
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-4 font-bold">
                          {it.size ? `${it.size.name} (${it.size.code})` : "Standard"}
                          {it.size_group?.name && (
                            <span className="block text-[10px] font-normal text-base-content/50">
                              {it.size_group.name}
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-base-content/80">
                          {it.unit ? `${it.unit.name} (${it.unit.code})` : "—"}
                        </td>
                        <td className="py-3 px-4 font-mono">
                          {displaySell != null ? (
                            <div>
                              <span className="font-bold text-base-content">
                                {formatCurrency(displaySell)}
                              </span>
                              {displayMrp != null && (
                                <span className="block text-[10px] text-base-content/50">
                                  MRP {formatCurrency(displayMrp, "INR", false)}
                                </span>
                              )}
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() =>
                                pricingSectionRef.current?.scrollIntoView({
                                  behavior: "smooth",
                                  block: "start",
                                })
                              }
                              className="text-[11px] font-bold text-primary hover:underline cursor-pointer"
                            >
                              + Set Price
                            </button>
                          )}
                        </td>
                        <td className="py-3 px-4">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              it.track_stock
                                ? "bg-emerald-500/10 text-emerald-700"
                                : "bg-base-200 text-base-content/60"
                            }`}
                          >
                            {it.track_stock ? "Stock Tracked" : "Untracked"}
                          </span>
                          {it.allow_negative_stock && (
                            <span className="ml-1 text-[10px] text-amber-600 font-semibold">
                              • Neg OK
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-4">
                          <div
                            className="tooltip tooltip-top"
                            data-tip={it.is_active ? "Click to deactivate SKU" : "Click to activate SKU"}
                          >
                            <button
                              type="button"
                              onClick={async () => {
                                await statusItemMutation.mutateAsync({
                                  id: it.id,
                                  is_active: !it.is_active,
                                });
                                toast.success(`SKU ${!it.is_active ? "activated" : "deactivated"}.`);
                                refetch();
                              }}
                              className={`px-2 py-0.5 rounded-full text-[10px] font-bold border cursor-pointer ${
                                it.is_active
                                  ? "bg-emerald-500/10 text-emerald-700 border-emerald-500/25"
                                  : "bg-rose-500/10 text-rose-600 border-rose-500/25"
                              }`}
                            >
                              {it.is_active ? "Active" : "Inactive"}
                            </button>
                          </div>
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-0.5">
                            <div className="tooltip tooltip-left" data-tip="Edit Size SKU">
                              <button
                                type="button"
                                onClick={() => openEditSkuModal(it)}
                                className="p-1.5 rounded-lg text-base-content/50 hover:text-amber-600 hover:bg-amber-500/10 cursor-pointer"
                              >
                                <Edit2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                            <div
                              className="tooltip tooltip-left tooltip-error"
                              data-tip="Delete Size SKU"
                            >
                              <button
                                type="button"
                                onClick={() => handleDeleteSku(it)}
                                className="p-1.5 rounded-lg text-base-content/50 hover:text-rose-600 hover:bg-rose-500/10 cursor-pointer"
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
        </section>

        {/* SECTION 2: MULTI-TIER PRICING & CHANGING HISTORY */}
        <section
          ref={pricingSectionRef}
          id="variant-pricing-section"
          className="rounded-3xl border border-base-300 bg-base-100 p-5 sm:p-6 shadow-2xs"
        >
          <VariantPricingPanel
            variant={variant}
            items={items}
            prices={prices}
            priceHistory={priceHistory}
            onRefresh={refetch}
          />
        </section>

        {/* SECTION 3: SINGLE BARCODE & LIVE POS CHECKOUT SCAN */}
        <section className="rounded-3xl border border-base-300 bg-base-100 p-5 sm:p-6 shadow-2xs">
          <VariantBarcodesPanel
            variant={variant}
            barcodes={barcodes}
            onRefresh={refetch}
          />
        </section>

        {/* SECTION 4: PHOTO GALLERY & GST TAX OVERRIDES */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          {/* VARIANT PHOTO GALLERY */}
          <section className="xl:col-span-7 rounded-3xl border border-base-300 bg-base-100 p-5 sm:p-6 shadow-2xs space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-extrabold text-base-content flex items-center gap-2">
                  <ImageIcon className="w-4 h-4 text-primary" />
                  <span>Variant Photos ({images.length})</span>
                </h3>
                <p className="text-xs text-base-content/60">
                  Colorway-specific photos shown when selecting this variant in catalog and POS.
                </p>
              </div>
              <Button variant="clip-six" size="sm" icon={Upload} onClick={() => setImgModalOpen(true)}>
                Upload Photos
              </Button>
            </div>

            {images.length === 0 ? (
              <div className="p-12 text-center rounded-2xl border border-base-300 bg-base-200/30">
                <ImageIcon className="w-8 h-8 text-base-content/30 mx-auto mb-2" />
                <h4 className="text-sm font-bold text-base-content">No variant photos uploaded</h4>
                <p className="text-xs text-base-content/60 mt-1">
                  Falls back to parent product catalog photo until a colorway photo is added.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                {images.map((im) => {
                  const src = normalizeVariantImageUrl(im.image_url);
                  return (
                    <div
                      key={im.id}
                      className={`rounded-2xl border overflow-hidden bg-base-200/40 flex flex-col ${
                        im.is_primary ? "border-primary/40 ring-1 ring-primary/20" : "border-base-300"
                      }`}
                    >
                      <div
                        className="tooltip tooltip-top block w-full"
                        data-tip="Inspect full-size photo"
                      >
                        <div
                          className="aspect-square bg-base-200 cursor-pointer relative group overflow-hidden"
                          onClick={() =>
                            setImageViewer({
                              isOpen: true,
                              src,
                              title: im.alt_text || variantName,
                            })
                          }
                        >
                          <img
                            src={src}
                            alt={im.alt_text || variantName}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                          />
                          {im.is_primary && (
                            <span className="absolute top-2 left-2 px-2 py-0.5 rounded-full text-[10px] font-bold bg-primary text-primary-content shadow">
                              Primary Cover
                            </span>
                          )}
                        </div>
                      </div>
                      <div className="p-2.5 flex items-center justify-between gap-2 text-xs">
                        {!im.is_primary ? (
                          <div
                            className="tooltip tooltip-top"
                            data-tip="Promote to colorway cover photo"
                          >
                            <button
                              type="button"
                              onClick={async () => {
                                await setPrimaryImgMutation.mutateAsync(im.id);
                                toast.success("Set as variant primary photo.");
                                refetch();
                              }}
                              className="text-[11px] font-bold text-primary hover:underline cursor-pointer"
                            >
                              Set Primary
                            </button>
                          </div>
                        ) : (
                          <span className="text-[11px] font-semibold text-base-content/50">Active</span>
                        )}
                        <div className="tooltip tooltip-top tooltip-error" data-tip="Delete Photo">
                          <button
                            type="button"
                            onClick={async () => {
                              await deleteImgMutation.mutateAsync(im.id);
                              toast.success("Photo removed.");
                              refetch();
                            }}
                            className="p-1 text-base-content/45 hover:text-rose-600 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* GST TAX OVERRIDES */}
          <section className="xl:col-span-5 rounded-3xl border border-base-300 bg-base-100 p-5 sm:p-6 shadow-2xs space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-extrabold text-base-content flex items-center gap-2">
                  <Receipt className="w-4 h-4 text-primary" />
                  <span>GST Tax Overrides ({taxes.length})</span>
                </h3>
                <p className="text-xs text-base-content/60">
                  Overrides parent product GST slab only when set here.
                </p>
              </div>
              <Button variant="clip-six" size="sm" icon={Plus} onClick={() => setTaxModalOpen(true)}>
                Link Tax
              </Button>
            </div>

            {taxes.length === 0 ? (
              <div className="p-10 text-center rounded-2xl border border-base-300 bg-base-200/30">
                <Receipt className="w-8 h-8 text-base-content/30 mx-auto mb-2" />
                <h4 className="text-sm font-bold text-base-content">Inherits Parent Product Tax</h4>
                <p className="text-xs text-base-content/60 mt-1">
                  Link a specific GST slab only if this variant has a different rate (e.g. silk threshold).
                </p>
              </div>
            ) : (
              <div className="rounded-2xl border border-base-300 overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-base-200/60 font-semibold text-base-content/70 border-b border-base-300">
                    <tr>
                      <th className="py-3 px-3">Tax Slab</th>
                      <th className="py-3 px-3">Rate %</th>
                      <th className="py-3 px-3">Primary</th>
                      <th className="py-3 px-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-base-200">
                    {taxes.map((t) => (
                      <tr key={t.id} className="hover:bg-base-200/40">
                        <td className="py-3 px-3 font-bold">
                          <span>{t.tax_name || t.tax?.name || `Tax #${t.tax_id}`}</span>
                          {t.cgst_rate != null && (
                            <span className="block text-[10px] font-normal text-base-content/55">
                              {t.cgst_rate}% CGST + {t.sgst_rate}% SGST
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-3 font-mono font-bold text-primary">
                          {t.rate != null ? `${t.rate}%` : "—"}
                        </td>
                        <td className="py-3 px-3">
                          {t.is_primary ? (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-primary/10 text-primary">
                              Primary
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={async () => {
                                await setPrimaryTaxMutation.mutateAsync(t.id);
                                toast.success("Primary tax updated.");
                                refetch();
                              }}
                              className="text-[11px] font-bold text-primary hover:underline cursor-pointer"
                            >
                              Make Primary
                            </button>
                          )}
                        </td>
                        <td className="py-3 px-3 text-right">
                          <div className="tooltip tooltip-left tooltip-error" data-tip="Remove Tax Override">
                            <button
                              type="button"
                              onClick={async () => {
                                await deleteTaxMutation.mutateAsync(t.id);
                                toast.success("Tax override removed.");
                                refetch();
                              }}
                              className="p-1.5 rounded-lg text-base-content/45 hover:text-rose-600 hover:bg-rose-500/10 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>

        {/* SECTION: STORE & WAREHOUSE STOCK BALANCES */}
        <section className="rounded-3xl border border-base-300 bg-base-100 p-5 sm:p-6 shadow-2xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-extrabold text-base-content flex items-center gap-2">
                <Package className="w-4 h-4 text-primary" />
                <span>
                  Stock Balances by Location (
                  {Array.isArray(variant.stock_balances) ? variant.stock_balances.length : 0})
                </span>
              </h3>
              <p className="text-xs text-base-content/60">
                Live showroom floor, warehouse, and quarantine inventory counts synced from Stock Management.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="xs"
                onClick={() => navigate(`/stock?product_id=${variant.product_id}`)}
              >
                Open Stock Ledger
              </Button>
            </div>
          </div>

          {!Array.isArray(variant.stock_balances) || variant.stock_balances.length === 0 ? (
            <div className="p-8 text-center rounded-2xl border border-base-300 bg-base-200/30">
              <Package className="w-7 h-7 text-base-content/30 mx-auto mb-2" />
              <p className="text-sm font-bold text-base-content">No Stock Recorded Yet (0 Available)</p>
              <p className="text-xs text-base-content/60 mt-1">
                Receive goods via Purchase GRN or Stock In to record showroom/godown quantities.
              </p>
            </div>
          ) : (
            <div className="rounded-2xl border border-base-300 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-base-200/60 border-b border-base-300 text-[11px] font-bold uppercase text-base-content/60">
                  <tr>
                    <th className="py-3 px-4">Location &amp; Branch</th>
                    <th className="py-3 px-4">Store Type</th>
                    <th className="py-3 px-4 text-right">On Hand</th>
                    <th className="py-3 px-4 text-right">Reserved</th>
                    <th className="py-3 px-4 text-right">Available</th>
                    <th className="py-3 px-4 text-right">Avg Cost</th>
                    <th className="py-3 px-4 text-right">Stock Value</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-base-200">
                  {variant.stock_balances.map((sb) => (
                    <tr key={sb.id} className="hover:bg-base-200/35">
                      <td className="py-3 px-4">
                        <div className="font-bold text-base-content flex items-center gap-1.5">
                          <span>{sb.location_name || `Location #${sb.stock_location_id}`}</span>
                          {sb.is_default_location && (
                            <span className="px-1.5 py-0.2 rounded bg-primary/10 text-primary text-[9px] font-bold">
                              Primary
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-base-content/55 font-mono">
                          {sb.location_code}
                          {sb.branch_name ? ` · ${sb.branch_name}` : ""}
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`px-2 py-0.5 rounded-md text-[10px] font-bold uppercase border ${
                            sb.location_type === "damaged" || sb.location_type === "quarantine"
                              ? "bg-warning/15 text-warning border-warning/30"
                              : "bg-primary/12 text-primary border-primary/25"
                          }`}
                        >
                          {sb.location_type || "shop"}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-semibold tabular-nums">
                        {formatStockQty(sb.quantity_on_hand)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-warning font-semibold tabular-nums">
                        {formatStockQty(sb.quantity_reserved)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-black text-primary tabular-nums">
                        {formatStockQty(sb.available_quantity)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums">
                        {formatCurrency(sb.average_cost)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-bold tabular-nums">
                        {formatCurrency(Number(sb.quantity_on_hand || 0) * Number(sb.average_cost || 0))}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>

      {/* Add / Edit Size SKU Modal */}
      {skuModalAnim.isRendered && (
        <div
          className={skuModalAnim.backdropClasses}
          onClick={skuModalAnim.handleClose}
          role="dialog"
          aria-modal="true"
        >
          <div
            className={`w-full max-w-md rounded-3xl bg-base-100 border border-base-300 shadow-2xl overflow-hidden ${skuModalAnim.cardClasses}`}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-base-200 flex items-center justify-between">
              <h3 className="text-base font-extrabold text-base-content">
                {skuModal.mode === "edit" ? "Update Size SKU" : "Add Size / Unit SKU"}
              </h3>
              <div className="tooltip tooltip-left" data-tip="Close">
                <button
                  type="button"
                  onClick={skuModalAnim.handleClose}
                  className="p-1.5 text-base-content/40 hover:text-base-content cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <form onSubmit={handleSaveSku} className="p-6 space-y-4">
              <FormSelect
                label="Size (optional)"
                value={skuForm.size_id}
                options={[
                  { value: "", label: "— Free Size / Standard —" },
                  ...sizesList.map((s) => {
                    const sName = s.sizeName || s.size_name || s.name || `Size #${s.id}`;
                    const sCode = s.sizeCode || s.size_code || s.code || "";
                    return {
                      value: String(s.id),
                      label: sCode ? `${sName} (${sCode})` : sName,
                      sub: sCode,
                    };
                  }),
                ]}
                onChange={(val) => setSkuForm((p) => ({ ...p, size_id: val }))}
                searchable
              />

              <FormSelect
                label="Unit"
                value={skuForm.unit_id}
                options={[
                  { value: "", label: "— Inherit Product Default —" },
                  ...unitsList.map((u) => {
                    const uName = u.unitName || u.unit_name || u.name || `Unit #${u.id}`;
                    const uCode = u.unitCode || u.unit_code || u.code || "";
                    const uSym = u.unitSymbol || u.unit_symbol || u.symbol || uCode;
                    return {
                      value: String(u.id),
                      label: uSym ? `${uName} (${uSym})` : uName,
                      sub: uCode,
                    };
                  }),
                ]}
                onChange={(val) => setSkuForm((p) => ({ ...p, unit_id: val }))}
                searchable
              />

              <div className="space-y-1">
                <label className="text-xs font-bold text-base-content/75">
                  SKU Code (optional — auto-generated if empty)
                </label>
                <input
                  type="text"
                  value={skuForm.sku}
                  onChange={(e) => setSkuForm((p) => ({ ...p, sku: e.target.value.toUpperCase() }))}
                  placeholder="Leave blank to auto-generate unique SKU"
                  className="w-full px-3.5 py-2 text-xs rounded-xl bg-base-200/50 border border-base-300 font-mono focus:outline-none focus:border-primary"
                />
              </div>

              <div className="space-y-2 text-xs font-semibold">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={skuForm.track_stock}
                    onChange={(e) => setSkuForm((p) => ({ ...p, track_stock: e.target.checked }))}
                    className="checkbox checkbox-primary checkbox-xs"
                  />
                  <span>Track real-time inventory quantity</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={skuForm.allow_negative_stock}
                    onChange={(e) =>
                      setSkuForm((p) => ({ ...p, allow_negative_stock: e.target.checked }))
                    }
                    className="checkbox checkbox-primary checkbox-xs"
                  />
                  <span>Allow negative stock during billing</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={skuForm.is_default}
                    onChange={(e) => setSkuForm((p) => ({ ...p, is_default: e.target.checked }))}
                    className="checkbox checkbox-primary checkbox-xs"
                  />
                  <span>Default SKU for this variant</span>
                </label>
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={skuModalAnim.handleClose}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="clip-six"
                  size="sm"
                  loading={createItemMutation.isPending || updateItemMutation.isPending}
                >
                  Save SKU
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Upload Multi-Photo Modal */}
      {imgModalAnim.isRendered && (
        <div
          className={imgModalAnim.backdropClasses}
          onClick={imgModalAnim.handleClose}
          role="dialog"
          aria-modal="true"
        >
          <div
            className={`w-full max-w-lg rounded-3xl bg-base-100 border border-base-300 shadow-2xl overflow-hidden ${imgModalAnim.cardClasses}`}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-base-200 flex items-center justify-between">
              <div>
                <h3 className="text-base font-extrabold text-base-content">Upload Variant Photos</h3>
                <p className="text-[11px] text-base-content/55">
                  Select multiple gallery angles or provide a hosted photo URL.
                </p>
              </div>
              <div className="tooltip tooltip-left" data-tip="Close">
                <button
                  type="button"
                  onClick={imgModalAnim.handleClose}
                  className="p-1.5 text-base-content/40 hover:text-base-content cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            <form onSubmit={handleUploadImage} className="p-6 space-y-4">
              <div className="space-y-2">
                <label className="text-xs font-bold text-base-content/75">
                  Choose Photo Files (Multiple Supported)
                </label>
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={(e) => {
                    handleImgFilesAdded(e.target.files);
                    e.target.value = "";
                  }}
                  className="file-input file-input-sm file-input-bordered w-full rounded-xl text-xs"
                />
                {imgQueue.length > 0 && (
                  <div className="grid grid-cols-4 gap-2 pt-1">
                    {imgQueue.map((item, idx) => (
                      <div
                        key={item.id}
                        className="relative group aspect-square rounded-xl overflow-hidden border border-base-300 bg-base-200"
                      >
                        <img
                          src={item.previewUrl}
                          alt={item.name}
                          className="w-full h-full object-cover"
                        />
                        {idx === 0 && (imgPrimary || images.length === 0) && (
                          <span className="absolute bottom-1 left-1 px-1.5 py-0.5 rounded text-[9px] font-bold bg-primary text-primary-content">
                            Cover
                          </span>
                        )}
                        <div className="absolute top-1 right-1">
                          <div
                            className="tooltip tooltip-left tooltip-error"
                            data-tip="Remove from batch"
                          >
                            <button
                              type="button"
                              onClick={() => handleRemoveQueuedImg(item.id)}
                              className="w-5 h-5 rounded-full bg-black/65 hover:bg-rose-600 text-white flex items-center justify-center cursor-pointer"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
              <div className="space-y-1">
                <label className="text-xs font-bold text-base-content/75">Or Image URL</label>
                <input
                  type="text"
                  value={imgUrlInput}
                  onChange={(e) => setImgUrlInput(e.target.value)}
                  placeholder="https://..."
                  className="w-full px-3.5 py-2 text-xs rounded-xl bg-base-200/50 border border-base-300 focus:outline-none focus:border-primary"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-bold text-base-content/75">Alt Label</label>
                <input
                  type="text"
                  value={imgAltText}
                  onChange={(e) => setImgAltText(e.target.value)}
                  placeholder={variantName}
                  className="w-full px-3.5 py-2 text-xs rounded-xl bg-base-200/50 border border-base-300 focus:outline-none focus:border-primary"
                />
              </div>
              <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
                <input
                  type="checkbox"
                  checked={imgPrimary}
                  onChange={(e) => setImgPrimary(e.target.checked)}
                  className="checkbox checkbox-primary checkbox-xs"
                />
                <span>Set first uploaded photo as Primary Colorway Photo</span>
              </label>

              <div className="pt-2 flex justify-end gap-2">
                <Button variant="ghost" size="sm" onClick={imgModalAnim.handleClose}>
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="clip-six"
                  size="sm"
                  loading={isUploadingImages || uploadImgMutation.isPending}
                >
                  Save{" "}
                  {imgQueue.length + (imgUrlInput.trim() ? 1 : 0) > 1
                    ? `${imgQueue.length + (imgUrlInput.trim() ? 1 : 0)} Photos`
                    : "Photo"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Link GST Tax Modal */}
      {taxModalAnim.isRendered && (
        <div
          className={taxModalAnim.backdropClasses}
          onClick={taxModalAnim.handleClose}
          role="dialog"
          aria-modal="true"
        >
          <div
            className={`w-full max-w-md rounded-3xl bg-base-100 border border-base-300 shadow-2xl overflow-hidden ${taxModalAnim.cardClasses}`}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-base-200 flex items-center justify-between">
              <h3 className="text-base font-extrabold text-base-content">Link Variant GST Tax Override</h3>
              <div className="tooltip tooltip-left" data-tip="Close">
                <button
                  type="button"
                  onClick={taxModalAnim.handleClose}
                  className="p-1.5 text-base-content/40 hover:text-base-content cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            <form onSubmit={handleLinkTax} className="p-6 space-y-4">
              <FormSelect
                label="GST Tax Slab *"
                value={taxForm.tax_id}
                options={taxesList.map((t) => ({
                  value: String(t.id),
                  label: `${t.tax_name || t.taxName || t.name || `Tax #${t.id}`} (${t.rate ?? t.taxRate ?? 0}%)`,
                  sub: t.tax_code || t.taxCode || t.code || "",
                }))}
                onChange={(val) => setTaxForm((p) => ({ ...p, tax_id: val }))}
                searchable
              />
              <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
                <input
                  type="checkbox"
                  checked={taxForm.is_primary}
                  onChange={(e) => setTaxForm((p) => ({ ...p, is_primary: e.target.checked }))}
                  className="checkbox checkbox-primary checkbox-xs"
                />
                <span>Primary GST rule for this variant</span>
              </label>
              <div className="pt-2 flex justify-end gap-2">
                <Button variant="ghost" size="sm" onClick={taxModalAnim.handleClose}>
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="clip-six"
                  size="sm"
                  loading={createTaxMutation.isPending}
                >
                  Link Tax Slab
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit & Delete Variant Modals */}
      <VariantFormModal
        isOpen={editOpen}
        mode="edit"
        initialData={variant}
        onClose={() => setEditOpen(false)}
        onSubmit={handleVariantUpdate}
        isSaving={isUpdatingVariant || updateVariantMutation.isPending}
      />

      <VariantDeleteModal
        isOpen={deleteOpen}
        variant={variant}
        onClose={() => setDeleteOpen(false)}
        onConfirm={handleVariantDelete}
        isDeleting={deleteVariantMutation.isPending}
      />

      <ImageViewerModal
        isOpen={imageViewer.isOpen}
        src={imageViewer.src}
        title={imageViewer.title}
        onClose={() => setImageViewer({ isOpen: false, src: "", title: "" })}
      />
    </div>
  );
}
