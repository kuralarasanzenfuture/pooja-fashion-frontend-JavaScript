import React, { useState, useEffect, useMemo, useRef } from "react";
import { useSelector } from "react-redux";
import {
  X,
  Layers,
  Palette,
  DollarSign,
  ScanBarcode,
  Sparkles,
  Check,
  Package,
  Image as ImageIcon,
  Upload,
  Link as LinkIcon,
  Plus,
  Trash2,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { Button } from "../../../../common/components/ui/buttons/index.js";
import { useModalAnimation } from "../../../../common/hooks/useModalAnimation.js";
import FormSelect from "../../products/components/FormSelect.jsx";
import { useCompanies } from "../../../company/hooks/useCompanies.js";
import { useProducts } from "../../products/hooks/useProducts.js";
import { useAllColors } from "../../colors/hooks/useColors.js";
import { useAllMaterials } from "../../materials/hooks/useMaterials.js";
import { useAllSizeGroups } from "../../size_groups/hooks/useSizeGroups.js";
import { useAllSizes } from "../../sizes/hooks/useSizes.js";
import { useAllUnits } from "../../units/hooks/useUnits.js";
import { useAllTaxes } from "../../taxes/hooks/useTaxes.js";
import { useVariantImages } from "../hooks/useProductVariants.js";
import {
  BARCODE_TYPE_OPTIONS,
  calculateDiscountPercentage,
  calculateMarginPercentage,
  normalizeVariantImageUrl,
} from "../utils/variantHelper.js";

const extractArray = (resp, keys = []) => {
  if (!resp) return [];
  if (Array.isArray(resp)) return resp;
  if (Array.isArray(resp.data)) return resp.data;
  for (const key of keys) {
    if (Array.isArray(resp?.[key])) return resp[key];
    if (Array.isArray(resp?.data?.[key])) return resp.data[key];
  }
  if (Array.isArray(resp?.data?.items)) return resp.data.items;
  if (Array.isArray(resp?.data?.rows)) return resp.data.rows;
  return [];
};

const INITIAL_FORM = {
  company_id: "",
  product_id: "",
  variant_name: "",
  variant_code: "",
  color_id: "",
  material_id: "",
  unit_id: "",
  size_group_id: "",
  selected_size_ids: [],
  sku: "",
  model_no: "",
  style_code: "",
  track_stock: true,
  allow_negative_stock: false,
  is_default: false,
  is_active: true,
  // Initial Pricing
  mrp: "",
  selling_price: "",
  wholesale_price: "",
  min_selling_price: "",
  cost_price: "",
  purchase_price: "",
  // Optional Barcode Override (backend auto-generates GS1 EAN-13 if left blank)
  barcode: "",
  barcode_type: "INTERNAL",
  // Optional Tax Slab
  tax_id: "",
};

/**
 * Create / Edit Product Variant Modal.
 * Features luxury 2-column layout with Multi-Image Colorway Gallery showcase (Drag & Drop + Multi-File + URL),
 * multi-size SKU expansion, multi-tier pricing, and automatic GS1 backend barcode generation.
 */
export default function VariantFormModal({
  isOpen = false,
  mode = "add",
  initialData = null,
  defaultProductId = "",
  defaultCompanyId = "",
  onClose,
  onSubmit,
  isSaving = false,
}) {
  const user = useSelector((state) => state.auth?.user);
  const roleCode = String(user?.roleCode || user?.role || "").toUpperCase();
  const userCompanyId = user?.companyId || user?.company_id || "";
  const canSelectCompany = (roleCode === "SUPERADMIN" || roleCode === "ADMIN") && !userCompanyId;

  const { isRendered, handleClose, backdropClasses, cardClasses } = useModalAnimation(
    isOpen,
    onClose
  );

  const [form, setForm] = useState(INITIAL_FORM);
  const [errors, setErrors] = useState({});
  const [showCustomBarcode, setShowCustomBarcode] = useState(false);

  // Multiple Image Gallery State
  const [images, setImages] = useState([]);
  const [removedImageIds, setRemovedImageIds] = useState([]);
  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [showUrlInput, setShowUrlInput] = useState(false);
  const [imageUrlInput, setImageUrlInput] = useState("");
  const [isDragging, setIsDragging] = useState(false);

  const fileInputRef = useRef(null);
  const blobUrlsRef = useRef([]);

  const effectiveCompanyId = form.company_id || userCompanyId || defaultCompanyId || "";

  // Reference Queries
  const { data: companiesResp } = useCompanies(
    { limit: 100, status: "active" },
    { enabled: isOpen && canSelectCompany }
  );
  const companies = useMemo(() => extractArray(companiesResp, ["companies"]), [companiesResp]);

  const { data: productsResp } = useProducts(
    {
      company_id: effectiveCompanyId ? Number(effectiveCompanyId) : undefined,
      limit: 100,
      is_active: true,
    },
    { enabled: isOpen }
  );
  const products = useMemo(() => extractArray(productsResp, ["products"]), [productsResp]);

  const { data: colorsResp } = useAllColors(
    { company_id: effectiveCompanyId ? Number(effectiveCompanyId) : undefined, is_active: true },
    { enabled: isOpen }
  );
  const colors = useMemo(() => extractArray(colorsResp, ["colors"]), [colorsResp]);

  const { data: materialsResp } = useAllMaterials(
    { company_id: effectiveCompanyId ? Number(effectiveCompanyId) : undefined, is_active: true },
    { enabled: isOpen }
  );
  const materials = useMemo(() => extractArray(materialsResp, ["materials"]), [materialsResp]);

  const { data: sizeGroupsResp } = useAllSizeGroups(
    { company_id: effectiveCompanyId ? Number(effectiveCompanyId) : undefined, is_active: true },
    { enabled: isOpen }
  );
  const sizeGroups = useMemo(
    () => extractArray(sizeGroupsResp, ["size_groups", "sizeGroups"]),
    [sizeGroupsResp]
  );

  const { data: sizesResp } = useAllSizes(
    {
      company_id: effectiveCompanyId ? Number(effectiveCompanyId) : undefined,
      size_group_id: form.size_group_id ? Number(form.size_group_id) : undefined,
      is_active: true,
    },
    { enabled: isOpen }
  );
  const sizes = useMemo(() => extractArray(sizesResp, ["sizes"]), [sizesResp]);

  const { data: unitsResp } = useAllUnits(
    { company_id: effectiveCompanyId ? Number(effectiveCompanyId) : undefined, is_active: true },
    { enabled: isOpen }
  );
  const units = useMemo(() => extractArray(unitsResp, ["units"]), [unitsResp]);

  const { data: taxesResp } = useAllTaxes(
    { company_id: effectiveCompanyId ? Number(effectiveCompanyId) : undefined, is_active: true },
    { enabled: isOpen }
  );
  const taxes = useMemo(() => extractArray(taxesResp, ["taxes"]), [taxesResp]);

  // Fetch existing images when editing a variant
  const { data: variantImagesResp, isLoading: isImagesLoading } = useVariantImages(
    initialData?.id,
    { enabled: Boolean(isOpen && mode === "edit" && initialData?.id) }
  );

  const cleanupBlobUrls = () => {
    blobUrlsRef.current.forEach((u) => {
      try {
        URL.revokeObjectURL(u);
      } catch {
        // ignore revoke error
      }
    });
    blobUrlsRef.current = [];
  };

  useEffect(() => () => cleanupBlobUrls(), []);

  // Hydrate initial form state on open
  useEffect(() => {
    if (!isOpen) {
      cleanupBlobUrls();
      return;
    }
    setErrors({});
    setShowCustomBarcode(false);
    setShowUrlInput(false);
    setImageUrlInput("");
    setRemovedImageIds([]);
    setActiveImageIdx(0);

    if (mode === "edit" && initialData) {
      setForm({
        ...INITIAL_FORM,
        company_id: initialData.company_id
          ? String(initialData.company_id)
          : String(userCompanyId || ""),
        product_id: initialData.product_id ? String(initialData.product_id) : "",
        variant_name: initialData.variant_name || "",
        variant_code: initialData.variant_code || "",
        color_id: initialData.color_id ? String(initialData.color_id) : "",
        material_id: initialData.material_id ? String(initialData.material_id) : "",
        unit_id: initialData.unit_id ? String(initialData.unit_id) : "",
        size_group_id: initialData.size_group_id ? String(initialData.size_group_id) : "",
        sku: initialData.sku || "",
        model_no: initialData.model_no || "",
        style_code: initialData.style_code || "",
        track_stock:
          initialData.track_stock !== undefined ? Boolean(initialData.track_stock) : true,
        allow_negative_stock: Boolean(initialData.allow_negative_stock),
        is_default: Boolean(initialData.is_default),
        is_active: initialData.is_active !== undefined ? Boolean(initialData.is_active) : true,
      });

      const fallbackImages = Array.isArray(initialData.images) ? initialData.images : [];
      setImages(
        fallbackImages.map((im, idx) => ({
          ...im,
          preview_url: normalizeVariantImageUrl(im.image_url),
          is_primary: Boolean(im.is_primary) || idx === 0,
        }))
      );
    } else {
      const initialCompId = userCompanyId || defaultCompanyId || "";
      setForm({
        ...INITIAL_FORM,
        company_id: initialCompId ? String(initialCompId) : "",
        product_id: defaultProductId ? String(defaultProductId) : "",
      });
      setImages([]);
    }
  }, [isOpen, mode, initialData, defaultProductId, defaultCompanyId, userCompanyId]);

  // Hydrate server images cleanly once fetched in edit mode
  useEffect(() => {
    if (!isOpen || mode !== "edit") return;
    const fetched = extractArray(variantImagesResp, ["images", "items"]);
    if (fetched.length > 0) {
      setImages(
        fetched.map((im, idx) => ({
          ...im,
          preview_url: normalizeVariantImageUrl(im.image_url),
          is_primary: Boolean(im.is_primary) || (idx === 0 && !fetched.some((x) => x.is_primary)),
        }))
      );
      setActiveImageIdx(0);
    }
  }, [isOpen, mode, variantImagesResp]);

  // Auto-fill unit & company from picked product
  const selectedProduct = useMemo(
    () => products.find((p) => String(p.id) === String(form.product_id)) || null,
    [products, form.product_id]
  );

  useEffect(() => {
    if (mode === "add" && selectedProduct) {
      setForm((prev) => ({
        ...prev,
        company_id: prev.company_id || String(selectedProduct.company_id || ""),
        unit_id:
          prev.unit_id ||
          (selectedProduct.default_unit_id ? String(selectedProduct.default_unit_id) : ""),
      }));
    }
  }, [mode, selectedProduct]);

  // Multi-Image Gallery Handlers
  const appendFiles = (fileList) => {
    const validFiles = Array.from(fileList || []).filter((f) =>
      f.type?.startsWith("image/")
    );
    if (validFiles.length === 0) return;

    const newEntries = validFiles.map((file, idx) => {
      const previewUrl = URL.createObjectURL(file);
      blobUrlsRef.current.push(previewUrl);
      return {
        file,
        image_url: "",
        preview_url: previewUrl,
        original_file_name: file.name,
        alt_text: form.variant_name?.trim() || file.name.replace(/\.[^/.]+$/, ""),
        is_primary: false,
        is_active: true,
      };
    });

    setImages((prev) => {
      const next = [...prev, ...newEntries];
      if (!next.some((im) => im.is_primary) && next.length > 0) {
        next[0] = { ...next[0], is_primary: true };
      }
      setActiveImageIdx(prev.length);
      return next;
    });
  };

  const handleFileInput = (e) => {
    appendFiles(e.target.files);
    if (e.target) e.target.value = "";
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    appendFiles(e.dataTransfer?.files);
  };

  const handleAddUrl = () => {
    const url = imageUrlInput.trim();
    if (!url) return;
    setImages((prev) => {
      const next = [
        ...prev,
        {
          image_url: url,
          preview_url: normalizeVariantImageUrl(url),
          alt_text: form.variant_name?.trim() || "",
          is_primary: prev.length === 0 || !prev.some((x) => x.is_primary),
          is_active: true,
        },
      ];
      setActiveImageIdx(prev.length);
      return next;
    });
    setImageUrlInput("");
    setShowUrlInput(false);
  };

  const handleSetCover = (targetIdx) => {
    setImages((prev) =>
      prev.map((im, i) => ({
        ...im,
        is_primary: i === targetIdx,
      }))
    );
  };

  const handleRemoveImage = (targetIdx) => {
    setImages((prev) => {
      const removed = prev[targetIdx];
      if (removed?.id) {
        setRemovedImageIds((ids) => [...ids, removed.id]);
      }
      if (removed?.preview_url?.startsWith("blob:")) {
        try {
          URL.revokeObjectURL(removed.preview_url);
        } catch {
          // ignore
        }
      }
      const remaining = prev.filter((_, i) => i !== targetIdx);
      if (remaining.length > 0 && !remaining.some((im) => im.is_primary)) {
        remaining[0] = { ...remaining[0], is_primary: true };
      }
      setActiveImageIdx((cur) => Math.max(0, Math.min(cur, remaining.length - 1)));
      return remaining;
    });
  };

  const handleMoveImage = (idx, direction) => {
    const targetIdx = idx + direction;
    if (targetIdx < 0 || targetIdx >= images.length) return;
    setImages((prev) => {
      const next = [...prev];
      const temp = next[idx];
      next[idx] = next[targetIdx];
      next[targetIdx] = temp;
      return next;
    });
    setActiveImageIdx(targetIdx);
  };

  const handleUpdateAlt = (idx, text) => {
    setImages((prev) =>
      prev.map((im, i) => (i === idx ? { ...im, alt_text: text } : im))
    );
  };

  const toggleSizeSelection = (sizeId) => {
    const idStr = String(sizeId);
    setForm((prev) => {
      const exists = prev.selected_size_ids.includes(idStr);
      return {
        ...prev,
        selected_size_ids: exists
          ? prev.selected_size_ids.filter((x) => x !== idStr)
          : [...prev.selected_size_ids, idStr],
      };
    });
  };

  const liveDiscountPct = calculateDiscountPercentage(form.mrp, form.selling_price);
  const liveMarginPct = calculateMarginPercentage(form.cost_price, form.selling_price);

  const validate = () => {
    const nextErrors = {};
    if (mode === "add" && canSelectCompany && !form.company_id) {
      nextErrors.company_id = "Please select a company";
    }
    if (mode === "add" && !form.product_id) {
      nextErrors.product_id = "Please select a parent product";
    }
    if (
      form.mrp !== "" &&
      form.selling_price !== "" &&
      Number(form.selling_price) > Number(form.mrp)
    ) {
      nextErrors.selling_price = "Retail selling price cannot exceed MRP";
    }
    if (
      form.min_selling_price !== "" &&
      form.selling_price !== "" &&
      Number(form.min_selling_price) > Number(form.selling_price)
    ) {
      nextErrors.min_selling_price = "Floor price cannot exceed selling price";
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!validate()) return;

    const mediaPayload = {
      images,
      removedImageIds,
    };

    if (mode === "edit") {
      const payload = {
        variant_name: form.variant_name?.trim() || null,
        variant_code: form.variant_code?.trim() || null,
        color_id: form.color_id ? Number(form.color_id) : null,
        material_id: form.material_id ? Number(form.material_id) : null,
        unit_id: form.unit_id ? Number(form.unit_id) : undefined,
        sku: form.sku?.trim() ? form.sku.trim().toUpperCase() : undefined,
        model_no: form.model_no?.trim() || null,
        style_code: form.style_code?.trim() || null,
        track_stock: Boolean(form.track_stock),
        allow_negative_stock: Boolean(form.allow_negative_stock),
        is_default: Boolean(form.is_default),
        is_active: Boolean(form.is_active),
      };
      onSubmit?.(payload, mediaPayload);
      return;
    }

    // Build initial prices array (RETAIL + optional WHOLESALE)
    const prices = [];
    const hasRetailFields =
      form.selling_price !== "" ||
      form.mrp !== "" ||
      form.cost_price !== "" ||
      form.purchase_price !== "" ||
      form.min_selling_price !== "";

    if (hasRetailFields) {
      prices.push({
        price_type: "RETAIL",
        mrp: form.mrp !== "" ? Number(form.mrp) : null,
        selling_price: form.selling_price !== "" ? Number(form.selling_price) : null,
        min_selling_price: form.min_selling_price !== "" ? Number(form.min_selling_price) : null,
        cost_price: form.cost_price !== "" ? Number(form.cost_price) : null,
        purchase_price: form.purchase_price !== "" ? Number(form.purchase_price) : null,
        currency_code: "INR",
        reason: "Initial variant setup",
      });
    }

    if (form.wholesale_price !== "") {
      prices.push({
        price_type: "WHOLESALE",
        mrp: form.mrp !== "" ? Number(form.mrp) : null,
        selling_price: Number(form.wholesale_price),
        cost_price: form.cost_price !== "" ? Number(form.cost_price) : null,
        purchase_price: form.purchase_price !== "" ? Number(form.purchase_price) : null,
        currency_code: "INR",
        reason: "Initial wholesale tier",
      });
    }

    const payload = {
      company_id: effectiveCompanyId ? Number(effectiveCompanyId) : undefined,
      product_id: Number(form.product_id),
      variant_name: form.variant_name?.trim() || undefined,
      variant_code: form.variant_code?.trim() || undefined,
      color_id: form.color_id ? Number(form.color_id) : null,
      material_id: form.material_id ? Number(form.material_id) : null,
      unit_id: form.unit_id ? Number(form.unit_id) : undefined,
      size_group_id: form.size_group_id ? Number(form.size_group_id) : null,
      selected_size_ids:
        form.selected_size_ids.length > 0
          ? form.selected_size_ids.map((id) => Number(id))
          : undefined,
      sku:
        form.selected_size_ids.length <= 1 && form.sku?.trim()
          ? form.sku.trim().toUpperCase()
          : undefined,
      model_no: form.model_no?.trim() || null,
      style_code: form.style_code?.trim() || null,
      track_stock: Boolean(form.track_stock),
      allow_negative_stock: Boolean(form.allow_negative_stock),
      is_default: Boolean(form.is_default),
      is_active: Boolean(form.is_active),
      prices: prices.length > 0 ? prices : undefined,
      barcode:
        showCustomBarcode && form.barcode_type !== "INTERNAL" && form.barcode?.trim()
          ? form.barcode.trim()
          : undefined,
      barcode_type:
        showCustomBarcode && form.barcode_type !== "INTERNAL" && form.barcode?.trim()
          ? form.barcode_type
          : undefined,
      tax_id: form.tax_id ? Number(form.tax_id) : undefined,
    };

    onSubmit?.(payload, mediaPayload);
  };

  if (!isRendered) return null;

  const activePhoto = images[activeImageIdx] || images[0] || null;
  const activePhotoSrc = activePhoto
    ? activePhoto.preview_url || normalizeVariantImageUrl(activePhoto.image_url)
    : "";

  return (
    <div
      className={backdropClasses}
      onClick={!isSaving ? handleClose : undefined}
      role="dialog"
      aria-modal="true"
    >
      <div
        className={`w-full max-w-5xl rounded-3xl bg-base-100 border border-base-300 shadow-2xl overflow-hidden flex flex-col max-h-[92vh] ${cardClasses}`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4.5 border-b border-base-200 flex items-center justify-between gap-4 shrink-0 bg-base-100">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-primary/10 text-primary border border-primary/20 flex items-center justify-center shrink-0">
              <Layers className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-base sm:text-lg font-extrabold text-base-content">
                  {mode === "edit" ? "Update Product Variant & Gallery" : "Create Product Variant"}
                </h2>
                <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-primary/10 text-primary border border-primary/20">
                  Variant • Multi-Photo • SKU • Pricing
                </span>
              </div>
              <p className="text-xs text-base-content/60 mt-0.5">
                {mode === "edit"
                  ? "Update colorway attributes, manage multiple variant photos, and configure catalog availability."
                  : "Define style & color variation, upload multiple colorway photos, generate size SKUs, pricing, and auto GS1 barcode."}
              </p>
            </div>
          </div>

          <div className="tooltip tooltip-left" data-tip="Close modal">
            <button
              type="button"
              onClick={handleClose}
              disabled={isSaving}
              className="p-2 rounded-xl text-base-content/40 hover:text-base-content hover:bg-base-200 transition-colors cursor-pointer"
              aria-label="Close modal"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Form Body — 12-Col Split Layout */}
        <form onSubmit={handleSubmit} className="overflow-y-auto p-5 sm:p-6 flex-1 scrollbar-thin">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* LEFT COLUMN (7/12): Core Identity, Attributes, SKUs, Pricing & Barcode */}
            <div className="lg:col-span-7 space-y-5">
              {/* SECTION 1: PARENT PRODUCT & VARIANT IDENTITY */}
              <div className="p-4 sm:p-5 rounded-2xl border border-base-300 bg-base-200/30 space-y-4">
                <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-primary">
                  <Package className="w-4 h-4" />
                  <span>1. Parent Product & Identity</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {canSelectCompany && mode === "add" && (
                    <FormSelect
                      label="Company *"
                      value={form.company_id}
                      error={errors.company_id}
                      options={companies.map((c) => ({
                        value: String(c.id),
                        label:
                          c.companyName ||
                          c.displayName ||
                          c.company_name ||
                          c.name ||
                          `Company #${c.id}`,
                        sub: c.companyCode || c.company_code || c.code || "",
                      }))}
                      onChange={(val) =>
                        setForm((p) => ({
                          ...p,
                          company_id: val,
                          product_id: "",
                          color_id: "",
                          material_id: "",
                          unit_id: "",
                          size_group_id: "",
                          selected_size_ids: [],
                          tax_id: "",
                        }))
                      }
                      placeholder="— Select Company —"
                    />
                  )}

                  <div className={canSelectCompany && mode === "add" ? "" : "sm:col-span-2"}>
                    <FormSelect
                      label="Parent Product *"
                      value={form.product_id}
                      disabled={mode === "edit" || Boolean(defaultProductId)}
                      options={products.map((p) => ({
                        value: String(p.id),
                        label:
                          p.product_name ||
                          p.productName ||
                          p.name ||
                          `Product #${p.id}`,
                        sub: p.product_code || p.productCode || p.code || "",
                      }))}
                      onChange={(val) => setForm((p) => ({ ...p, product_id: val }))}
                      placeholder="— Search & Select Product —"
                      error={errors.product_id}
                      searchable
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-base-content/75 block">
                      Variant Name{" "}
                      <span className="font-normal text-base-content/45">(optional)</span>
                    </label>
                    <input
                      type="text"
                      value={form.variant_name}
                      onChange={(e) => setForm((p) => ({ ...p, variant_name: e.target.value }))}
                      placeholder="e.g. Royal Crimson Kanjivaram Silk"
                      className="w-full px-3.5 py-2 text-xs sm:text-sm rounded-xl bg-base-100 border border-base-300 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-base-content/75 block">
                      Variant Code{" "}
                      <span className="font-normal text-base-content/45">(optional)</span>
                    </label>
                    <input
                      type="text"
                      value={form.variant_code}
                      onChange={(e) =>
                        setForm((p) => ({ ...p, variant_code: e.target.value.toUpperCase() }))
                      }
                      placeholder="Auto-generated if empty"
                      className="w-full px-3.5 py-2 text-xs sm:text-sm rounded-xl bg-base-100 border border-base-300 font-mono focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                    />
                  </div>
                </div>
              </div>

              {/* SECTION 2: APPAREL ATTRIBUTES */}
              <div className="p-4 sm:p-5 rounded-2xl border border-base-300 bg-base-200/30 space-y-4">
                <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-primary">
                  <Palette className="w-4 h-4" />
                  <span>2. Fashion Attributes & Style</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <FormSelect
                    label="Color Swatch"
                    value={form.color_id}
                    options={[
                      { value: "", label: "— No Color —" },
                      ...colors.map((c) => ({
                        value: String(c.id),
                        label: c.colorName || c.color_name || c.name || `Color #${c.id}`,
                        sub: c.colorCode || c.color_code || c.code || "",
                        color: c.hexCode || c.hex_code || null,
                      })),
                    ]}
                    onChange={(val) => setForm((p) => ({ ...p, color_id: val }))}
                    searchable
                  />

                  <FormSelect
                    label="Fabric / Material"
                    value={form.material_id}
                    options={[
                      { value: "", label: "— No Material —" },
                      ...materials.map((m) => ({
                        value: String(m.id),
                        label:
                          m.materialName ||
                          m.material_name ||
                          m.name ||
                          `Material #${m.id}`,
                        sub: m.materialCode || m.material_code || m.code || "",
                      })),
                    ]}
                    onChange={(val) => setForm((p) => ({ ...p, material_id: val }))}
                    searchable
                  />

                  <FormSelect
                    label="Measurement Unit"
                    value={form.unit_id}
                    options={[
                      { value: "", label: "— Inherit Default —" },
                      ...units.map((u) => {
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
                    onChange={(val) => setForm((p) => ({ ...p, unit_id: val }))}
                    searchable
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-base-content/75 block">Style Code</label>
                    <input
                      type="text"
                      value={form.style_code}
                      onChange={(e) => setForm((p) => ({ ...p, style_code: e.target.value }))}
                      placeholder="e.g. FEST-2026-S1"
                      className="w-full px-3.5 py-2 text-xs sm:text-sm rounded-xl bg-base-100 border border-base-300 font-mono focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-base-content/75 block">
                      Model / Design No.
                    </label>
                    <input
                      type="text"
                      value={form.model_no}
                      onChange={(e) => setForm((p) => ({ ...p, model_no: e.target.value }))}
                      placeholder="e.g. DES-881"
                      className="w-full px-3.5 py-2 text-xs sm:text-sm rounded-xl bg-base-100 border border-base-300 font-mono focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                    />
                  </div>
                </div>
              </div>

              {/* SECTION 3: SIZE MATRIX (CREATE) */}
              {mode === "add" && (
                <div className="p-4 sm:p-5 rounded-2xl border border-base-300 bg-base-200/30 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-primary">
                      <Layers className="w-4 h-4" />
                      <span>3. Size Breakdown & Sellable SKUs</span>
                    </div>
                    <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-primary/10 text-primary">
                      {form.selected_size_ids.length > 0
                        ? `Generates ${form.selected_size_ids.length} Size SKUs`
                        : "Creates 1 Standard SKU"}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <FormSelect
                      label="Size Group Filter (optional)"
                      value={form.size_group_id}
                      options={[
                        { value: "", label: "— All Size Groups —" },
                        ...sizeGroups.map((sg) => ({
                          value: String(sg.id),
                          label:
                            sg.sizeGroupName ||
                            sg.size_group_name ||
                            sg.name ||
                            `Size Group #${sg.id}`,
                          sub: sg.sizeGroupCode || sg.size_group_code || sg.code || "",
                        })),
                      ]}
                      onChange={(val) => setForm((p) => ({ ...p, size_group_id: val }))}
                      searchable
                    />

                    {form.selected_size_ids.length <= 1 && (
                      <div className="space-y-1.5">
                        <label className="text-xs font-bold text-base-content/75 block">
                          Custom SKU{" "}
                          <span className="font-normal text-base-content/45">(optional)</span>
                        </label>
                        <input
                          type="text"
                          value={form.sku}
                          onChange={(e) =>
                            setForm((p) => ({ ...p, sku: e.target.value.toUpperCase() }))
                          }
                          placeholder="Auto e.g. PF-SAR-RED-M"
                          className="w-full px-3.5 py-2 text-xs sm:text-sm rounded-xl bg-base-100 border border-base-300 font-mono focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                        />
                      </div>
                    )}
                  </div>

                  {/* Multi-Select Size Pills */}
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-base-content/75 block">
                      Select Sizes to Generate Sellable SKUs
                    </label>
                    {sizes.length === 0 ? (
                      <p className="text-xs text-base-content/50 italic">
                        No active sizes found for current company/group filter. A single Standard SKU will be created.
                      </p>
                    ) : (
                      <div className="flex flex-wrap gap-2">
                        {sizes.map((s) => {
                          const selected = form.selected_size_ids.includes(String(s.id));
                          const sName = s.sizeName || s.size_name || s.name || `Size #${s.id}`;
                          const sCode = s.sizeCode || s.size_code || s.code || "";
                          return (
                            <button
                              key={s.id}
                              type="button"
                              onClick={() => toggleSizeSelection(s.id)}
                              className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all flex items-center gap-1.5 cursor-pointer ${
                                selected
                                  ? "bg-primary text-primary-content border-primary shadow-xs"
                                  : "bg-base-100 text-base-content/80 border-base-300 hover:border-primary/40"
                              }`}
                            >
                              {selected && <Check className="w-3.5 h-3.5" />}
                              <span>{sName}</span>
                              {sCode && (
                                <span
                                  className={`font-mono text-[10px] ${
                                    selected ? "opacity-80" : "text-base-content/45"
                                  }`}
                                >
                                  ({sCode})
                                </span>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* SECTION 4: INITIAL PRICING MATRIX (CREATE) */}
              {mode === "add" && (
                <div className="p-4 sm:p-5 rounded-2xl border border-base-300 bg-base-200/30 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-primary">
                      <DollarSign className="w-4 h-4" />
                      <span>4. Initial Multi-Tier Pricing</span>
                    </div>
                    <div className="flex items-center gap-2">
                      {liveDiscountPct > 0 && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/15 text-emerald-700 dark:text-emerald-300">
                          {liveDiscountPct}% below MRP
                        </span>
                      )}
                      {liveMarginPct !== null && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-500/15 text-indigo-700 dark:text-indigo-300">
                          {liveMarginPct}% Margin
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3.5">
                    <div className="space-y-1">
                      <label className="text-xs font-bold text-base-content/75">MRP (₹)</label>
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        value={form.mrp}
                        onChange={(e) => setForm((p) => ({ ...p, mrp: e.target.value }))}
                        placeholder="0.00"
                        className="w-full px-3 py-2 text-xs sm:text-sm rounded-xl bg-base-100 border border-base-300 font-mono focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-bold text-base-content/75">
                        Retail Price (₹)
                      </label>
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        value={form.selling_price}
                        onChange={(e) => setForm((p) => ({ ...p, selling_price: e.target.value }))}
                        placeholder="0.00"
                        className="w-full px-3 py-2 text-xs sm:text-sm rounded-xl bg-base-100 border border-base-300 font-mono focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                      />
                      {errors.selling_price && (
                        <p className="text-[11px] text-rose-500 font-medium">
                          {errors.selling_price}
                        </p>
                      )}
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-bold text-base-content/75">
                        Wholesale (₹)
                      </label>
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        value={form.wholesale_price}
                        onChange={(e) =>
                          setForm((p) => ({ ...p, wholesale_price: e.target.value }))
                        }
                        placeholder="B2B rate"
                        className="w-full px-3 py-2 text-xs sm:text-sm rounded-xl bg-base-100 border border-base-300 font-mono focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-bold text-base-content/75">Cost (₹)</label>
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        value={form.cost_price}
                        onChange={(e) => setForm((p) => ({ ...p, cost_price: e.target.value }))}
                        placeholder="0.00"
                        className="w-full px-3 py-2 text-xs sm:text-sm rounded-xl bg-base-100 border border-base-300 font-mono focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-bold text-base-content/75">Purchase (₹)</label>
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        value={form.purchase_price}
                        onChange={(e) =>
                          setForm((p) => ({ ...p, purchase_price: e.target.value }))
                        }
                        placeholder="0.00"
                        className="w-full px-3 py-2 text-xs sm:text-sm rounded-xl bg-base-100 border border-base-300 font-mono focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-bold text-base-content/75">Min Floor (₹)</label>
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        value={form.min_selling_price}
                        onChange={(e) =>
                          setForm((p) => ({ ...p, min_selling_price: e.target.value }))
                        }
                        placeholder="Floor guard"
                        className="w-full px-3 py-2 text-xs sm:text-sm rounded-xl bg-base-100 border border-base-300 font-mono focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                      />
                      {errors.min_selling_price && (
                        <p className="text-[11px] text-rose-500 font-medium">
                          {errors.min_selling_price}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* SECTION 5: AUTOMATIC BACKEND BARCODE & TAX SLAB (CREATE) */}
              {mode === "add" && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="p-4 rounded-2xl border border-emerald-500/25 bg-emerald-500/5 space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-700 dark:text-emerald-300">
                        <Sparkles className="w-4 h-4 shrink-0" />
                        <span>Auto GS1-13 Barcode</span>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setShowCustomBarcode((prev) => {
                            const next = !prev;
                            setForm((f) => ({
                              ...f,
                              barcode: next ? f.barcode : "",
                              barcode_type: next
                                ? f.barcode_type === "INTERNAL"
                                  ? "EAN13"
                                  : f.barcode_type
                                : "INTERNAL",
                            }));
                            return next;
                          })
                        }
                        className="text-[11px] font-bold text-primary hover:underline cursor-pointer"
                      >
                        {showCustomBarcode ? "Use Auto-Gen" : "Custom EAN"}
                      </button>
                    </div>

                    {!showCustomBarcode ? (
                      <p className="text-[11px] text-base-content/70 leading-relaxed">
                        Server generates a collision-free <strong>13-digit GS1 India (890...)</strong> barcode on save.
                      </p>
                    ) : (
                      <div className="grid grid-cols-2 gap-2">
                        <input
                          type="text"
                          value={form.barcode}
                          onChange={(e) => setForm((p) => ({ ...p, barcode: e.target.value }))}
                          placeholder="Manufacturer EAN"
                          className="px-2.5 py-1.5 text-xs rounded-xl bg-base-100 border border-base-300 font-mono focus:outline-none focus:border-primary"
                        />
                        <select
                          value={form.barcode_type === "INTERNAL" ? "EAN13" : form.barcode_type}
                          onChange={(e) =>
                            setForm((p) => ({ ...p, barcode_type: e.target.value }))
                          }
                          className="px-2 py-1.5 text-xs rounded-xl bg-base-100 border border-base-300 focus:outline-none focus:border-primary"
                        >
                          {BARCODE_TYPE_OPTIONS.filter((b) => b.value !== "INTERNAL").map((b) => (
                            <option key={b.value} value={b.value}>
                              {b.label}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}
                  </div>

                  <div className="p-4 rounded-2xl border border-base-300 bg-base-200/30 flex flex-col justify-center">
                    <FormSelect
                      label="Variant GST Override"
                      value={form.tax_id}
                      options={[
                        { value: "", label: "— Inherit Product GST —" },
                        ...taxes.map((t) => ({
                          value: String(t.id),
                          label: `${
                            t.tax_name || t.taxName || t.name || `Tax #${t.id}`
                          } (${t.rate ?? t.taxRate ?? 0}%)`,
                          sub: t.tax_code || t.taxCode || t.code || "",
                        })),
                      ]}
                      onChange={(val) => setForm((p) => ({ ...p, tax_id: val }))}
                      searchable
                    />
                  </div>
                </div>
              )}
            </div>

            {/* RIGHT COLUMN (5/12): MULTI-IMAGE GALLERY SHOWCASE & BEHAVIOR FLAGS */}
            <div className="lg:col-span-5 space-y-5">
              {/* COLORWAY MULTI-IMAGE GALLERY */}
              <div className="p-4 sm:p-5 rounded-3xl border border-base-300 bg-base-100 shadow-xs space-y-4">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                      <ImageIcon className="w-4 h-4" />
                    </div>
                    <div>
                      <h3 className="text-xs sm:text-sm font-extrabold text-base-content">
                        Colorway Photos ({images.length})
                      </h3>
                      <p className="text-[11px] text-base-content/55">
                        Upload multiple photos • Star cover shows first in POS
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <div className="tooltip tooltip-top" data-tip="Add photo via web URL">
                      <button
                        type="button"
                        onClick={() => setShowUrlInput((p) => !p)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-base-300 bg-base-100 hover:bg-base-200 text-[11px] font-bold text-base-content cursor-pointer transition-colors"
                      >
                        <LinkIcon className="w-3 h-3 text-base-content/60" />
                        <span>URL</span>
                      </button>
                    </div>
                    <div className="tooltip tooltip-top" data-tip="Browse and upload multiple image files">
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-primary text-primary-content text-[11px] font-bold hover:bg-primary/90 cursor-pointer transition-colors shadow-xs"
                      >
                        <Upload className="w-3 h-3" />
                        <span>Upload</span>
                      </button>
                    </div>
                  </div>
                </div>

                {/* Direct Image URL Input */}
                {showUrlInput && (
                  <div className="flex items-center gap-2 p-2 rounded-2xl bg-base-200/70 border border-base-300 animate-in fade-in-50 duration-150">
                    <input
                      type="url"
                      value={imageUrlInput}
                      onChange={(e) => setImageUrlInput(e.target.value)}
                      placeholder="https://... or /uploads/..."
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          handleAddUrl();
                        }
                      }}
                      className="flex-1 px-3 py-1.5 text-xs rounded-xl bg-base-100 border border-base-300 focus:outline-none focus:border-primary font-mono"
                    />
                    <Button type="button" variant="clip-six" size="xs" onClick={handleAddUrl}>
                      Add
                    </Button>
                    <button
                      type="button"
                      onClick={() => {
                        setImageUrlInput("");
                        setShowUrlInput(false);
                      }}
                      className="p-1.5 rounded-lg text-base-content/50 hover:text-base-content cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}

                {isImagesLoading && images.length === 0 ? (
                  <div className="h-52 rounded-2xl border border-base-300 bg-base-200/40 animate-pulse flex items-center justify-center text-xs text-base-content/50">
                    Loading existing photos...
                  </div>
                ) : images.length > 0 ? (
                  <div className="space-y-3">
                    {/* Showcase Main Preview */}
                    <div className="relative aspect-square max-h-60 w-full rounded-2xl bg-base-200/40 border border-base-300 overflow-hidden flex items-center justify-center p-3 group">
                      <img
                        src={activePhotoSrc}
                        alt={activePhoto?.alt_text || form.variant_name || "Variant photo preview"}
                        className="max-h-full max-w-full object-contain rounded-xl transition-transform duration-300 group-hover:scale-102"
                      />

                      <div className="absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-full bg-base-100/95 border border-base-300 text-[10px] font-bold text-base-content/80 shadow-xs flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-primary" />
                        <span>
                          {activePhoto?.is_primary ? "Cover Photo" : `Photo ${activeImageIdx + 1}`} /{" "}
                          {images.length}
                        </span>
                      </div>

                      <div className="absolute top-2.5 right-2.5 flex items-center gap-1">
                        {!activePhoto?.is_primary && (
                          <div className="tooltip tooltip-left" data-tip="Set as primary cover photo">
                            <button
                              type="button"
                              onClick={() => handleSetCover(activeImageIdx)}
                              className="px-2 py-1 rounded-xl bg-base-100/95 hover:bg-primary hover:text-primary-content text-[11px] font-bold text-primary border border-base-300 shadow-xs flex items-center gap-1 cursor-pointer transition-colors"
                            >
                              <Sparkles className="w-3 h-3" />
                              <span>Set Cover</span>
                            </button>
                          </div>
                        )}
                        <div className="tooltip tooltip-left tooltip-error" data-tip="Remove photo">
                          <button
                            type="button"
                            onClick={() => handleRemoveImage(activeImageIdx)}
                            className="w-7 h-7 rounded-full bg-base-100/95 hover:bg-rose-500 text-base-content/70 hover:text-white border border-base-300 shadow-xs flex items-center justify-center cursor-pointer transition-colors"
                            aria-label="Remove photo"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      {/* Sequence Reorder Arrows */}
                      {images.length > 1 && (
                        <div className="absolute bottom-2.5 right-2.5 flex items-center gap-1">
                          <div className="tooltip tooltip-top" data-tip="Move photo earlier">
                            <button
                              type="button"
                              disabled={activeImageIdx === 0}
                              onClick={() => handleMoveImage(activeImageIdx, -1)}
                              className="p-1 rounded-lg bg-base-100/95 border border-base-300 text-base-content/70 hover:text-primary disabled:opacity-35 cursor-pointer shadow-xs"
                              aria-label="Move photo left"
                            >
                              <ChevronLeft className="w-3.5 h-3.5" />
                            </button>
                          </div>
                          <div className="tooltip tooltip-top" data-tip="Move photo later">
                            <button
                              type="button"
                              disabled={activeImageIdx === images.length - 1}
                              onClick={() => handleMoveImage(activeImageIdx, 1)}
                              className="p-1 rounded-lg bg-base-100/95 border border-base-300 text-base-content/70 hover:text-primary disabled:opacity-35 cursor-pointer shadow-xs"
                              aria-label="Move photo right"
                            >
                              <ChevronRight className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Horizontal Multi-Photo Thumbnail Strip */}
                    <div className="flex items-center gap-2 overflow-x-auto pb-1 pt-0.5 scrollbar-thin">
                      {images.map((im, idx) => {
                        const isSelected = idx === activeImageIdx;
                        const thumbUrl = im.preview_url || normalizeVariantImageUrl(im.image_url);
                        return (
                          <div
                            key={im.id || im.preview_url || im.image_url || idx}
                            onClick={() => setActiveImageIdx(idx)}
                            className={`relative w-14 h-14 rounded-xl overflow-hidden shrink-0 cursor-pointer transition-all bg-base-200 ${
                              isSelected
                                ? "ring-2 ring-primary border-2 border-transparent shadow-xs"
                                : "border-2 border-base-300 opacity-75 hover:opacity-100 hover:border-primary/50"
                            }`}
                          >
                            <img
                              src={thumbUrl}
                              alt={`Variant thumbnail ${idx + 1}`}
                              className="w-full h-full object-cover"
                            />
                            {im.is_primary && (
                              <span className="absolute top-0.5 left-0.5 text-[8px] font-black uppercase px-1 py-0.5 rounded bg-primary text-primary-content">
                                Cover
                              </span>
                            )}
                          </div>
                        );
                      })}

                      <div className="tooltip tooltip-top" data-tip="Add more colorway photos">
                        <label
                          htmlFor="variant-modal-multi-file-input"
                          className="w-14 h-14 rounded-xl border-2 border-dashed border-base-300 hover:border-primary bg-base-100 hover:bg-primary/5 flex items-center justify-center cursor-pointer transition-all shrink-0 group"
                        >
                          <div className="w-6 h-6 rounded-full bg-primary text-primary-content flex items-center justify-center shadow-xs group-hover:scale-110 transition-transform">
                            <Plus className="w-3.5 h-3.5 stroke-[3]" />
                          </div>
                        </label>
                      </div>
                    </div>

                    {/* Alt Text Input */}
                    {activePhoto && (
                      <div className="flex items-center gap-2 p-2 rounded-xl bg-base-200/60 border border-base-300">
                        <span className="text-[11px] font-bold text-base-content/60 pl-1 shrink-0">
                          Caption:
                        </span>
                        <input
                          type="text"
                          value={activePhoto.alt_text || ""}
                          onChange={(e) => handleUpdateAlt(activeImageIdx, e.target.value)}
                          placeholder="e.g. Pallu border close-up"
                          className="flex-1 text-xs px-2.5 py-1 rounded-lg bg-base-100 border border-base-300 focus:border-primary focus:outline-none text-base-content"
                        />
                      </div>
                    )}
                  </div>
                ) : (
                  /* Empty Drag & Drop Multi-Image Dropzone */
                  <div
                    onDragOver={(e) => {
                      e.preventDefault();
                      setIsDragging(true);
                    }}
                    onDragLeave={() => setIsDragging(false)}
                    onDrop={handleDrop}
                    onClick={() => fileInputRef.current?.click()}
                    className={`w-full py-10 px-4 rounded-2xl border-2 border-dashed flex flex-col items-center justify-center gap-2.5 cursor-pointer transition-all text-center select-none ${
                      isDragging
                        ? "border-primary bg-primary/10 scale-[1.01]"
                        : "border-base-300 hover:border-primary/50 hover:bg-base-200/40"
                    }`}
                  >
                    <div className="w-11 h-11 rounded-2xl bg-primary/10 text-primary flex items-center justify-center">
                      <Upload className="w-5 h-5" />
                    </div>
                    <div className="space-y-0.5">
                      <p className="text-xs font-bold text-base-content">
                        Drop multiple variant images here, or{" "}
                        <span className="text-primary underline">browse files</span>
                      </p>
                      <p className="text-[11px] text-base-content/45 font-mono">
                        PNG, JPG, WebP up to 10MB each • Multi-select supported
                      </p>
                    </div>
                  </div>
                )}

                <input
                  id="variant-modal-multi-file-input"
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif,image/svg+xml"
                  multiple
                  hidden
                  onChange={handleFileInput}
                />
              </div>

              {/* STOCK & CATALOG BEHAVIOR TOGGLES (Matching ProductFormModal) */}
              <div className="p-4 sm:p-5 rounded-3xl border border-base-300 bg-base-200/30 space-y-2.5">
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-base-content/55 block pb-1">
                  Inventory & POS Behavior
                </span>
                {[
                  {
                    key: "track_stock",
                    label: "Track Inventory",
                    desc: "Real-time POS stock deduction",
                    tone: "primary",
                  },
                  {
                    key: "allow_negative_stock",
                    label: "Allow Negative Stock",
                    desc: "Permit billing even at 0 stock",
                    tone: "primary",
                  },
                  {
                    key: "is_default",
                    label: "Primary Colorway Variant",
                    desc: "Default variant display for product",
                    tone: "primary",
                  },
                  {
                    key: "is_active",
                    label: "Active in Catalog & POS",
                    desc: "Visible in store search & billing",
                    tone: "emerald",
                  },
                ].map((item) => {
                  const checked = Boolean(form[item.key]);
                  const activeCls =
                    item.tone === "emerald"
                      ? "bg-emerald-500/10 border-emerald-500/30"
                      : "bg-primary/5 border-primary/30";
                  return (
                    <label
                      key={item.key}
                      className={`p-3 rounded-2xl border cursor-pointer transition-all flex items-center justify-between gap-3 ${
                        checked ? activeCls : "bg-base-100 border-base-300"
                      }`}
                    >
                      <div className="min-w-0">
                        <span className="text-xs font-bold text-base-content block">
                          {item.label}
                        </span>
                        <span className="text-[10px] text-base-content/55 block truncate">
                          {item.desc}
                        </span>
                      </div>
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={(e) =>
                          setForm((p) => ({ ...p, [item.key]: e.target.checked }))
                        }
                        className={`toggle toggle-sm shrink-0 ${
                          item.tone === "emerald" ? "toggle-success" : "toggle-primary"
                        }`}
                      />
                    </label>
                  );
                })}
              </div>
            </div>
          </div>
        </form>

        {/* Footer */}
        <div className="px-6 py-4 bg-base-200/40 border-t border-base-300 flex items-center justify-between gap-3 shrink-0">
          <div className="hidden sm:flex items-center gap-1.5 text-[11px] text-base-content/55">
            <ScanBarcode className="w-3.5 h-3.5 text-emerald-600" />
            <span>
              SKUs, colorway gallery ({images.length} photo{images.length === 1 ? "" : "s"}), pricing & GS1 barcodes save cleanly.
            </span>
          </div>
          <div className="flex items-center gap-2.5 ml-auto">
            <Button variant="ghost" size="sm" onClick={handleClose} disabled={isSaving}>
              Cancel
            </Button>
            <Button
              variant="clip-six"
              size="sm"
              icon={mode === "edit" ? Check : Sparkles}
              onClick={handleSubmit}
              loading={isSaving}
            >
              {isSaving
                ? mode === "edit"
                  ? "Saving Changes..."
                  : "Creating Variant..."
                : mode === "edit"
                ? "Save Variant & Photos"
                : "Create Variant & Auto Barcode"}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
