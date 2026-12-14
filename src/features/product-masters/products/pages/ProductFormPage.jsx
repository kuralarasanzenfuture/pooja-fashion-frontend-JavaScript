import React, { useState, useEffect, useMemo, useRef } from "react";
import { useNavigate, useParams, Link } from "react-router-dom";
import { useSelector } from "react-redux";
import { useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "../../../../query/queryKeys.js";
import {
  Package,
  Check,
  FileText,
  Plus,
  Trash2,
  UploadCloud,
  Layers,
  Tag,
  DollarSign,
  Receipt,
  Barcode,
  Sparkles,
  ArrowLeft,
  X,
  AlertCircle,
  Eye,
  ExternalLink,
  Edit2,
  Palette,
  Ruler,
  Scissors,
  Copy,
  ChevronDown,
  ChevronUp,
  Image as ImageIcon,
  Building,
  RefreshCw,
  Lock,
} from "lucide-react";
import { toast } from "../../../../common/components/toast/index.js";
import { Button } from "../../../../common/components/ui/buttons/index.js";
import { ROUTES } from "../../../../constants/routes.js";
import { useCompanies } from "../../../company/hooks/useCompanies.js";
import { CompanySelect } from "../../../company/components/index.js";
import { useCategories, useCreateCategory } from "../../categories/hooks/useCategories.js";
import { useSubcategories } from "../../sub-categories/hooks/useSubCategories.js";
import { useBrands, useAllBrands, useCreateBrand } from "../../brand/hooks/useBrands.js";
import { useProductTypes, useAllProductTypes } from "../../product-types/hooks/useProductTypes.js";
import { useUnits, useAllUnits, useCreateUnit } from "../../units/hooks/useUnits.js";
import { useTaxes } from "../../taxes/hooks/useTaxes.js";
import { useAllColors } from "../../colors/hooks/useColors.js";
import { useAllMaterials } from "../../materials/hooks/useMaterials.js";
import { useAllSizes, useCreateSize } from "../../sizes/hooks/useSizes.js";
import { useAllSizeGroups, useCreateSizeGroup } from "../../size_groups/hooks/useSizeGroups.js";
import {
  useCreateProduct,
  useUpdateProduct,
  useFullProduct,
} from "../hooks/useProducts.js";
import { addProductVariant } from "../services/productService.js";
import {
  updateVariant,
  syncVariantMedia,
} from "../../product-variants/services/variantService.js";
import productPriceService from "../../product-prices/services/productPriceService.js";
import barcodeService from "../../product-barcodes/services/barcodeService.js";
import { normalizeProductImageUrl } from "../utils/productHelper.js";
import FormSelect from "../components/FormSelect.jsx";
import { CategoryFormModal } from "../../categories/components/index.js";
import { BrandFormModal } from "../../brand/components/index.js";
import { UnitFormModal } from "../../units/components/index.js";
import { SizeGroupFormModal } from "../../size_groups/components/index.js";
import { SizeFormModal } from "../../sizes/components/index.js";

const BARCODE_TYPES = ["INTERNAL", "EAN", "UPC", "CODE128"];
const PRICE_TYPES = ["RETAIL", "WHOLESALE", "ONLINE", "SPECIAL"];

const uid = () => Math.random().toString(36).slice(2, 9);

// Data extractors that seamlessly support both camelCase and snake_case backend DTOs
const unwrapData = (resp) => {
  if (!resp) return [];
  if (Array.isArray(resp)) return resp;
  if (Array.isArray(resp.data)) return resp.data;
  if (Array.isArray(resp.sizes)) return resp.sizes;
  if (Array.isArray(resp.size_groups)) return resp.size_groups;
  if (Array.isArray(resp.sizeGroups)) return resp.sizeGroups;
  if (Array.isArray(resp.brands)) return resp.brands;
  if (Array.isArray(resp.categories)) return resp.categories;
  if (Array.isArray(resp.subcategories)) return resp.subcategories;
  if (Array.isArray(resp.product_types)) return resp.product_types;
  if (Array.isArray(resp.productTypes)) return resp.productTypes;
  if (Array.isArray(resp.units)) return resp.units;
  if (Array.isArray(resp.colors)) return resp.colors;
  if (Array.isArray(resp.materials)) return resp.materials;
  if (Array.isArray(resp.taxes)) return resp.taxes;
  if (resp.data && typeof resp.data === "object") {
    for (const key of Object.keys(resp.data)) {
      if (Array.isArray(resp.data[key])) return resp.data[key];
    }
  }
  return [];
};

const getCompanyName = (c) =>
  c?.companyName || c?.company_name || c?.name || c?.legalName || (c?.id ? `Company #${c.id}` : "");

const getCompanyCode = (c) =>
  c?.companyCode || c?.company_code || c?.code || (c?.id ? `ID: ${c.id}` : "");

const getCategoryName = (c) =>
  c?.categoryName || c?.category_name || c?.name || (c?.id ? `Category #${c.id}` : "");

const getSubcategoryName = (sc) =>
  sc?.subcategoryName || sc?.subcategory_name || sc?.name || (sc?.id ? `Subcategory #${sc.id}` : "");

const getBrandName = (b) =>
  b?.brandName || b?.brand_name || b?.name || (b?.id ? `Brand #${b.id}` : "");

const getProductTypeName = (pt) =>
  pt?.typeName || pt?.type_name || pt?.name || (pt?.id ? `Type #${pt.id}` : "");

const getUnitName = (u) =>
  u?.unitName || u?.unit_name || u?.name || u?.unitCode || u?.unit_code || (u?.id ? `Unit #${u.id}` : "");

const getUnitSymbol = (u) =>
  u?.unitCode || u?.unit_code || u?.symbol || u?.code || "PCS";

const getSizeGroupName = (sg) =>
  sg?.sizeGroupName || sg?.size_group_name || sg?.name || sg?.sizeGroupCode || sg?.size_group_code || (sg?.id ? `Group #${sg.id}` : "");

const getSizeName = (s) =>
  s?.sizeName || s?.size_name || s?.name || s?.sizeCode || s?.size_code || (s?.id ? `Size #${s.id}` : "");

const getColorName = (c) =>
  c?.colorName || c?.color_name || c?.name || (c?.id ? `Color #${c.id}` : "");

const getColorHex = (c) =>
  c?.hexCode ||
  c?.hex_code ||
  c?.hex ||
  (c?.colorCode === "BLACK" || c?.color_code === "BLACK"
    ? "#000000"
    : c?.colorCode === "WHITE" || c?.color_code === "WHITE"
    ? "#FFFFFF"
    : null);

const getMaterialName = (m) =>
  m?.materialName || m?.material_name || m?.name || (m?.id ? `Material #${m.id}` : "");

const getTaxLabel = (t) => {
  if (!t) return "";
  const name = t.taxName || t.tax_name || t.name || `Tax #${t.id}`;
  const rate = t.rate !== undefined && t.rate !== null ? `${t.rate}%` : "";
  return rate ? `${name} (${rate})` : name;
};

const calculateDiscount = (mrp, selling) => {
  const m = Number(mrp);
  const s = Number(selling);
  if (m > 0 && s > 0 && m > s) {
    return Math.round(((m - s) / m) * 100);
  }
  return null;
};

const calculateMargin = (purchase, selling) => {
  const p = Number(purchase);
  const s = Number(selling);
  if (p > 0 && s > 0 && s > p) {
    return Math.round(((s - p) / s) * 100);
  }
  return null;
};

/**
 * ProductFormPage
 * Production-ready product entry UI:
 * - Full resolution of Brand, Category, Subcategory, Product Type, Size Group, and Unit names.
 * - Variant-centric pricing (MRP, Selling, Purchase, Cost per variant, with multiple price tiers).
 * - Variant-centric image uploads (photos attached directly to variants with preview).
 * - Logical GST dropdown without forced high-cess defaults.
 * - Strict PostgreSQL product schema order and parent ID propagation.
 */
export default function ProductFormPage({ mode: propMode = "create" }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const isEdit = propMode === "edit" || Boolean(id);

  const authUser = useSelector((state) => state.auth?.user);
  const userRole = String(authUser?.roleCode || authUser?.role || "").toUpperCase();
  const userCompanyId = authUser?.companyId || authUser?.company_id;
  const isSuperAdmin = userRole === "SUPERADMIN";
  const isAdmin = userRole === "ADMIN";
  const canChooseCompany = (isSuperAdmin || isAdmin) && !userCompanyId;

  // Refs
  const fileInputRef = useRef(null);
  const detailsInputRef = useRef(null);

  // Fetch product data if in edit mode
  const {
    data: existingProductResp,
    isLoading: isProductLoading,
  } = useFullProduct(id, { enabled: isEdit });
  const existingProduct = existingProductResp?.data || null;

  // Dropdown relations queries
  const { data: companiesResp } = useCompanies({ limit: 100, status: "active" });
  const companies = unwrapData(companiesResp);

  const [companyId, setCompanyId] = useState("");
  const effectiveCompanyId = canChooseCompany
    ? (companyId ? String(companyId) : "")
    : userCompanyId
    ? String(userCompanyId)
    : "";

  const { data: categoriesResp } = useCategories({
    company_id: effectiveCompanyId ? Number(effectiveCompanyId) : undefined,
    limit: 100,
    is_active: true,
  });
  const categories = unwrapData(categoriesResp);

  const { data: subcategoriesResp } = useSubcategories({
    company_id: effectiveCompanyId ? Number(effectiveCompanyId) : undefined,
    limit: 100,
    is_active: true,
  });
  const allSubcategories = unwrapData(subcategoriesResp);

  const { data: brandsPaginatedResp } = useBrands({
    company_id: effectiveCompanyId ? Number(effectiveCompanyId) : undefined,
    limit: 100,
    is_active: true,
  });
  const { data: brandsAllResp } = useAllBrands({
    company_id: effectiveCompanyId ? Number(effectiveCompanyId) : undefined,
    is_active: true,
  });
  const brands = useMemo(() => {
    const list = unwrapData(brandsPaginatedResp);
    if (list.length > 0) return list;
    return unwrapData(brandsAllResp);
  }, [brandsPaginatedResp, brandsAllResp]);

  const { data: typesResp } = useProductTypes({
    company_id: effectiveCompanyId ? Number(effectiveCompanyId) : undefined,
    limit: 100,
    is_active: true,
  });
  const { data: allTypesResp } = useAllProductTypes({
    company_id: effectiveCompanyId ? Number(effectiveCompanyId) : undefined,
    is_active: true,
  });
  const productTypes = useMemo(() => {
    const list = unwrapData(typesResp);
    if (list.length > 0) return list;
    return unwrapData(allTypesResp);
  }, [typesResp, allTypesResp]);

  const { data: unitsResp } = useUnits({
    company_id: effectiveCompanyId ? Number(effectiveCompanyId) : undefined,
    limit: 100,
    is_active: true,
  });
  const { data: allUnitsResp } = useAllUnits({
    company_id: effectiveCompanyId ? Number(effectiveCompanyId) : undefined,
    is_active: true,
  });
  const units = useMemo(() => {
    const list = unwrapData(unitsResp);
    if (list.length > 0) return list;
    return unwrapData(allUnitsResp);
  }, [unitsResp, allUnitsResp]);

  const { data: taxesResp } = useTaxes({
    company_id: effectiveCompanyId ? Number(effectiveCompanyId) : undefined,
    limit: 100,
    is_active: true,
  });
  const rawTaxes = unwrapData(taxesResp);

  // Sort taxes logically by rate ascending (0%, 5%, 12%, 18%, 28%)
  const sortedTaxes = useMemo(() => {
    return [...rawTaxes].sort((a, b) => Number(a.rate || 0) - Number(b.rate || 0));
  }, [rawTaxes]);

  const { data: colorsResp } = useAllColors({
    company_id: effectiveCompanyId ? Number(effectiveCompanyId) : undefined,
  });
  const colors = unwrapData(colorsResp);

  const { data: materialsResp } = useAllMaterials({
    company_id: effectiveCompanyId ? Number(effectiveCompanyId) : undefined,
  });
  const materials = unwrapData(materialsResp);

  const { data: sizesResp } = useAllSizes({
    company_id: effectiveCompanyId ? Number(effectiveCompanyId) : undefined,
  });
  const sizes = unwrapData(sizesResp);

  const { data: sizeGroupsResp } = useAllSizeGroups({
    company_id: effectiveCompanyId ? Number(effectiveCompanyId) : undefined,
  });
  const sizeGroups = unwrapData(sizeGroupsResp);

  // React Query Client for master data invalidation/refresh
  const queryClient = useQueryClient();
  const [isRefreshingLookups, setIsRefreshingLookups] = useState(false);

  const handleRefreshLookups = async () => {
    setIsRefreshingLookups(true);
    try {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.sizes.all }),
        queryClient.invalidateQueries({ queryKey: queryKeys.sizeGroups.all }),
        queryClient.invalidateQueries({ queryKey: queryKeys.categories.all }),
        queryClient.invalidateQueries({ queryKey: queryKeys.subcategories.all }),
        queryClient.invalidateQueries({ queryKey: queryKeys.brands.all }),
        queryClient.invalidateQueries({ queryKey: queryKeys.productTypes.all }),
        queryClient.invalidateQueries({ queryKey: queryKeys.units.all }),
        queryClient.invalidateQueries({ queryKey: queryKeys.colors.all }),
        queryClient.invalidateQueries({ queryKey: queryKeys.materials.all }),
        queryClient.invalidateQueries({ queryKey: queryKeys.taxes.all }),
      ]);
      toast.success("Master catalog lookups refreshed with latest data!");
    } catch {
      toast.error("Failed to refresh lookups.");
    } finally {
      setIsRefreshingLookups(false);
    }
  };

  // Mutations
  const createProductMutation = useCreateProduct();
  const updateProductMutation = useUpdateProduct();
  const createCategoryMutation = useCreateCategory();
  const createBrandMutation = useCreateBrand();
  const createUnitMutation = useCreateUnit();
  const createSizeGroupMutation = useCreateSizeGroup();
  const createSizeMutation = useCreateSize();
  const isSaving =
    createProductMutation.isPending ||
    updateProductMutation.isPending ||
    createCategoryMutation.isPending ||
    createBrandMutation.isPending ||
    createUnitMutation.isPending ||
    createSizeGroupMutation.isPending ||
    createSizeMutation.isPending;

  /* -------------------------------------------------------------------------- */
  /* FORM STATE: STRICT POSTGRES SCHEMA ORDER                                  */
  /* -------------------------------------------------------------------------- */

  // 1. Product Master Fields
  const [productCode, setProductCode] = useState("");
  const [productName, setProductName] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [subcategoryId, setSubcategoryId] = useState("");
  const [brandId, setBrandId] = useState("");
  const [productTypeId, setProductTypeId] = useState("");
  const [shortDescription, setShortDescription] = useState("");
  const [description, setDescription] = useState("");
  const [manufacturerName, setManufacturerName] = useState("");
  const [manufacturerPartNo, setManufacturerPartNo] = useState("");
  const [defaultUnitId, setDefaultUnitId] = useState("");
  const [sizeGroupId, setSizeGroupId] = useState("");
  const [isVariantProduct, setIsVariantProduct] = useState(true);
  const [trackStock, setTrackStock] = useState(true);
  const [allowNegativeStock, setAllowNegativeStock] = useState(false);
  const [isActive, setIsActive] = useState(true);
  const [codeManuallyEdited, setCodeManuallyEdited] = useState(Boolean(isEdit));

  // Global Barcode Settings
  const [barcodeSettings, setBarcodeSettings] = useState({
    auto_generate: true,
    barcode_type: "INTERNAL",
  });

  // Fast Bulk Fill Bar (Convenience tool to apply pricing to all variants at once)
  const [bulkRetailPrice, setBulkRetailPrice] = useState("");
  const [bulkMrp, setBulkMrp] = useState("");
  const [bulkPurchasePrice, setBulkPurchasePrice] = useState("");
  const [bulkTaxId, setBulkTaxId] = useState("");

  // 2. Variants List (with nested prices, barcodes, and images)
  const [variants, setVariants] = useState([]);
  const [expandedVariantIdx, setExpandedVariantIdx] = useState(0);
  const [variantUrlOpen, setVariantUrlOpen] = useState({});
  const [variantActiveImgIdx, setVariantActiveImgIdx] = useState({});
  const [variantUrlInputText, setVariantUrlInputText] = useState({});

  // Multi-Size & Matrix Variant Generator State
  const [showMatrixGen, setShowMatrixGen] = useState(false);
  const [matrixGen, setMatrixGen] = useState({
    sizeGroupId: "",
    selectedSizes: [],
    selectedColors: [],
    materialId: "",
    retailPrice: "",
    mrp: "",
    purchasePrice: "",
  });

  // 3. Primary Product Showcase Image & Gallery Strip (Matching User Reference Image 3)
  const [showcaseImages, setShowcaseImages] = useState([]);
  const [activeShowcaseIdx, setActiveShowcaseIdx] = useState(0);
  const [showPrimaryUrlInput, setShowPrimaryUrlInput] = useState(false);
  const [primaryImageUrlInput, setPrimaryImageUrlInput] = useState("");

  // In-page quick master creation modals
  const [categoryModalOpen, setCategoryModalOpen] = useState(false);
  const [brandModalOpen, setBrandModalOpen] = useState(false);
  const [unitModalOpen, setUnitModalOpen] = useState(false);
  const [sizeGroupModalOpen, setSizeGroupModalOpen] = useState(false);
  const [sizeModalOpen, setSizeModalOpen] = useState(false);

  // Validation errors
  const [errors, setErrors] = useState({});

  // Filter subcategories by category
  const filteredSubcategories = useMemo(() => {
    if (!categoryId) return allSubcategories;
    return allSubcategories.filter(
      (sub) => String(sub.category_id || sub.categoryId) === String(categoryId)
    );
  }, [allSubcategories, categoryId]);

  const getSizeGroupIdFromSize = (s) => {
    return String(
      s?.size_group_id ??
      s?.sizeGroupId ??
      s?.size_group?.id ??
      s?.sizeGroup?.id ??
      s?.groupId ??
      s?.group_id ??
      ""
    );
  };

  // Filter sizes strictly by selected Size Group (when selected)
  const filteredSizes = useMemo(() => {
    if (!sizeGroupId) return sizes;
    return sizes.filter((s) => getSizeGroupIdFromSize(s) === String(sizeGroupId));
  }, [sizes, sizeGroupId]);

  const handleSizeGroupChange = (val) => {
    setSizeGroupId(val);
    setVariants((prev) =>
      prev.map((v) => {
        const isCurrentSizeValid =
          !val ||
          sizes.some(
            (s) =>
              String(s.id) === String(v.size_id) &&
              getSizeGroupIdFromSize(s) === String(val)
          );
        const nextSizeId = isCurrentSizeValid ? v.size_id : "";
        let nextVariantName = v.variant_name;
        if (!nextSizeId && v.size_id) {
          const cObj = colors.find((c) => String(c.id) === String(v.color_id));
          const cName = cObj ? getColorName(cObj) : "";
          nextVariantName = cName || (v.variant_code ? `Variant ${v.variant_code}` : "Variant");
        }
        return {
          ...v,
          size_group_id: val || "",
          size_id: nextSizeId,
          variant_name: nextVariantName,
        };
      })
    );
  };

  // Default setup in create mode (Category & Unit remain unselected by default)
  useEffect(() => {
    if (!isEdit) {
      if (variants.length === 0) {
        setVariants([
          {
            key: uid(),
            sku: "",
            variant_code: "DEF",
            variant_name: "Default Variant",
            size_group_id: "",
            size_id: "",
            color_id: "",
            material_id: "",
            unit_id: "",
            model_no: "",
            style_code: "",
            weight: "",
            image_url: "",
            images: [],
            track_stock: true,
            allow_negative_stock: false,
            is_default: true,
            is_active: true,
            prices: [
              {
                price_type: "RETAIL",
                purchase_price: "",
                cost_price: "",
                mrp: "",
                selling_price: "",
                min_selling_price: "",
                currency_code: "INR",
              },
            ],
            taxes: [],
            barcodes: [],
          },
        ]);
      }
    }
  }, [isEdit, categories, units]);

  // Pre-fill existing data in edit mode
  useEffect(() => {
    if (isEdit && existingProduct) {
      const p = existingProduct.product || existingProduct;
      setProductName(p.product_name || p.productName || "");
      setProductCode(p.product_code || p.productCode || "");
      setShortDescription(p.short_description || "");
      setDescription(p.description || "");
      setCompanyId(String(p.company_id || p.companyId || ""));
      setCategoryId(p.category_id ? String(p.category_id) : "");
      setSubcategoryId(p.subcategory_id ? String(p.subcategory_id) : "");
      setBrandId(p.brand_id ? String(p.brand_id) : "");
      setProductTypeId(p.product_type_id ? String(p.product_type_id) : "");
      setDefaultUnitId(p.default_unit_id ? String(p.default_unit_id) : p.defaultUnitId ? String(p.defaultUnitId) : "");
      const resolvedSizeGroupId = p.size_group_id
        ? String(p.size_group_id)
        : p.sizeGroupId
        ? String(p.sizeGroupId)
        : p.size_group?.id
        ? String(p.size_group.id)
        : p.sizeGroup?.id
        ? String(p.sizeGroup.id)
        : "";
      setSizeGroupId(resolvedSizeGroupId);
      setManufacturerName(p.manufacturer_name || p.manufacturerName || "");
      setManufacturerPartNo(p.manufacturer_part_no || p.manufacturerPartNo || "");
      setIsVariantProduct(p.is_variant_product !== undefined ? Boolean(p.is_variant_product) : true);
      setTrackStock(p.track_stock !== undefined ? Boolean(p.track_stock) : true);
      setAllowNegativeStock(p.allow_negative_stock !== undefined ? Boolean(p.allow_negative_stock) : false);
      setIsActive(p.is_active !== undefined ? Boolean(p.is_active) : true);

      // Pre-fill product showcase image and gallery (Image 3)
      const existingImages = existingProduct.images || [];
      const prodImages = existingImages.filter((im) => !im.variant_id);
      if (prodImages.length > 0) {
        setShowcaseImages(
          prodImages.map((im) => ({
            image_url: im.image_url,
            alt_text: im.alt_text || "Showcase",
          }))
        );
        setActiveShowcaseIdx(0);
      } else if (existingImages.length > 0) {
        setShowcaseImages([
          {
            image_url: existingImages[0].image_url,
            alt_text: existingImages[0].alt_text || "Showcase",
          },
        ]);
        setActiveShowcaseIdx(0);
      }

      // Pre-fill variants
      const existingVariants = existingProduct.variants || [];
      if (existingVariants.length > 0) {
        setVariants(
          existingVariants.map((v) => {
            const vImgs = existingImages.filter((im) => im.variant_id === v.id);
            const imgUrls = vImgs.map((im) => im.image_url).filter(Boolean);
            const vImg = vImgs[0] || existingImages.find((im) => im.variant_id === v.id);
            const firstItem = Array.isArray(v.items) && v.items.length > 0 ? v.items[0] : null;
            const vSizeGroupId = v.size_group_id
              ? String(v.size_group_id)
              : v.sizeGroupId
              ? String(v.sizeGroupId)
              : firstItem?.size_group_id
              ? String(firstItem.size_group_id)
              : firstItem?.sizeGroupId
              ? String(firstItem.sizeGroupId)
              : v.size?.size_group_id
              ? String(v.size.size_group_id)
              : v.size?.sizeGroupId
              ? String(v.size.sizeGroupId)
              : v.size_group?.id
              ? String(v.size_group.id)
              : resolvedSizeGroupId;
            const vSizeId = v.size_id
              ? String(v.size_id)
              : v.sizeId
              ? String(v.sizeId)
              : firstItem?.size_id
              ? String(firstItem.size_id)
              : firstItem?.sizeId
              ? String(firstItem.sizeId)
              : v.size?.id
              ? String(v.size.id)
              : "";
            const vSku = v.sku || firstItem?.sku || "";
            const itemSizeIds = Array.isArray(v.items) && v.items.length > 0
              ? Array.from(new Set(v.items.map((it) => String(it.size_id || it.sizeId)).filter(Boolean)))
              : (vSizeId ? [vSizeId] : []);

            return {
              key: uid(),
              id: v.id,
              sku: vSku,
              variant_code: v.variant_code || v.variantCode || "",
              variant_name: v.variant_name || v.variantName || "",
              size_group_id: vSizeGroupId,
              size_id: vSizeId,
              selected_size_ids: itemSizeIds,
              items: v.items || [],
              color_id: v.color_id ? String(v.color_id) : v.colorId ? String(v.colorId) : v.color?.id ? String(v.color.id) : "",
              material_id: v.material_id ? String(v.material_id) : v.materialId ? String(v.materialId) : v.material?.id ? String(v.material.id) : "",
              unit_id: v.unit_id ? String(v.unit_id) : v.unitId ? String(v.unitId) : p.default_unit_id ? String(p.default_unit_id) : "",
              model_no: v.model_no || "",
              style_code: v.style_code || "",
              weight: v.weight !== null && v.weight !== undefined ? String(v.weight) : "",
              images: imgUrls.length > 0 ? imgUrls : vImg ? [vImg.image_url] : [],
              image_url: imgUrls[0] || (vImg ? vImg.image_url : ""),
              track_stock: Boolean(v.track_stock),
              allow_negative_stock: Boolean(v.allow_negative_stock),
              is_default: Boolean(v.is_default),
              is_active: v.is_active !== undefined ? Boolean(v.is_active) : true,
              prices: (() => {
                const rawPrices = Array.isArray(v.prices) ? v.prices : [];
                if (rawPrices.length === 0) {
                  return [
                    {
                      price_type: "RETAIL",
                      purchase_price: "",
                      cost_price: "",
                      mrp: "",
                      selling_price: "",
                      min_selling_price: "",
                      currency_code: "INR",
                    },
                  ];
                }
                const byTier = new Map();
                for (const pr of rawPrices) {
                  const pt = (pr.price_type || "RETAIL").toUpperCase();
                  const cur = byTier.get(pt);
                  if (!cur || (!cur.is_active && pr.is_active)) {
                    byTier.set(pt, {
                      id: pr.id,
                      price_type: pt,
                      purchase_price: pr.purchase_price != null ? String(pr.purchase_price) : "",
                      cost_price: pr.cost_price != null ? String(pr.cost_price) : "",
                      mrp: pr.mrp != null ? String(pr.mrp) : "",
                      selling_price: pr.selling_price != null ? String(pr.selling_price) : "",
                      min_selling_price: pr.min_selling_price != null ? String(pr.min_selling_price) : "",
                      currency_code: pr.currency_code || "INR",
                      is_active: pr.is_active !== false,
                    });
                  }
                }
                return Array.from(byTier.values());
              })(),
              taxes: v.taxes || [],
              barcodes: (() => {
                const rawBc = Array.isArray(v.barcodes) ? v.barcodes : [];
                if (rawBc.length === 0) return [];
                const primaryBc = rawBc.find((b) => b.is_primary) || rawBc[0];
                return primaryBc
                  ? [
                      {
                        ...primaryBc,
                        orig_barcode: primaryBc.barcode,
                        orig_barcode_type: primaryBc.barcode_type,
                      },
                    ]
                  : [];
              })(),
            };
          })
        );
      }
    }
  }, [isEdit, existingProduct]);

  // Fashion retail meaningful product code generator
  // Examples: "PF-MEN-001", "PF-SAR-001", "PF-KUR-001", "PF-LEH-001", "PF-MEN-SHI-001"
  const generateMeaningfulCode = (name = productName, catId = categoryId) => {
    const selectedCat = categories.find((c) => String(c.id) === String(catId));
    let catSegment = "";
    if (selectedCat) {
      const catText = (
        selectedCat.categoryCode ||
        selectedCat.category_code ||
        selectedCat.categoryName ||
        selectedCat.category_name ||
        ""
      ).toUpperCase();

      if (catText.includes("MEN")) catSegment = "MEN";
      else if (catText.includes("WOMEN") || catText.includes("LADIES")) catSegment = "WOM";
      else if (catText.includes("KID")) catSegment = "KID";
      else if (catText.includes("SAR")) catSegment = "SAR";
      else if (catText.includes("KUR")) catSegment = "KUR";
      else if (catText.includes("LEH")) catSegment = "LEH";
      else if (catText.includes("DUP")) catSegment = "DUP";
      else if (catText.includes("SHI")) catSegment = "SHI";
      else if (catText.includes("FOOT") || catText.includes("SHOE")) catSegment = "SHO";
      else {
        const clean = catText.replace(/[^A-Z0-9]/g, "");
        catSegment = clean.slice(0, 3) || "APP";
      }
    }

    let itemSegment = "";
    if (name && name.trim()) {
      const words = name.trim().replace(/['’]/g, "").split(/\s+/).filter(Boolean);
      const fashionKeywords = {
        SHIRT: "SHI",
        TSHIRT: "TSH",
        TEE: "TEE",
        SAREE: "SAR",
        PANT: "PNT",
        JEANS: "JNS",
        TROUSER: "TRS",
        JACKET: "JAC",
        BLAZER: "BLZ",
        KURTI: "KUR",
        KURTA: "KUR",
        LEHENGA: "LEH",
        CHOLI: "CHO",
        SUIT: "SUT",
        DRESS: "DRS",
        GOWN: "GWN",
        DUPATTA: "DUP",
        SHOE: "SHO",
        SNEAKER: "SNK",
      };

      for (const w of words) {
        const cleanWord = w.toUpperCase().replace(/[^A-Z]/g, "");
        for (const [kw, abbrev] of Object.entries(fashionKeywords)) {
          if (cleanWord.includes(kw) && catSegment !== abbrev) {
            itemSegment = abbrev;
            break;
          }
        }
        if (itemSegment) break;
      }

      if (!itemSegment && !catSegment && words.length > 0) {
        const firstWord = words[0].toUpperCase().replace(/[^A-Z]/g, "");
        itemSegment = firstWord.slice(0, 3);
      }
    }

    const segments = ["PF", catSegment, itemSegment].filter(Boolean);
    if (segments.length === 1) segments.push("ART");
    segments.push("001");
    return segments.join("-");
  };

  // Meaningful code generation on name change
  const handleNameChange = (val) => {
    setProductName(val);
    if (!isEdit && !codeManuallyEdited) {
      const generatedCode = generateMeaningfulCode(val, categoryId);
      setProductCode(generatedCode);

      // Auto update SKU on first variant
      setVariants((prev) =>
        prev.map((v, i) =>
          i === 0 && (!v.sku || v.sku.startsWith("PF-"))
            ? { ...v, sku: `${generatedCode}-DEF` }
            : v
        )
      );
    }
    if (errors.productName) {
      setErrors((prev) => ({ ...prev, productName: null }));
    }
  };

  /* -------------------------------------------------------------------------- */
  /* Variant Operations                                                         */
  /* -------------------------------------------------------------------------- */

  const addVariant = () => {
    const nextIdx = variants.length + 1;
    const baseCode = productCode || "PF-PROD";
    const initialSizes = filteredSizes.length > 0 ? filteredSizes.map((s) => String(s.id)) : [];
    const newV = {
      key: uid(),
      sku: `${baseCode}-VAR-${String(nextIdx).padStart(2, "0")}`,
      variant_code: `V${nextIdx}`,
      variant_name: `Variant ${nextIdx}`,
      size_group_id: sizeGroupId || "",
      size_id: initialSizes[0] || "",
      selected_size_ids: initialSizes,
      color_id: "",
      material_id: "",
      unit_id: defaultUnitId || "",
      model_no: "",
      style_code: "",
      weight: "",
      image_url: "",
      images: [],
      track_stock: trackStock,
      allow_negative_stock: allowNegativeStock,
      is_default: variants.length === 0,
      is_active: true,
      prices: [
        {
          price_type: "RETAIL",
          purchase_price: bulkPurchasePrice || "",
          cost_price: "",
          mrp: bulkMrp || "",
          selling_price: bulkRetailPrice || "",
          min_selling_price: "",
          currency_code: "INR",
        },
      ],
      taxes: bulkTaxId ? [{ tax_id: Number(bulkTaxId), is_primary: true }] : [],
      barcodes: [],
    };
    setVariants((prev) => [...prev, newV]);
    setExpandedVariantIdx(variants.length);
  };

  const removeVariant = (index) => {
    if (variants.length <= 1) {
      toast.error("A product must contain at least one variant.");
      return;
    }
    setVariants((prev) => {
      const next = prev.filter((_, i) => i !== index);
      if (!next.some((v) => v.is_default) && next.length > 0) {
        next[0].is_default = true;
      }
      return next;
    });
    setExpandedVariantIdx(0);
  };

  // Toggle a single size in a specific variant (multi-size inside 1 variant)
  const handleToggleVariantSize = (varIdx, sizeId) => {
    const sId = String(sizeId);
    setVariants((prev) =>
      prev.map((v, i) => {
        if (i !== varIdx) return v;
        const currentSelected = Array.isArray(v.selected_size_ids) && v.selected_size_ids.length > 0
          ? v.selected_size_ids.map(String)
          : (v.size_id ? [String(v.size_id)] : []);

        const exists = currentSelected.includes(sId);
        const nextSelected = exists
          ? currentSelected.filter((id) => id !== sId)
          : [...currentSelected, sId];

        return {
          ...v,
          selected_size_ids: nextSelected,
          size_id: nextSelected[0] || "",
        };
      })
    );
  };

  // Select all or clear all sizes for a variant
  const handleSelectAllSizesForVariant = (varIdx, groupSizes) => {
    if (!groupSizes || groupSizes.length === 0) return;
    setVariants((prev) =>
      prev.map((v, i) => {
        if (i !== varIdx) return v;
        const currentSelected = Array.isArray(v.selected_size_ids) ? v.selected_size_ids.map(String) : [];
        const allIds = groupSizes.map((s) => String(s.id));
        const allSelected = allIds.every((id) => currentSelected.includes(id));
        const nextSelected = allSelected ? [] : allIds;
        return {
          ...v,
          selected_size_ids: nextSelected,
          size_id: nextSelected[0] || "",
        };
      })
    );
  };

  const updateVariantField = (index, field, value) => {
    setVariants((prev) =>
      prev.map((v, i) => {
        if (i !== index) return v;
        const updated = { ...v, [field]: value };

        // When size changes, automatically inherit its size group if not explicitly assigned
        if (field === "size_id") {
          const sObj = sizes.find((s) => String(s.id) === String(value));
          if (sObj) {
            const sizeGrpId = getSizeGroupIdFromSize(sObj);
            if (sizeGrpId) {
              updated.size_group_id = sizeGrpId;
            }
          }
        }

        // Auto compose variant name, variant code and SKU when color changes
        if (field === "color_id") {
          const cObj = colors.find((c) => String(c.id) === String(value));
          const cName = cObj ? getColorName(cObj) : "";
          const cCode = cObj?.colorCode || cObj?.color_code || (cName ? cName.slice(0, 3).toUpperCase() : "");

          if (cName) {
            updated.variant_name = cName;
          }

          if (cCode) {
            updated.variant_code = cCode;
            const base = productCode || "PF-PROD";
            updated.sku = `${base}-${cCode}`;
          }
        }
        return updated;
      })
    );
  };

  const setDefaultVariant = (index) => {
    setVariants((prev) =>
      prev.map((v, i) => ({ ...v, is_default: i === index }))
    );
  };

  // Variant Prices Operations
  const updateVariantPrice = (varIdx, priceIdx, field, value) => {
    setVariants((prev) =>
      prev.map((v, i) => {
        if (i !== varIdx) return v;
        const newPrices = [...v.prices];
        newPrices[priceIdx] = { ...newPrices[priceIdx], [field]: value };
        return { ...v, prices: newPrices };
      })
    );
  };

  const addVariantPriceTier = (varIdx) => {
    setVariants((prev) =>
      prev.map((v, i) => {
        if (i !== varIdx) return v;
        const existingTypes = v.prices.map((p) => p.price_type);
        const nextType = PRICE_TYPES.find((pt) => !existingTypes.includes(pt)) || "SPECIAL";
        return {
          ...v,
          prices: [
            ...v.prices,
            {
              price_type: nextType,
              purchase_price: v.prices[0]?.purchase_price || "",
              cost_price: v.prices[0]?.cost_price || "",
              mrp: v.prices[0]?.mrp || "",
              selling_price: "",
              min_selling_price: "",
              currency_code: "INR",
            },
          ],
        };
      })
    );
  };

  const removeVariantPriceTier = (varIdx, priceIdx) => {
    setVariants((prev) =>
      prev.map((v, i) => {
        if (i !== varIdx) return v;
        if (v.prices.length <= 1) {
          toast.error("Each variant requires at least one price tier (e.g. RETAIL).");
          return v;
        }
        return {
          ...v,
          prices: v.prices.filter((_, pi) => pi !== priceIdx),
        };
      })
    );
  };

  // Bulk Apply Baseline Price to all variants
  const handleApplyBulkRates = () => {
    if (!bulkRetailPrice && !bulkMrp && !bulkTaxId) {
      toast.error("Enter a Retail Price or MRP in the quick-fill bar first.");
      return;
    }
    setVariants((prev) =>
      prev.map((v) => ({
        ...v,
        prices: v.prices.map((p, idx) =>
          idx === 0
            ? {
                ...p,
                selling_price: bulkRetailPrice || p.selling_price,
                mrp: bulkMrp || p.mrp,
                purchase_price: bulkPurchasePrice || p.purchase_price,
              }
            : p
        ),
        taxes: bulkTaxId ? [{ tax_id: Number(bulkTaxId), is_primary: true }] : v.taxes,
      }))
    );
    toast.success("Applied rates to all variants!");
  };

  // ---------------------------------------------------------------------------
  // Multi-Size & Matrix Variant Generators
  // ---------------------------------------------------------------------------

  // Toggle a size inside the currently active variant (does NOT duplicate the variant card!)
  const handleToggleSizeVariant = (sizeObj) => {
    const targetSizeId = String(sizeObj.id);
    const targetVarIdx = expandedVariantIdx !== null && expandedVariantIdx < variants.length ? expandedVariantIdx : 0;
    handleToggleVariantSize(targetVarIdx, targetSizeId);
    const sName = getSizeName(sizeObj);
    toast.info(`Updated size "${sName}" for current variant`);
  };

  // Batch select all sizes from the selected Size Group into the current variant
  const handleAddAllSizesFromGroup = (groupSizes) => {
    if (!groupSizes || groupSizes.length === 0) return;
    const targetVarIdx = expandedVariantIdx !== null && expandedVariantIdx < variants.length ? expandedVariantIdx : 0;
    const allIds = groupSizes.map((s) => String(s.id));
    setVariants((prev) =>
      prev.map((v, i) => {
        if (i !== targetVarIdx) return v;
        return {
          ...v,
          selected_size_ids: allIds,
          size_id: allIds[0] || "",
          size_group_id: sizeGroupId || v.size_group_id || "",
        };
      })
    );
    toast.success(`Selected all ${groupSizes.length} sizes for current variant`);
  };

  // Matrix Variant Generator: 1 Variant Per Color, with ALL Selected Sizes inside each Color variant!
  const handleGenerateMatrixVariants = () => {
    const chosenSizeIds = matrixGen.selectedSizes.map(String);
    const chosenColorIds = matrixGen.selectedColors.map(String);

    if (chosenSizeIds.length === 0 && chosenColorIds.length === 0) {
      toast.error("Select at least one Size or Color to generate variants.");
      return;
    }

    const targetColors = chosenColorIds.length
      ? colors.filter((c) => chosenColorIds.includes(String(c.id)))
      : [null];

    const base = productCode || "PF-PROD";
    const existingColorIds = new Set(variants.map((v) => String(v.color_id || "")).filter(Boolean));

    const created = [];
    targetColors.forEach((c, idx) => {
      const cId = c ? String(c.id) : "";
      if (cId && existingColorIds.has(cId)) {
        // Skip duplicate color to prevent multiple cards for the same color!
        return;
      }

      const cName = c ? getColorName(c) : "";
      const cCode = c ? (c.colorCode || c.color_code || (cName ? cName.slice(0, 3).toUpperCase() : "")) : `V${idx + 1}`;
      const vName = cName || (chosenSizeIds.length > 0 ? "Default Variant" : `Variant ${idx + 1}`);

      created.push({
        key: uid(),
        sku: `${base}-${cCode}`.toUpperCase(),
        variant_code: cCode.toUpperCase(),
        variant_name: vName,
        size_group_id: matrixGen.sizeGroupId || sizeGroupId || "",
        selected_size_ids: [...chosenSizeIds],
        size_id: chosenSizeIds[0] || "",
        color_id: cId,
        material_id: matrixGen.materialId || "",
        unit_id: defaultUnitId || "",
        model_no: "",
        style_code: "",
        weight: "",
        image_url: "",
        images: [],
        track_stock: trackStock,
        allow_negative_stock: allowNegativeStock,
        is_default: variants.length === 0 && idx === 0,
        is_active: true,
        prices: [
          {
            price_type: "RETAIL",
            purchase_price: matrixGen.purchasePrice || bulkPurchasePrice || "",
            cost_price: "",
            mrp: matrixGen.mrp || bulkMrp || "",
            selling_price: matrixGen.retailPrice || bulkRetailPrice || "",
            min_selling_price: "",
            currency_code: "INR",
          },
        ],
        taxes: bulkTaxId ? [{ tax_id: Number(bulkTaxId), is_primary: true }] : [],
        barcodes: [],
      });
    });

    if (created.length === 0) {
      toast.info("All selected colors already have variants configured.");
      return;
    }

    setVariants((prev) => {
      let result = [...prev];
      if (
        result.length === 1 &&
        (!result[0].selected_size_ids || result[0].selected_size_ids.length === 0) &&
        !result[0].size_id &&
        !result[0].color_id &&
        (!result[0].images || result[0].images.length === 0)
      ) {
        created[0].is_default = true;
        result = created;
      } else {
        result = [...result, ...created];
      }
      if (!result.some((v) => v.is_default) && result.length > 0) {
        result[0].is_default = true;
      }
      return result;
    });

    setShowMatrixGen(false);
    setExpandedVariantIdx(0);
    toast.success(`Created ${created.length} color variant(s) with ${chosenSizeIds.length} sizes each!`);
  };

  // Variant Image operations (supporting gallery array of photos matching reference mockup)
  const handleVariantImagesUpload = (varIdx, fileList) => {
    if (!fileList || fileList.length === 0) return;
    const newItems = Array.from(fileList).map((f) => ({
      image_url: URL.createObjectURL(f),
      file: f,
    }));
    setVariants((prev) =>
      prev.map((v, i) => {
        if (i !== varIdx) return v;
        const currentImgs = Array.isArray(v.images)
          ? [...v.images]
          : v.image_url
          ? [{ image_url: v.image_url }]
          : [];
        const combined = [...currentImgs, ...newItems];
        return {
          ...v,
          images: combined,
          image_url: combined[0]?.image_url || combined[0] || "",
        };
      })
    );
    // Switch active preview to the newest photo
    setVariantActiveImgIdx((prev) => {
      const currentLen = (variants[varIdx]?.images || []).length;
      return {
        ...prev,
        [varIdx]: Math.max(0, currentLen + newItems.length - 1),
      };
    });
  };

  const handleAddVariantImageUrl = (varIdx, url) => {
    if (!url || !url.trim()) return;
    const clean = url.trim();
    setVariants((prev) =>
      prev.map((v, i) => {
        if (i !== varIdx) return v;
        const currentImgs = Array.isArray(v.images)
          ? [...v.images]
          : v.image_url
          ? [{ image_url: v.image_url }]
          : [];
        const combined = [...currentImgs, { image_url: clean }];
        return {
          ...v,
          images: combined,
          image_url: combined[0]?.image_url || clean,
        };
      })
    );
    setVariantActiveImgIdx((prev) => ({
      ...prev,
      [varIdx]: (variants[varIdx]?.images || []).length,
    }));
  };

  const handleRemoveVariantImage = (varIdx, imgIdx) => {
    setVariants((prev) =>
      prev.map((v, i) => {
        if (i !== varIdx) return v;
        const currentImgs = Array.isArray(v.images)
          ? [...v.images]
          : v.image_url
          ? [{ image_url: v.image_url }]
          : [];
        const filtered = currentImgs.filter((_, idx) => idx !== imgIdx);
        return {
          ...v,
          images: filtered,
          image_url: filtered[0]?.image_url || filtered[0] || "",
        };
      })
    );
    setVariantActiveImgIdx((prev) => {
      const current = prev[varIdx] || 0;
      return {
        ...prev,
        [varIdx]: Math.max(0, current >= imgIdx ? current - 1 : current),
      };
    });
  };

  const handleReplaceVariantImage = (varIdx, imgIdx, file) => {
    if (!file) return;
    const newUrl = URL.createObjectURL(file);
    setVariants((prev) =>
      prev.map((v, i) => {
        if (i !== varIdx) return v;
        const currentImgs = Array.isArray(v.images)
          ? [...v.images]
          : v.image_url
          ? [{ image_url: v.image_url }]
          : [];
        const updated = [...currentImgs];
        updated[imgIdx] = { image_url: newUrl, file };
        return {
          ...v,
          images: updated,
          image_url: imgIdx === 0 ? newUrl : (v.image_url || updated[0]?.image_url),
        };
      })
    );
    toast.success("Variant photo replaced!");
  };

  const handleSetCoverVariantImage = (varIdx, imgIdx) => {
    setVariants((prev) =>
      prev.map((v, i) => {
        if (i !== varIdx) return v;
        const currentImgs = Array.isArray(v.images)
          ? [...v.images]
          : v.image_url
          ? [{ image_url: v.image_url }]
          : [];
        if (!currentImgs[imgIdx]) return v;
        const selected = currentImgs[imgIdx];
        const remaining = currentImgs.filter((_, idx) => idx !== imgIdx);
        const reordered = [selected, ...remaining];
        return {
          ...v,
          images: reordered,
          image_url: selected?.image_url || selected,
        };
      })
    );
    setVariantActiveImgIdx((prev) => ({
      ...prev,
      [varIdx]: 0,
    }));
    toast.success("Set as variant cover photo!");
  };

  // Catalog Showcase Image operations (Image 3)
  const handleCatalogImagesUpload = (fileList) => {
    if (!fileList || fileList.length === 0) return;
    const newItems = Array.from(fileList).map((f) => ({
      image_url: URL.createObjectURL(f),
      alt_text: productName || "Catalog Showcase Photo",
      file: f,
    }));
    setShowcaseImages((prev) => {
      const combined = [...prev, ...newItems];
      return combined;
    });
    setActiveShowcaseIdx(showcaseImages.length);
  };

  const handleAddCatalogImageUrl = (url) => {
    if (!url || !url.trim()) return;
    const clean = url.trim();
    setShowcaseImages((prev) => [
      ...prev,
      { image_url: clean, alt_text: productName || "Catalog Showcase Photo" },
    ]);
    setActiveShowcaseIdx(showcaseImages.length);
    setPrimaryImageUrlInput("");
    setShowPrimaryUrlInput(false);
  };

  const handleRemoveShowcaseImage = (idx) => {
    setShowcaseImages((prev) => prev.filter((_, i) => i !== idx));
    setActiveShowcaseIdx((prev) => Math.max(0, prev >= idx ? prev - 1 : prev));
  };

  const handleSetCoverCatalogImage = (idx) => {
    setShowcaseImages((prev) => {
      if (!prev[idx]) return prev;
      const selected = prev[idx];
      const remaining = prev.filter((_, i) => i !== idx);
      return [selected, ...remaining];
    });
    setActiveShowcaseIdx(0);
    toast.success("Set as catalog cover photo!");
  };

  // Duplicate / Clone Variant for another color
  const duplicateVariant = (index) => {
    const source = variants[index];
    if (!source) return;
    const nextIdx = variants.length + 1;
    const baseCode = productCode || "PF-PROD";
    const cloned = {
      ...source,
      key: uid(),
      id: undefined,
      sku: `${baseCode}-VAR-${String(nextIdx).padStart(2, "0")}`,
      variant_code: `V${nextIdx}`,
      variant_name: `Variant ${nextIdx} (New Color)`,
      color_id: "", // Clear color so user picks a distinct color
      selected_size_ids: Array.isArray(source.selected_size_ids) ? [...source.selected_size_ids] : (source.size_id ? [String(source.size_id)] : []),
      is_default: false,
      prices: (source.prices || []).map((p) => ({ ...p, id: undefined })),
      taxes: (source.taxes || []).map((t) => ({ ...t })),
      barcodes: [],
      images: [],
      image_url: "",
    };
    setVariants((prev) => [...prev, cloned]);
    setExpandedVariantIdx(variants.length);
    toast.success(`Created new color variant card with inherited sizes and pricing. Select a new color and upload photos.`);
  };

  /* -------------------------------------------------------------------------- */
  /* Text Editor Helpers                                                        */
  /* -------------------------------------------------------------------------- */

  const handleFormatText = (prefix, suffix) => {
    const el = detailsInputRef.current;
    if (!el) return;
    const start = el.selectionStart;
    const end = el.selectionEnd;
    const text = el.value;
    const selected = text.substring(start, end);
    const replacement = `${prefix}${selected || "text"}${suffix}`;
    const newText = text.substring(0, start) + replacement + text.substring(end);
    setDescription(newText);
    setTimeout(() => {
      el.focus();
      el.setSelectionRange(
        start + prefix.length,
        start + prefix.length + (selected ? selected.length : 4)
      );
    }, 50);
  };

  const handleInsertText = (snippet) => {
    const el = detailsInputRef.current;
    if (!el) return;
    const start = el.selectionStart;
    const end = el.selectionEnd;
    const text = el.value;
    const newText = text.substring(0, start) + snippet + text.substring(end);
    setDescription(newText);
    setTimeout(() => {
      el.focus();
      el.setSelectionRange(start + snippet.length, start + snippet.length);
    }, 50);
  };

  /* -------------------------------------------------------------------------- */
  /* Validation & Submit                                                        */
  /* -------------------------------------------------------------------------- */

  const validate = () => {
    const errs = {};
    if (canChooseCompany && !effectiveCompanyId) {
      errs.company = "Target company entity is required.";
    }

    const trimmedName = productName.trim();
    if (!trimmedName) {
      errs.productName = "Product name is required.";
    } else if (trimmedName.length > 255) {
      errs.productName = "Product name cannot exceed 255 characters.";
    }

    const trimmedCode = productCode.trim();
    if (trimmedCode) {
      if (trimmedCode.length > 50) {
        errs.productCode = "Product code cannot exceed 50 characters.";
      } else if (!/^[A-Za-z0-9_.-]+$/.test(trimmedCode)) {
        errs.productCode = "Product code can only contain letters, numbers, hyphens, periods, and underscores.";
      }
    }

    if (!categoryId) {
      errs.category = "Product category is required.";
    }

    if (!defaultUnitId) {
      errs.unit = "Default measurement unit is required.";
    }

    if (shortDescription && shortDescription.trim().length > 500) {
      errs.shortDescription = "Short description cannot exceed 500 characters.";
    }

    if (manufacturerName && manufacturerName.trim().length > 150) {
      errs.manufacturerName = "Manufacturer name cannot exceed 150 characters.";
    }

    if (manufacturerPartNo && manufacturerPartNo.trim().length > 100) {
      errs.manufacturerPartNo = "Manufacturer part no cannot exceed 100 characters.";
    }

    // Validate variants (optional - supports simple product creation)
    if (Array.isArray(variants) && variants.length > 0) {
      const seenSkus = new Set();

      variants.forEach((v, vIdx) => {
        const skuTrimmed = (v.sku || "").trim().toUpperCase();
        if (isEdit && skuTrimmed) {
          if (skuTrimmed.length > 100) {
            errs[`variant_${vIdx}_sku`] = `Variant #${vIdx + 1}: SKU cannot exceed 100 characters.`;
          } else if (seenSkus.has(skuTrimmed)) {
            errs[`variant_${vIdx}_sku`] = `Variant #${vIdx + 1}: Duplicate SKU "${skuTrimmed}". Each SKU must be unique.`;
          }
          seenSkus.add(skuTrimmed);
        }

        // Multi-size & Size Group check
        const vSizesList = (Array.isArray(v.selected_size_ids) && v.selected_size_ids.length > 0)
          ? v.selected_size_ids.map(String)
          : (v.size_id ? [String(v.size_id)] : []);

        if (sizeGroupId && filteredSizes.length > 0 && vSizesList.length === 0) {
          errs[`variant_${vIdx}_size_group`] = `Variant #${vIdx + 1}: Please select at least one size for this variant.`;
        }

        vSizesList.forEach((sId) => {
          const matchedSize = sizes.find((s) => String(s.id) === String(sId));
          const resolvedSizeGrp = matchedSize ? getSizeGroupIdFromSize(matchedSize) : (v.size_group_id || sizeGroupId);
          if (!resolvedSizeGrp) {
            errs[`variant_${vIdx}_size_group`] = `Variant #${vIdx + 1}: Selected size requires a valid Size Group.`;
          }
        });

        // Prices check
        if (Array.isArray(v.prices) && v.prices.length > 0) {
          const seenPriceTypes = new Set();
          v.prices.forEach((p, pIdx) => {
            const pt = (p.price_type || "RETAIL").toUpperCase();
            if (seenPriceTypes.has(pt)) {
              errs[`variant_${vIdx}_price_${pIdx}_type`] = `Variant #${vIdx + 1}: Duplicate price type "${pt}". Each tier type can only be added once.`;
            }
            seenPriceTypes.add(pt);

            const sell = p.selling_price !== "" && p.selling_price !== null ? Number(p.selling_price) : null;
            const mrp = p.mrp !== "" && p.mrp !== null ? Number(p.mrp) : null;
            const minSell = p.min_selling_price !== "" && p.min_selling_price !== null ? Number(p.min_selling_price) : null;
            const purch = p.purchase_price !== "" && p.purchase_price !== null ? Number(p.purchase_price) : null;
            const cost = p.cost_price !== "" && p.cost_price !== null ? Number(p.cost_price) : null;

            if (sell !== null && sell < 0) {
              errs[`variant_${vIdx}_price_${pIdx}_sell`] = `Variant #${vIdx + 1}: Selling price cannot be negative.`;
            }
            if (mrp !== null && mrp < 0) {
              errs[`variant_${vIdx}_price_${pIdx}_mrp`] = `Variant #${vIdx + 1}: MRP cannot be negative.`;
            }
            if (minSell !== null && minSell < 0) {
              errs[`variant_${vIdx}_price_${pIdx}_min`] = `Variant #${vIdx + 1}: Min selling price cannot be negative.`;
            }
            if (purch !== null && purch < 0) {
              errs[`variant_${vIdx}_price_${pIdx}_purch`] = `Variant #${vIdx + 1}: Purchase price cannot be negative.`;
            }
            if (cost !== null && cost < 0) {
              errs[`variant_${vIdx}_price_${pIdx}_cost`] = `Variant #${vIdx + 1}: Cost price cannot be negative.`;
            }

            if (sell !== null && mrp !== null && sell > mrp) {
              errs[`variant_${vIdx}_price_${pIdx}_sell_mrp`] = `Variant #${vIdx + 1}: Selling price (₹${sell}) cannot exceed MRP (₹${mrp}).`;
            }
            if (minSell !== null && sell !== null && minSell > sell) {
              errs[`variant_${vIdx}_price_${pIdx}_min_sell`] = `Variant #${vIdx + 1}: Minimum selling price (₹${minSell}) cannot exceed Selling price (₹${sell}).`;
            }
          });
        }

        // Barcode check
        if (Array.isArray(v.barcodes)) {
          v.barcodes.forEach((b, bIdx) => {
            const fmt = (b.barcode_type || barcodeSettings.barcode_type || "INTERNAL").toUpperCase();
            if (fmt === "INTERNAL") return;
            const bVal = (b.barcode || "").trim();
            if (bVal) {
              if (bVal.length > 100) {
                errs[`variant_${vIdx}_barcode_${bIdx}`] = `Variant #${vIdx + 1}: Barcode cannot exceed 100 characters.`;
              } else if (!/^[A-Za-z0-9_.-]+$/.test(bVal)) {
                errs[`variant_${vIdx}_barcode_${bIdx}`] = `Variant #${vIdx + 1}: Barcode must contain only letters, numbers, hyphens, and underscores.`;
              }
            }
          });
        }
      });

      // Duplicate color check across variants (One variant per color!)
      const seenColorIds = new Set();
      variants.forEach((v, vIdx) => {
        if (v.color_id) {
          const cId = String(v.color_id);
          if (seenColorIds.has(cId)) {
            const cObj = colors.find((c) => String(c.id) === cId);
            const cName = cObj ? getColorName(cObj) : `Color #${cId}`;
            errs[`variant_${vIdx}_color`] = `Variant #${vIdx + 1}: Duplicate color "${cName}". Instead of duplicating variants for the same color, select multiple sizes inside the existing ${cName} variant.`;
          }
          seenColorIds.add(cId);
        }
      });
    }

    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSave = async (isDraft = false) => {
    if (!validate()) {
      toast.error("Please resolve the highlighted field errors.");
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }

    try {
      const compId = Number(effectiveCompanyId);
      const payloadProductCode = isEdit && productCode.trim() ? productCode.trim().toUpperCase() : undefined;

      // Ensure EXACTLY ONE variant is marked as default (Backend validation requirement)
      const defaultIdx = variants.findIndex((v) => v.is_default === true);
      const effectiveDefaultIdx = defaultIdx >= 0 ? defaultIdx : 0;

      // Prepare variants payload strictly matching backend createProductSchema
      const variantsPayload = variants.map((v, idx) => {
        const vSku = isEdit && v.sku?.trim() ? v.sku.trim().toUpperCase() : undefined;
        const vCode = isEdit && v.variant_code?.trim() ? v.variant_code.trim().toUpperCase() : undefined;
        const vColorObj = colors.find((c) => String(c.id) === String(v.color_id));
        const cName = vColorObj ? getColorName(vColorObj) : "";
        const vName = v.variant_name?.trim() || cName || `Variant ${idx + 1}`;
        const isThisDefault = idx === effectiveDefaultIdx;

        // Resolve selected sizes for this variant (supporting multiple sizes inside 1 variant card)
        const selectedSizeIds = (Array.isArray(v.selected_size_ids) && v.selected_size_ids.length > 0)
          ? Array.from(new Set(v.selected_size_ids.map(String)))
          : (v.size_id ? [String(v.size_id)] : []);

        const effectiveSizes = selectedSizeIds.length > 0 ? selectedSizeIds : [null];
        const primarySizeId = effectiveSizes[0] ? Number(effectiveSizes[0]) : null;
        const matchedPrimarySize = primarySizeId ? sizes.find((s) => String(s.id) === String(primarySizeId)) : null;

        const vSizeGroupIdResolved = matchedPrimarySize
          ? (Number(getSizeGroupIdFromSize(matchedPrimarySize)) || null)
          : (v.size_group_id ? Number(v.size_group_id) : (sizeGroupId ? Number(sizeGroupId) : null));
        const vUnitIdResolved = v.unit_id ? Number(v.unit_id) : Number(defaultUnitId);

        const vPrices = (v.prices || [])
          .filter((p) => p.selling_price || p.mrp || p.purchase_price || p.cost_price)
          .map((p) => ({
            ...(p.id ? { id: Number(p.id) } : {}),
            price_type: (p.price_type || "RETAIL").toUpperCase(),
            purchase_price: p.purchase_price !== "" && p.purchase_price !== null ? Number(p.purchase_price) : null,
            cost_price: p.cost_price !== "" && p.cost_price !== null ? Number(p.cost_price) : null,
            mrp: p.mrp !== "" && p.mrp !== null ? Number(p.mrp) : (p.selling_price ? Number(p.selling_price) : null),
            selling_price: p.selling_price !== "" && p.selling_price !== null ? Number(p.selling_price) : null,
            min_selling_price: p.min_selling_price !== "" && p.min_selling_price !== null ? Number(p.min_selling_price) : null,
            currency_code: p.currency_code || "INR",
            company_id: compId,
            ...(isEdit && id ? { product_id: Number(id) } : {}),
            ...(v.id ? { variant_id: Number(v.id) } : {}),
          }));

        const vTaxes = (v.taxes || [])
          .filter((t) => t.tax_id)
          .map((t) => ({
            tax_id: Number(t.tax_id),
            is_primary: Boolean(t.is_primary),
            company_id: compId,
            ...(isEdit && id ? { product_id: Number(id) } : {}),
            ...(v.id ? { variant_id: Number(v.id) } : {}),
          }));

        const vBarcodes = (v.barcodes || [])
          .filter((b) => {
            const fmt = (
              b.barcode_type ||
              barcodeSettings.barcode_type ||
              "INTERNAL"
            ).toUpperCase();
            return fmt !== "INTERNAL" && b.barcode && String(b.barcode).trim();
          })
          .slice(0, 1)
          .map((b) => ({
            barcode: String(b.barcode).trim(),
            barcode_type: b.barcode_type || "EAN",
            is_primary: true,
            is_active: true,
            company_id: compId,
            ...(isEdit && id ? { product_id: Number(id) } : {}),
            ...(v.id ? { variant_id: Number(v.id) } : {}),
          }));

        // Level 3 sellable variant items: ONE ITEM PER SELECTED SIZE inside this variant!
        const vItems = effectiveSizes.map((sId, sIdx) => {
          const matchedSize = sId ? sizes.find((s) => String(s.id) === String(sId)) : null;
          const resolvedGrpId = matchedSize
            ? (Number(getSizeGroupIdFromSize(matchedSize)) || vSizeGroupIdResolved)
            : vSizeGroupIdResolved;
          const resolvedSizeId = sId ? Number(sId) : null;
          const existingItem = Array.isArray(v.items) ? v.items.find((it) => String(it.size_id || it.sizeId) === String(sId)) : null;

          return {
            ...(isEdit && existingItem?.sku ? { sku: existingItem.sku } : {}),
            size_group_id: resolvedGrpId,
            size_id: resolvedSizeId,
            unit_id: vUnitIdResolved,
            track_stock: Boolean(v.track_stock),
            allow_negative_stock: Boolean(v.allow_negative_stock),
            is_default: isThisDefault && sIdx === 0,
            is_active: Boolean(v.is_active),
            prices: vPrices, // pricing defined in this ONE card shared by all sizes!
            barcodes: vBarcodes,
            company_id: compId,
            ...(isEdit && id ? { product_id: Number(id) } : {}),
            ...(v.id ? { variant_id: Number(v.id) } : {}),
            ...(existingItem?.id ? { id: Number(existingItem.id) } : {}),
          };
        });

        // Format variant images payload (excluding local blob URLs from JSON payload)
        const vImgsList = (Array.isArray(v.images) && v.images.length > 0)
          ? v.images
          : v.image_url
          ? [{ image_url: v.image_url }]
          : [];
        const validVImages = vImgsList
          .map((im) => (typeof im === "string" ? im : im?.image_url))
          .filter((url) => url && !url.startsWith("blob:"))
          .map((imgUrl, imgIdx) => ({
            image_url: imgUrl,
            alt_text: `${productName} - ${vName} (Angle ${imgIdx + 1})`,
            display_order: imgIdx + 1,
            is_primary: imgIdx === 0,
            company_id: compId,
            ...(isEdit && id ? { product_id: Number(id) } : {}),
            ...(v.id ? { variant_id: Number(v.id) } : {}),
          }));

        return {
          ...(v.id ? { id: Number(v.id), variant_id: Number(v.id) } : {}),
          ...(vSku ? { sku: vSku } : {}),
          ...(vCode ? { variant_code: vCode } : {}),
          variant_name: vName,
          size_group_id: vSizeGroupIdResolved,
          size_id: primarySizeId,
          color_id: v.color_id ? Number(v.color_id) : null,
          material_id: v.material_id ? Number(v.material_id) : null,
          unit_id: vUnitIdResolved,
          model_no: v.model_no ? v.model_no.trim() : null,
          style_code: v.style_code ? v.style_code.trim() : null,
          weight: v.weight !== "" && v.weight !== null ? Number(v.weight) : null,
          image_url: validVImages[0]?.image_url || null,
          is_default: isThisDefault,
          track_stock: Boolean(v.track_stock),
          allow_negative_stock: Boolean(v.allow_negative_stock),
          is_active: Boolean(v.is_active),
          prices: vPrices,
          taxes: vTaxes,
          barcodes: vBarcodes,
          images: validVImages,
          items: vItems,
        };
      });

      // Product showcase images (excluding blob URLs from JSON body)
      const validShowcaseImages = showcaseImages
        .map((im) => (typeof im === "string" ? im : im?.image_url))
        .filter((url) => url && !url.startsWith("blob:"))
        .map((imgUrl, sIdx) => ({
          image_url: imgUrl,
          alt_text: `${productName} Showcase ${sIdx + 1}`,
          display_order: sIdx + 1,
          is_primary: sIdx === 0,
          company_id: compId,
          ...(isEdit && id ? { product_id: Number(id) } : {}),
        }));

      // CANONICAL PAYLOAD SHAPE
      const payloadData = {
        company_id: compId,
        product: {
          company_id: compId,
          ...(payloadProductCode ? { product_code: payloadProductCode } : {}),
          product_name: productName.trim(),
          category_id: Number(categoryId),
          subcategory_id: subcategoryId ? Number(subcategoryId) : null,
          brand_id: brandId ? Number(brandId) : null,
          product_type_id: productTypeId ? Number(productTypeId) : null,
          description: description.trim() || null,
          short_description: shortDescription.trim() || null,
          manufacturer_name: manufacturerName.trim() || null,
          manufacturer_part_no: manufacturerPartNo.trim() || null,
          default_unit_id: Number(defaultUnitId),
          size_group_id: sizeGroupId ? Number(sizeGroupId) : null,
          is_variant_product: Boolean(isVariantProduct),
          track_stock: Boolean(trackStock),
          allow_negative_stock: Boolean(allowNegativeStock),
          is_active: isDraft ? false : Boolean(isActive),
        },
        barcode_settings: {
          auto_generate: Boolean(barcodeSettings.auto_generate),
          barcode_type: barcodeSettings.barcode_type || "INTERNAL",
        },
        variants: variantsPayload,
        images: validShowcaseImages,

        // Flat root attributes for universal backend compatibility
        ...(payloadProductCode ? { product_code: payloadProductCode } : {}),
        product_name: productName.trim(),
        category_id: Number(categoryId),
        subcategory_id: subcategoryId ? Number(subcategoryId) : null,
        brand_id: brandId ? Number(brandId) : null,
        product_type_id: productTypeId ? Number(productTypeId) : null,
        description: description.trim() || null,
        short_description: shortDescription.trim() || null,
        manufacturer_name: manufacturerName.trim() || null,
        manufacturer_part_no: manufacturerPartNo.trim() || null,
        default_unit_id: Number(defaultUnitId),
        size_group_id: sizeGroupId ? Number(sizeGroupId) : null,
        is_variant_product: Boolean(isVariantProduct),
        track_stock: Boolean(trackStock),
        allow_negative_stock: Boolean(allowNegativeStock),
        is_active: isDraft ? false : Boolean(isActive),
      };

      // Check if any real File objects exist for multipart upload
      const hasShowcaseFiles = showcaseImages.some((img) => img.file instanceof File);
      const hasVariantFiles = variants.some((v) =>
        Array.isArray(v.images) && v.images.some((im) => im?.file instanceof File)
      );

      let finalSubmissionPayload;
      if (hasShowcaseFiles || hasVariantFiles) {
        const formData = new FormData();
        formData.append("product_data", JSON.stringify(payloadData));

        showcaseImages.forEach((img) => {
          if (img.file instanceof File) {
            formData.append("images", img.file);
          }
        });

        variants.forEach((v, vIdx) => {
          if (Array.isArray(v.images)) {
            v.images.forEach((im) => {
              if (im?.file instanceof File) {
                formData.append(`variant_images_${vIdx}`, im.file);
              }
            });
          }
        });

        finalSubmissionPayload = formData;
      } else {
        finalSubmissionPayload = payloadData;
      }

      if (!isEdit) {
        const resp = await createProductMutation.mutateAsync(finalSubmissionPayload);
        toast.success(`Product "${productName}" created successfully!`);
        const newId = resp?.data?.id || resp?.data?.product?.id || resp?.id;
        if (newId) {
          navigate(`/products/${newId}`);
        } else {
          navigate(ROUTES.PRODUCTS);
        }
      } else {
        await updateProductMutation.mutateAsync({ id, data: finalSubmissionPayload });

        // Sync nested variant updates, prices, single barcode & new variant creations cleanly
        const origVariants = Array.isArray(existingProduct?.variants)
          ? existingProduct.variants
          : [];

        for (let vIdx = 0; vIdx < variants.length; vIdx += 1) {
          const v = variants[vIdx];
          const vPayload = variantsPayload[vIdx];

          if (v.id) {
            await updateVariant(v.id, {
              variant_name: vPayload.variant_name,
              color_id: vPayload.color_id,
              material_id: vPayload.material_id,
              unit_id: vPayload.unit_id,
              model_no: vPayload.model_no,
              style_code: vPayload.style_code,
              track_stock: vPayload.track_stock,
              allow_negative_stock: vPayload.allow_negative_stock,
              is_default: vPayload.is_default,
              is_active: vPayload.is_active,
            });

            const origVar = origVariants.find((ov) => Number(ov.id) === Number(v.id));
            const origPrices = Array.isArray(origVar?.prices) ? origVar.prices : [];
            const origItems = Array.isArray(origVar?.items) ? origVar.items : [];

            for (const p of v.prices || []) {
              const hasAnyPrice =
                p.selling_price !== "" ||
                p.mrp !== "" ||
                p.purchase_price !== "" ||
                p.cost_price !== "";
              if (!hasAnyPrice) continue;

              const pt = (p.price_type || "RETAIL").toUpperCase();
              const sellVal = p.selling_price !== "" ? Number(p.selling_price) : null;
              const mrpVal = p.mrp !== "" ? Number(p.mrp) : sellVal;
              const minVal = p.min_selling_price !== "" ? Number(p.min_selling_price) : null;
              const costVal = p.cost_price !== "" ? Number(p.cost_price) : null;
              const purVal = p.purchase_price !== "" ? Number(p.purchase_price) : null;

              const matchedRows = origPrices.filter(
                (ep) => (ep.price_type || "RETAIL").toUpperCase() === pt
              );

              const eqNum = (a, b) =>
                (a === null || a === undefined ? null : Number(a)) ===
                (b === null || b === undefined ? null : Number(b));

              if (matchedRows.length > 0) {
                for (const ep of matchedRows) {
                  const changed =
                    !eqNum(ep.selling_price, sellVal) ||
                    !eqNum(ep.mrp, mrpVal) ||
                    !eqNum(ep.min_selling_price, minVal) ||
                    !eqNum(ep.cost_price, costVal) ||
                    !eqNum(ep.purchase_price, purVal);
                  if (changed) {
                    await productPriceService.updatePrice(ep.id, {
                      price_type: pt,
                      selling_price: sellVal,
                      mrp: mrpVal,
                      min_selling_price: minVal,
                      cost_price: costVal,
                      purchase_price: purVal,
                      currency_code: p.currency_code || "INR",
                      is_active: true,
                      reason: "Updated from Product Edit form",
                    });
                  }
                }
              } else if (sellVal !== null) {
                if (origItems.length > 0) {
                  for (const it of origItems) {
                    await productPriceService.createPrice({
                      company_id: compId,
                      product_id: Number(id),
                      variant_id: Number(v.id),
                      variant_item_id: Number(it.id),
                      price_type: pt,
                      selling_price: sellVal,
                      mrp: mrpVal,
                      min_selling_price: minVal,
                      cost_price: costVal,
                      purchase_price: purVal,
                      currency_code: p.currency_code || "INR",
                      is_active: true,
                      reason: "Added tier from Product Edit form",
                    });
                  }
                } else {
                  await productPriceService.createPrice({
                    company_id: compId,
                    product_id: Number(id),
                    variant_id: Number(v.id),
                    price_type: pt,
                    selling_price: sellVal,
                    mrp: mrpVal,
                    min_selling_price: minVal,
                    cost_price: costVal,
                    purchase_price: purVal,
                    currency_code: p.currency_code || "INR",
                    is_active: true,
                    reason: "Added tier from Product Edit form",
                  });
                }
              }
            }

            // Sync single variant barcode (auto-generate on backend when INTERNAL/regenerating)
            const editedBc = v.barcodes?.[0] || null;
            const origBcs = Array.isArray(origVar?.barcodes) ? origVar.barcodes : [];
            const origBc = origBcs.find((b) => b.is_primary) || origBcs[0] || null;
            const targetType = (
              editedBc?.barcode_type ||
              origBc?.barcode_type ||
              barcodeSettings.barcode_type ||
              "INTERNAL"
            ).toUpperCase();
            const editedCode = editedBc?.barcode ? String(editedBc.barcode).trim() : "";
            const wantsBackendRegen =
              Boolean(editedBc?.regenerate) ||
              (Boolean(origBc?.id) && targetType === "INTERNAL" && origBc.barcode_type !== "INTERNAL");

            if (origBc?.id && wantsBackendRegen) {
              const genResp = await barcodeService.autoGenerateBarcode({
                company_id: compId,
                product_id: Number(id),
                variant_id: Number(v.id),
                ...(origBc.variant_item_id || v.default_item_id || origVar?.default_item_id
                  ? {
                      variant_item_id: Number(
                        origBc.variant_item_id || v.default_item_id || origVar?.default_item_id
                      ),
                    }
                  : {}),
                barcode_type: "INTERNAL",
                is_primary: true,
              });
              const genDoc = genResp?.data || genResp;
              if (genDoc?.id && Number(genDoc.id) !== Number(origBc.id)) {
                await barcodeService.deleteBarcode(origBc.id);
              }
            } else if (origBc?.id && editedCode) {
              const nextCode = targetType === "INTERNAL" ? origBc.barcode : editedCode;
              if (nextCode !== origBc.barcode || targetType !== origBc.barcode_type) {
                await barcodeService.updateBarcode(origBc.id, {
                  barcode: nextCode,
                  barcode_type: targetType,
                  is_primary: true,
                  is_active: true,
                });
              }
            } else if (!origBc && (targetType === "INTERNAL" || editedCode || barcodeSettings.auto_generate)) {
              if (targetType === "INTERNAL" || (!editedCode && barcodeSettings.auto_generate)) {
                await barcodeService.autoGenerateBarcode({
                  company_id: compId,
                  product_id: Number(id),
                  variant_id: Number(v.id),
                  ...(v.default_item_id || origVar?.default_item_id
                    ? { variant_item_id: Number(v.default_item_id || origVar?.default_item_id) }
                    : {}),
                  barcode_type: "INTERNAL",
                  is_primary: true,
                });
              } else if (editedCode) {
                await barcodeService.createBarcode({
                  company_id: compId,
                  product_id: Number(id),
                  variant_id: Number(v.id),
                  barcode: editedCode,
                  barcode_type: targetType,
                  is_primary: true,
                  is_active: true,
                });
              }
            }

            // Sync newly added variant files/URLs
            const newImgs = (Array.isArray(v.images) ? v.images : []).filter(
              (im) => im?.file instanceof File || (typeof im === "string" && !origVar?.images?.some((oi) => oi.image_url === im))
            );
            if (newImgs.length > 0) {
              await syncVariantMedia({
                companyId: compId,
                productId: Number(id),
                variantId: Number(v.id),
                images: newImgs.map((im, idx) =>
                  typeof im === "string"
                    ? { image_url: im, is_primary: !origVar?.images?.length && idx === 0, is_active: true }
                    : { ...im, is_primary: !origVar?.images?.length && idx === 0, is_active: true }
                ),
                removedImageIds: [],
              });
            }
          } else {
            const addedResp = await addProductVariant(id, vPayload);
            const createdVarId =
              addedResp?.data?.variant?.id ||
              addedResp?.data?.id ||
              addedResp?.id;
            const newFiles = (Array.isArray(v.images) ? v.images : []).filter(
              (im) => im?.file instanceof File
            );
            if (createdVarId && newFiles.length > 0) {
              await syncVariantMedia({
                companyId: compId,
                productId: Number(id),
                variantId: Number(createdVarId),
                images: newFiles.map((im, idx) => ({
                  ...im,
                  is_primary: idx === 0,
                  is_active: true,
                })),
                removedImageIds: [],
              });
            }
          }
        }

        await Promise.all([
          queryClient.invalidateQueries({ queryKey: queryKeys.products.all }),
          queryClient.invalidateQueries({ queryKey: queryKeys.products.full(id) }),
          queryClient.invalidateQueries({ queryKey: queryKeys.productVariants.all }),
          queryClient.invalidateQueries({ queryKey: queryKeys.productPrices.all }),
          queryClient.invalidateQueries({ queryKey: queryKeys.productBarcodes.all }),
          queryClient.invalidateQueries({ queryKey: queryKeys.productImages.all }),
        ]);

        toast.success(`Product "${productName}" updated successfully!`);
        navigate(`/products/${id}`);
      }
    } catch (err) {
      console.error("Save product error:", err);
      const respData = err?.response?.data;
      const backendErrors = respData?.errors;
      const errorMap = {};
      const errorList = [];

      if (Array.isArray(backendErrors)) {
        backendErrors.forEach((issue) => {
          const field = issue.field || "";
          const msg = issue.message || "Invalid value";
          errorList.push(msg);

          if (field === "company_id" || field === "product.company_id") {
            errorMap.company = msg;
          } else if (field === "product_name" || field === "product.product_name") {
            errorMap.productName = msg;
          } else if (field === "product_code" || field === "product.product_code") {
            errorMap.productCode = msg;
          } else if (field === "category_id" || field === "product.category_id") {
            errorMap.category = msg;
          } else if (field === "default_unit_id" || field === "product.default_unit_id") {
            errorMap.unit = msg;
          } else if (field === "short_description" || field === "product.short_description") {
            errorMap.shortDescription = msg;
          } else if (field === "variants") {
            errorMap.variants = msg;
          } else if (field.startsWith("variants.")) {
            errorMap[field.replace(/\./g, "_")] = msg;
          } else {
            errorMap[field] = msg;
          }
        });
      } else if (backendErrors && typeof backendErrors === "object") {
        Object.entries(backendErrors).forEach(([k, v]) => {
          const msg = Array.isArray(v) ? v.join(", ") : String(v);
          errorList.push(msg);
          errorMap[k] = msg;
        });
      }

      setErrors(errorMap);
      const topMsg = errorList.length > 0
        ? errorList.slice(0, 3).join(" • ")
        : (respData?.message || err?.message || "Failed to save product.");
      toast.error(topMsg);
    }
  };

  if (isEdit && isProductLoading) {
    return (
      <div className="min-h-[500px] flex flex-col items-center justify-center p-12">
        <div className="w-10 h-10 rounded-full border-4 border-primary/20 border-t-primary animate-spin" />
        <p className="mt-3 text-xs font-semibold text-base-content/60">Loading product...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen pb-24 animate-in fade-in-50 duration-200">
      {/* Top Header Bar with Save Draft & Add Product Pill Buttons */}
      <div className="flex items-center justify-between pb-6 mb-6 border-b border-base-200">
        <div className="flex items-center gap-3">
          <Link
            to={ROUTES.PRODUCTS}
            className="w-10 h-10 rounded-2xl bg-base-200/80 hover:bg-base-200 text-base-content/70 hover:text-base-content flex items-center justify-center transition-all cursor-pointer shadow-2xs"
            title="Back to Catalog"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-primary/10 text-primary border border-primary/20 flex items-center justify-center font-bold shadow-2xs">
              <Package className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-black text-base-content tracking-tight">
                {isEdit ? "Edit Product" : "Add New Product"}
              </h1>
              <p className="text-xs text-base-content/50 hidden sm:block">
                Configure variants, SKU pricing tiers, barcodes, and photos
              </p>
            </div>
          </div>
        </div>

        {/* Header Action Buttons matching Application Master Modules (clip-six & outline) */}
        <div className="flex items-center gap-2.5">
          <Button
            type="button"
            variant="outline"
            size="sm"
            icon={FileText}
            onClick={() => handleSave(true)}
            disabled={isSaving}
          >
            Save Draft
          </Button>

          <Button
            type="button"
            variant="clip-six"
            size="sm"
            icon={Check}
            onClick={() => handleSave(false)}
            loading={isSaving}
          >
            {isEdit ? "Save Changes" : "Add Product"}
          </Button>
        </div>
      </div>

      {/* TOP ROW: Product Master Information (Left) + Catalog Showcase & Policies (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column (Col Span 7): Master Specifications Form */}
        <div className="lg:col-span-7 space-y-6">
          {/* ================================================================= */}
          {/* SECTION 1: PRODUCT MASTER INFORMATION (STRICT ORDER)               */}
          {/* ================================================================= */}
          <div className="bg-base-100 rounded-3xl border border-slate-200/80 dark:border-base-300/80 p-6 sm:p-7 shadow-xs space-y-5">
            <div className="flex items-center justify-between border-b border-base-200 pb-3">
              <h2 className="text-base font-bold text-base-content tracking-tight flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-primary" />
                Product Master Details
              </h2>
              <span className="text-[11px] font-mono text-base-content/40 uppercase">
                Core Specifications
              </span>
            </div>

            {/* 1. Target Company Entity (Only SuperAdmin and Admin without company_id can select) */}
            {canChooseCompany ? (
              <div>
                <CompanySelect
                  value={companyId}
                  onChange={(val) => {
                    setCompanyId(val);
                    if (errors.company) setErrors((prev) => ({ ...prev, company: undefined }));
                  }}
                  error={errors.company}
                  required={true}
                  placeholder="-- Select Target Company --"
                  helperText="Select the corporate company entity this product belongs to."
                />
              </div>
            ) : (
              <div className="p-3.5 rounded-2xl bg-base-200/50 border border-base-300 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                    <Building className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="text-[10px] font-semibold text-base-content/50 uppercase tracking-wider block">
                      Target Company Entity
                    </span>
                    <span className="text-xs font-bold text-base-content">
                      {authUser?.companyName || authUser?.company_name || (effectiveCompanyId ? `Company #${effectiveCompanyId}` : "Assigned Company")}
                    </span>
                  </div>
                </div>
                <span className="text-[10px] font-semibold px-2.5 py-0.5 rounded-full bg-primary/10 text-primary border border-primary/20">
                  Auto Assigned
                </span>
              </div>
            )}

            {/* 2 & 3. Product Code + Product Name (Image 4 & 6) */}
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-4">
              <div className="sm:col-span-4 space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-base-content/70 flex items-center gap-1.5">
                    Product Code
                  </label>
                  <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-primary/10 text-primary border border-primary/20">
                    Auto-generated
                  </span>
                </div>
                <input
                  type="text"
                  readOnly
                  value={productCode || ""}
                  placeholder="Auto-generated on save (e.g. PF-MEN-001)"
                  className="w-full px-4 py-2.5 text-xs sm:text-sm rounded-xl bg-base-200/60 dark:bg-base-200/40 border border-slate-200/90 dark:border-base-300 text-base-content/70 font-mono font-bold uppercase cursor-not-allowed select-none focus:outline-none transition-all"
                />
                <p className="text-[11px] text-base-content/45">
                  Backend assigns official sequential code upon save.
                </p>
              </div>

              <div className="sm:col-span-8 space-y-1.5">
                <label className="text-xs font-bold text-base-content/70">
                  Product Name <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={productName}
                  onChange={(e) => handleNameChange(e.target.value)}
                  placeholder="Men's Cotton Formal Shirt / Pure Kanchipuram Silk Saree"
                  className={`w-full px-4 py-2.5 text-xs sm:text-sm rounded-xl bg-base-100 dark:bg-base-200/50 border ${
                    errors.productName ? "border-rose-400 ring-1 ring-rose-300 bg-rose-50/10" : "border-slate-200/90 dark:border-base-300 focus:border-primary"
                  } focus:outline-none focus:ring-2 focus:ring-primary/20 text-base-content font-medium transition-all`}
                />
                {errors.productName && (
                  <p className="text-xs text-rose-500 font-medium">{errors.productName}</p>
                )}
              </div>
            </div>

            {/* 4 & 5. Category + Subcategory (With Image 3 Quick + Add Category & Refresh) */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-base-content/70">Category & Classification</span>
                <div className="flex items-center gap-1.5">
                  <div className="tooltip tooltip-bottom" data-tip="Sync Catalog Master Lookups">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      icon={RefreshCw}
                      onClick={handleRefreshLookups}
                      loading={isRefreshingLookups}
                    />
                  </div>
                  <Button
                    type="button"
                    variant="clip-six"
                    size="sm"
                    icon={Plus}
                    onClick={() => setCategoryModalOpen(true)}
                  >
                    Add Category
                  </Button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <FormSelect
                  label="Product Category"
                  required
                  value={categoryId}
                  options={categories.map((c) => ({
                    value: String(c.id),
                    label: getCategoryName(c),
                    sub: c.categoryCode || c.category_code || "",
                  }))}
                  onChange={(val) => {
                    setCategoryId(val);
                    setSubcategoryId("");
                    if (!isEdit && !codeManuallyEdited) {
                      const generated = generateMeaningfulCode(productName, val);
                      setProductCode(generated);
                      setVariants((prev) =>
                        prev.map((v, i) =>
                          i === 0 && (!v.sku || v.sku.startsWith("PF-"))
                            ? { ...v, sku: `${generated}-DEF` }
                            : v
                        )
                      );
                    }
                  }}
                  placeholder="— Select Category —"
                  error={errors.category}
                />

                <FormSelect
                  label="Subcategory"
                  value={subcategoryId}
                  disabled={!categoryId}
                  options={filteredSubcategories.map((sc) => ({
                    value: String(sc.id),
                    label: getSubcategoryName(sc),
                    sub: sc.subcategoryCode || sc.subcategory_code || "",
                  }))}
                  onChange={setSubcategoryId}
                  placeholder={categoryId ? "— Select Subcategory —" : "Select Category first"}
                />
              </div>
            </div>

            {/* 6 & 7. Brand + Product Type (With + Add Brand shortcut) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] text-base-content/40">Brand / Designer label</span>
                  <button
                    type="button"
                    onClick={() => setBrandModalOpen(true)}
                    className="text-[10px] font-bold text-primary hover:underline cursor-pointer"
                  >
                    + Add Brand
                  </button>
                </div>
                <FormSelect
                  label="Brand / Label"
                  value={brandId}
                  options={brands.map((b) => ({
                    value: String(b.id),
                    label: getBrandName(b),
                    sub: b.brandCode || b.brand_code || "",
                  }))}
                  onChange={setBrandId}
                  placeholder="— Select Brand —"
                />
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] text-base-content/40">Product family / type</span>
                </div>
                <FormSelect
                  label="Product Type"
                  value={productTypeId}
                  options={productTypes.map((pt) => ({
                    value: String(pt.id),
                    label: getProductTypeName(pt),
                    sub: pt.typeCode || pt.type_code || "",
                  }))}
                  onChange={setProductTypeId}
                  placeholder="— Select Product Type —"
                />
              </div>
            </div>

            {/* 8 & 9. Measurement Unit & Size Group (Image 8: No default forced unit selection) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] text-base-content/40">Default measurement</span>
                  <button
                    type="button"
                    onClick={() => setUnitModalOpen(true)}
                    className="text-[10px] font-bold text-primary hover:underline cursor-pointer"
                  >
                    + Add Unit
                  </button>
                </div>
                <FormSelect
                  label="Default Measurement Unit"
                  required
                  value={defaultUnitId}
                  options={units.map((u) => ({
                    value: String(u.id),
                    label: `${getUnitName(u)} (${getUnitSymbol(u)})`,
                    sub: u.unitCode || u.unit_code || "",
                  }))}
                  onChange={setDefaultUnitId}
                  placeholder="— Select Unit —"
                  error={errors.unit}
                />
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] text-base-content/40">Size hierarchy group</span>
                  <button
                    type="button"
                    onClick={() => setSizeGroupModalOpen(true)}
                    className="text-[10px] font-bold text-primary hover:underline cursor-pointer"
                  >
                    + Add Size Group
                  </button>
                </div>
                <FormSelect
                  label="Size Group (Optional)"
                  value={sizeGroupId}
                  options={sizeGroups.map((sg) => ({
                    value: String(sg.id),
                    label: getSizeGroupName(sg),
                    sub: sg.sizeGroupCode || sg.size_group_code || "",
                  }))}
                  onChange={handleSizeGroupChange}
                  placeholder="— Select Size Group —"
                />

                {/* Multiple Sizes Quick Manager & Variant Generator for selected Size Group */}
                {sizeGroupId && filteredSizes.length > 0 && (
                  <div className="mt-2.5 p-3 rounded-2xl bg-base-200/50 border border-base-300 space-y-2 animate-in fade-in-50">
                    <div className="flex items-center justify-between flex-wrap gap-2">
                      <span className="text-xs font-bold text-base-content flex items-center gap-1.5">
                        <Ruler className="w-3.5 h-3.5 text-primary" />
                        Sizes in Group:
                        <span className="badge badge-sm badge-primary font-mono ml-1">
                          {filteredSizes.length} Sizes
                        </span>
                      </span>
                      <button
                        type="button"
                        onClick={() => handleAddAllSizesFromGroup(filteredSizes)}
                        className="text-[11px] font-bold text-primary hover:underline flex items-center gap-1 cursor-pointer"
                      >
                        <Sparkles className="w-3 h-3 text-primary" />
                        + Select All {filteredSizes.length} Sizes
                      </button>
                    </div>

                    {/* Quick Interactive Size Chips (Toggles size in current active variant) */}
                    <div className="flex items-center gap-1.5 flex-wrap">
                      {filteredSizes.map((s) => {
                        const targetVar = variants[expandedVariantIdx !== null && expandedVariantIdx < variants.length ? expandedVariantIdx : 0];
                        const targetSizes = (Array.isArray(targetVar?.selected_size_ids) && targetVar.selected_size_ids.length > 0)
                          ? targetVar.selected_size_ids.map(String)
                          : (targetVar?.size_id ? [String(targetVar.size_id)] : []);
                        const isAdded = targetSizes.includes(String(s.id));
                        return (
                          <button
                            type="button"
                            key={s.id}
                            onClick={() => handleToggleSizeVariant(s)}
                            className={`px-2.5 py-1 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer border ${
                              isAdded
                                ? "bg-primary text-primary-content border-primary shadow-2xs"
                                : "bg-base-100 border-base-300 text-base-content/75 hover:border-primary/50 hover:bg-base-200/60"
                            }`}
                            title={isAdded ? "Click to remove this size from current variant" : `Click to add size ${getSizeName(s)} to current variant`}
                          >
                            {isAdded && <Check className="w-3 h-3 stroke-[3]" />}
                            <span>{getSizeName(s)}</span>
                          </button>
                        );
                      })}
                    </div>
                    <p className="text-[10px] text-base-content/50">
                      Click any size to toggle it in the current variant. Multiple sizes belong to the same color variant without duplicating cards.
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* 10. Short Description */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-base-content/70 flex items-center justify-between">
                <span>Short Description</span>
                <span className="text-[10px] text-base-content/40 font-normal">
                  Thermal invoice slips, bills & search tags
                </span>
              </label>
              <textarea
                rows={2}
                value={shortDescription}
                onChange={(e) => {
                  setShortDescription(e.target.value);
                  if (errors.shortDescription) setErrors((prev) => ({ ...prev, shortDescription: null }));
                }}
                placeholder="Men's cotton formal shirt / Premium lightweight pure cotton fabric"
                className={`w-full px-4 py-2.5 text-xs sm:text-sm rounded-xl bg-base-100 dark:bg-base-200/50 border ${
                  errors.shortDescription ? "border-rose-400 ring-1 ring-rose-300 bg-rose-50/10" : "border-slate-200/90 dark:border-base-300 focus:border-primary"
                } focus:outline-none focus:ring-2 focus:ring-primary/20 text-base-content placeholder:text-base-content/40 font-medium transition-all`}
              />
              {errors.shortDescription && (
                <p className="text-xs text-rose-500 font-medium">{errors.shortDescription}</p>
              )}
            </div>

            {/* 11. Full Editorial Details with Rich-Text Editor Toolbar */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-base-content/70 flex items-center justify-between">
                <span>Details & Specifications (Long Description)</span>
                <span className="text-[10px] text-base-content/40 font-normal">
                  Weaving notes, care guidelines & craftsmanship
                </span>
              </label>

              <div className="rounded-2xl border border-slate-200/90 dark:border-base-300 bg-base-100 dark:bg-base-200/30 overflow-hidden focus-within:ring-2 focus-within:ring-primary/20 focus-within:border-primary transition-all">
                {/* Formatting Toolbar */}
                <div className="flex items-center gap-1.5 p-2 bg-base-200/60 dark:bg-base-300/40 border-b border-base-200 dark:border-base-300/70 flex-wrap text-xs text-base-content/70 select-none">
                  <div className="flex items-center gap-0.5">
                    <button
                      type="button"
                      onClick={() => handleFormatText("~~", "~~")}
                      className="w-7 h-7 rounded-lg hover:bg-base-300/80 flex items-center justify-center font-bold line-through transition-colors cursor-pointer"
                      title="Strikethrough"
                    >
                      S
                    </button>
                    <button
                      type="button"
                      onClick={() => handleFormatText("*", "*")}
                      className="w-7 h-7 rounded-lg hover:bg-base-300/80 flex items-center justify-center font-bold italic transition-colors font-serif cursor-pointer"
                      title="Italic"
                    >
                      I
                    </button>
                    <button
                      type="button"
                      onClick={() => handleFormatText("<u>", "</u>")}
                      className="w-7 h-7 rounded-lg hover:bg-base-300/80 flex items-center justify-center font-bold underline transition-colors cursor-pointer"
                      title="Underline"
                    >
                      U
                    </button>
                    <button
                      type="button"
                      onClick={() => handleFormatText("**", "**")}
                      className="w-7 h-7 rounded-lg hover:bg-base-300/80 flex items-center justify-center font-black transition-colors cursor-pointer"
                      title="Bold"
                    >
                      B
                    </button>
                  </div>

                  <span className="h-4 w-px bg-slate-300 dark:bg-base-300 mx-1" />

                  <div className="flex items-center gap-0.5">
                    <button
                      type="button"
                      onClick={() => handleInsertText("\n\n---\n\n")}
                      className="px-1.5 h-7 rounded-lg hover:bg-base-300/80 flex items-center justify-center transition-colors text-base-content/60 cursor-pointer"
                      title="Divider line"
                    >
                      —
                    </button>
                    <button
                      type="button"
                      onClick={() => handleFormatText("[", "](url)")}
                      className="w-7 h-7 rounded-lg hover:bg-base-300/80 flex items-center justify-center transition-colors cursor-pointer"
                      title="Add Link"
                    >
                      🔗
                    </button>
                    <button
                      type="button"
                      onClick={() => handleFormatText("`", "`")}
                      className="w-7 h-7 rounded-lg hover:bg-base-300/80 flex items-center justify-center font-mono text-[11px] transition-colors cursor-pointer"
                      title="Code snippet"
                    >
                      {"</>"}
                    </button>
                  </div>

                  <span className="h-4 w-px bg-slate-300 dark:bg-base-300 mx-1" />

                  <div className="flex items-center gap-0.5">
                    <button
                      type="button"
                      onClick={() => handleInsertText("\n• ")}
                      className="px-2 h-7 rounded-lg hover:bg-base-300/80 flex items-center justify-center text-xs font-bold transition-colors cursor-pointer"
                      title="Bulleted List"
                    >
                      :=
                    </button>
                    <button
                      type="button"
                      onClick={() => handleInsertText("\n1. ")}
                      className="px-2 h-7 rounded-lg hover:bg-base-300/80 flex items-center justify-center text-xs font-bold transition-colors cursor-pointer"
                      title="Numbered List"
                    >
                      1=
                    </button>
                  </div>

                  <span className="h-4 w-px bg-slate-300 dark:bg-base-300 mx-1" />

                  <div className="flex items-center gap-1.5 ml-auto text-[11px] font-semibold text-base-content/50">
                    <button
                      type="button"
                      onClick={() => handleFormatText("### ", "")}
                      className="px-2 py-0.5 rounded-md hover:bg-base-300/80 transition-colors cursor-pointer"
                      title="Heading Style"
                    >
                      Normal ▾
                    </button>
                    <button
                      type="button"
                      onClick={() => handleFormatText("", "\n\n")}
                      className="px-2 py-0.5 rounded-md hover:bg-base-300/80 transition-colors cursor-pointer"
                      title="Paragraph Style"
                    >
                      Paragraph ▾
                    </button>
                  </div>
                </div>

                <textarea
                  ref={detailsInputRef}
                  rows={4}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Premium quality men's cotton formal shirt suitable for office and formal occasions..."
                  className="w-full p-4 text-xs sm:text-sm bg-transparent border-none focus:outline-none text-base-content leading-relaxed font-sans"
                />
              </div>
            </div>

            {/* 12 & 13. Manufacturer Details */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-base-content/70">
                  Manufacturer Name
                </label>
                <input
                  type="text"
                  value={manufacturerName}
                  onChange={(e) => setManufacturerName(e.target.value)}
                  placeholder="Raymond / Arvind Mills"
                  className="w-full px-4 py-2.5 text-xs sm:text-sm rounded-xl bg-base-100 dark:bg-base-200/50 border border-slate-200/90 dark:border-base-300 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary text-base-content placeholder:text-base-content/40 font-medium"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-base-content/70">
                  Manufacturer Part No
                </label>
                <input
                  type="text"
                  value={manufacturerPartNo}
                  onChange={(e) => setManufacturerPartNo(e.target.value)}
                  placeholder="RAY-COTTON-001"
                  className="w-full px-4 py-2.5 text-xs sm:text-sm rounded-xl bg-base-100 dark:bg-base-200/50 border border-slate-200/90 dark:border-base-300 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary text-base-content placeholder:text-base-content/40 font-mono font-bold"
                />
              </div>
            </div>

            {/* 14, 15, 16. Inventory Behavior & Active Status Toggles (High-end modern toggle cards) */}
            <div className="pt-4 border-t border-base-200/80 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {/* 1. Has Multiple Variants */}
              <div
                onClick={() => setIsVariantProduct(!isVariantProduct)}
                className={`flex items-center justify-between p-4 rounded-2xl border transition-all cursor-pointer select-none ${
                  isVariantProduct
                    ? "border-primary/40 bg-primary/[0.03] shadow-2xs"
                    : "border-slate-200/90 dark:border-base-300 bg-base-100 dark:bg-base-200/30 hover:border-slate-300"
                }`}
              >
                <div className="pr-2 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-base-content block">
                      Has Multiple Variants
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold border transition-colors ${
                        isVariantProduct
                          ? "bg-primary/10 text-primary border-primary/20"
                          : "bg-base-200 text-base-content/50 border-base-300"
                      }`}
                    >
                      {isVariantProduct ? "Multi-SKU" : "Single SKU"}
                    </span>
                  </div>
                  <span className="text-[11px] text-base-content/50 block mt-0.5 leading-snug">
                    Supports size, color, and SKU variations
                  </span>
                </div>
                <input
                  type="checkbox"
                  checked={isVariantProduct}
                  onChange={(e) => setIsVariantProduct(e.target.checked)}
                  onClick={(e) => e.stopPropagation()}
                  className="toggle toggle-primary toggle-sm cursor-pointer shrink-0"
                />
              </div>

              {/* 2. Track Inventory Quantity */}
              <div
                onClick={() => setTrackStock(!trackStock)}
                className={`flex items-center justify-between p-4 rounded-2xl border transition-all cursor-pointer select-none ${
                  trackStock
                    ? "border-primary/40 bg-primary/[0.03] shadow-2xs"
                    : "border-slate-200/90 dark:border-base-300 bg-base-100 dark:bg-base-200/30 hover:border-slate-300"
                }`}
              >
                <div className="pr-2 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-base-content block">
                      Track Inventory Quantity
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold border transition-colors ${
                        trackStock
                          ? "bg-primary/10 text-primary border-primary/20"
                          : "bg-base-200 text-base-content/50 border-base-300"
                      }`}
                    >
                      {trackStock ? "Tracking ON" : "Off"}
                    </span>
                  </div>
                  <span className="text-[11px] text-base-content/50 block mt-0.5 leading-snug">
                    Real-time stock deduction during billing
                  </span>
                </div>
                <input
                  type="checkbox"
                  checked={trackStock}
                  onChange={(e) => setTrackStock(e.target.checked)}
                  onClick={(e) => e.stopPropagation()}
                  className="toggle toggle-primary toggle-sm cursor-pointer shrink-0"
                />
              </div>

              {/* 3. Allow Negative Stock */}
              <div
                onClick={() => setAllowNegativeStock(!allowNegativeStock)}
                className={`flex items-center justify-between p-4 rounded-2xl border transition-all cursor-pointer select-none ${
                  allowNegativeStock
                    ? "border-amber-400/40 bg-amber-500/[0.03] shadow-2xs"
                    : "border-slate-200/90 dark:border-base-300 bg-base-100 dark:bg-base-200/30 hover:border-slate-300"
                }`}
              >
                <div className="pr-2 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-base-content block">
                      Allow Negative Stock
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold border transition-colors ${
                        allowNegativeStock
                          ? "bg-amber-500/10 text-amber-600 border-amber-500/20"
                          : "bg-base-200 text-base-content/50 border-base-300"
                      }`}
                    >
                      {allowNegativeStock ? "Allowed" : "Restricted"}
                    </span>
                  </div>
                  <span className="text-[11px] text-base-content/50 block mt-0.5 leading-snug">
                    Permit sales even if counter inventory shows 0
                  </span>
                </div>
                <input
                  type="checkbox"
                  checked={allowNegativeStock}
                  onChange={(e) => setAllowNegativeStock(e.target.checked)}
                  onClick={(e) => e.stopPropagation()}
                  className="toggle toggle-warning toggle-sm cursor-pointer shrink-0"
                />
              </div>

              {/* 4. Active Status Toggle (Matching other modules: active and inactive) */}
              <div
                onClick={() => setIsActive(!isActive)}
                className={`flex items-center justify-between p-4 rounded-2xl border transition-all cursor-pointer select-none ${
                  isActive
                    ? "border-emerald-500/40 bg-emerald-500/[0.04] shadow-2xs ring-1 ring-emerald-500/20"
                    : "border-slate-200/90 dark:border-base-300 bg-base-100 dark:bg-base-200/30 hover:border-slate-300"
                }`}
              >
                <div className="pr-2 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-base-content block">
                      Active in Catalog & POS
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold border transition-colors ${
                        isActive
                          ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30 shadow-2xs"
                          : "bg-rose-500/10 text-rose-500 dark:text-rose-400 border-rose-500/20"
                      }`}
                    >
                      {isActive ? "Active" : "Inactive"}
                    </span>
                  </div>
                  <span className="text-[11px] text-base-content/50 block mt-0.5 leading-snug">
                    {isActive
                      ? "Enabled for store billing, catalog search, and barcode scanning"
                      : "Hidden from POS billing, barcode scanner, and active catalog"}
                  </span>
                </div>
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                  onClick={(e) => e.stopPropagation()}
                  className="toggle toggle-success toggle-sm cursor-pointer shrink-0"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Right Column (Col Span 5): Showcase Image & Settings */}
        <div className="lg:col-span-5 space-y-6">
          {/* ================================================================= */}
          {/* SECTION 3: PRODUCT CATALOG SHOWCASE IMAGE (Image 3 Showcase Gallery) */}
          {/* ================================================================= */}
          <div className="bg-base-100 rounded-3xl border border-slate-200/80 dark:border-base-300/80 p-6 sm:p-7 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold text-base-content tracking-tight">
                  Catalog Showcase Image
                </h2>
                <span className="text-[11px] text-base-content/40">
                  Main catalog cover photo displayed in table and cards
                </span>
              </div>
              <button
                type="button"
                onClick={() => setShowPrimaryUrlInput((prev) => !prev)}
                className="rounded-full px-3 py-1 bg-primary/10 hover:bg-primary/20 text-primary font-bold text-xs transition-all cursor-pointer"
              >
                {showPrimaryUrlInput ? "Hide URL" : "+ Image URL"}
              </button>
            </div>

            {/* Direct URL input accordion */}
            {showPrimaryUrlInput && (
              <div className="flex items-center gap-2 p-2 rounded-2xl bg-base-200 border border-base-300">
                <input
                  type="url"
                  value={primaryImageUrlInput}
                  onChange={(e) => setPrimaryImageUrlInput(e.target.value)}
                  placeholder="https://images.unsplash.com/..."
                  className="flex-1 px-3 py-2 text-xs rounded-xl bg-base-100 border border-base-300 text-base-content placeholder:text-base-content/40 focus:outline-none focus:border-primary"
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleAddCatalogImageUrl(primaryImageUrlInput);
                    }
                  }}
                />
                <Button
                  type="button"
                  variant="clip-six"
                  size="xs"
                  onClick={() => handleAddCatalogImageUrl(primaryImageUrlInput)}
                >
                  Set
                </Button>
              </div>
            )}

            {/* Visual Image Showcase & Gallery Strip (Matching User Reference Image 2 & 3) */}
            {showcaseImages.length > 0 ? (
              <div className="space-y-3.5">
                {/* Large Main Showcase Image Preview (Image 2) */}
                <div className="relative aspect-square w-full rounded-3xl bg-base-100 dark:bg-base-200/40 border border-base-300 overflow-hidden flex items-center justify-center p-3 group shadow-xs">
                  <img
                    src={showcaseImages[activeShowcaseIdx]?.image_url}
                    alt={showcaseImages[activeShowcaseIdx]?.alt_text || productName}
                    className="max-h-full max-w-full object-contain rounded-2xl transition-transform duration-300 group-hover:scale-102"
                  />
                  <div className="absolute top-3 left-3 px-3 py-1 rounded-full bg-base-100/90 dark:bg-base-100/90 backdrop-blur-md border border-base-300 text-[11px] font-bold text-base-content/80 shadow-xs flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-primary" />
                    <span>Photo {activeShowcaseIdx + 1} of {showcaseImages.length}</span>
                  </div>

                  {/* "Cover" Badge at Bottom-Left matching User Reference Image 2 */}
                  <div className="absolute bottom-3 left-3 px-3 py-1 rounded-xl bg-base-100/95 dark:bg-base-100/90 backdrop-blur-md border border-base-300 text-xs font-black text-base-content shadow-xs flex items-center gap-1.5 select-none">
                    <span className="w-2 h-2 rounded-full bg-primary" />
                    <span>{activeShowcaseIdx === 0 ? "Cover" : `Photo #${activeShowcaseIdx + 1}`}</span>
                  </div>

                  <div className="absolute top-3 right-3 flex items-center gap-1.5">
                    {activeShowcaseIdx !== 0 && (
                      <button
                        type="button"
                        onClick={() => handleSetCoverCatalogImage(activeShowcaseIdx)}
                        className="px-2.5 py-1 rounded-xl bg-base-100/90 hover:bg-base-100 text-xs font-bold text-primary border border-base-300 shadow-xs flex items-center gap-1 cursor-pointer transition-all"
                        title="Set as catalog cover photo"
                      >
                        <Sparkles className="w-3 h-3 text-primary" />
                        <span>Set Cover</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleRemoveShowcaseImage(activeShowcaseIdx)}
                      className="w-8 h-8 rounded-full bg-base-100/90 hover:bg-rose-50 text-base-content/70 hover:text-rose-600 shadow-md flex items-center justify-center border border-base-300 cursor-pointer transition-all"
                      title="Remove image"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Horizontal Thumbnail Strip Below (Image 2) */}
                <div className="flex items-center gap-3 overflow-x-auto pb-1.5 pt-1 scrollbar-thin">
                  {showcaseImages.map((img, idx) => {
                    const isActive = idx === activeShowcaseIdx;
                    return (
                      <div
                        key={idx}
                        onClick={() => setActiveShowcaseIdx(idx)}
                        className={`relative w-16 h-16 sm:w-18 sm:h-18 rounded-2xl overflow-hidden shrink-0 cursor-pointer transition-all bg-base-100 dark:bg-base-200/50 ${
                          isActive
                            ? "ring-2 ring-primary border-2 border-transparent shadow-sm scale-102"
                            : "border-2 border-base-300 opacity-75 hover:opacity-100 hover:border-primary/50"
                        }`}
                      >
                        <img
                          src={img.image_url}
                          alt={`Thumbnail ${idx + 1}`}
                          className="w-full h-full object-cover"
                        />
                      </div>
                    );
                  })}

                  {/* Dashed Add Card with Royal Indigo Circular + (Matching User Theme) */}
                  <label
                    htmlFor="catalog-gallery-file-input"
                    className="w-16 h-16 sm:w-18 sm:h-18 rounded-2xl border-2 border-dashed border-base-300 hover:border-primary bg-base-100 dark:bg-base-200/40 flex items-center justify-center cursor-pointer transition-all shrink-0 hover:bg-primary/5 group shadow-2xs"
                    title="Add more catalog showcase photos"
                  >
                    <div className="w-7 h-7 rounded-full bg-gradient-to-r from-indigo-600 to-indigo-700 group-hover:from-indigo-500 group-hover:to-indigo-600 flex items-center justify-center text-white shadow-xs transition-transform group-hover:scale-110">
                      <Plus className="w-4 h-4 stroke-[3]" />
                    </div>
                    <input
                      id="catalog-gallery-file-input"
                      type="file"
                      accept="image/*"
                      multiple
                      hidden
                      onChange={(e) => {
                        handleCatalogImagesUpload(e.target.files);
                        e.target.value = "";
                      }}
                    />
                  </label>
                </div>
              </div>
            ) : (
              /* Empty Dropzone State (Image 7 with dark mode & brand theme fix) */
              <div
                onClick={() => fileInputRef.current?.click()}
                className="aspect-square w-full rounded-3xl bg-base-100 dark:bg-base-200/40 border-2 border-dashed border-base-300 hover:border-primary/60 hover:bg-base-200/50 overflow-hidden flex flex-col items-center justify-center p-8 text-center cursor-pointer group shadow-xs transition-colors"
              >
                <div className="w-16 h-16 rounded-2xl bg-indigo-50/80 dark:bg-indigo-950/40 border border-indigo-100 dark:border-indigo-900/50 flex items-center justify-center text-indigo-600 dark:text-indigo-400 mb-3 shadow-xs group-hover:scale-105 transition-transform">
                  <UploadCloud className="w-8 h-8 text-indigo-600 dark:text-indigo-400" />
                </div>
                <span className="text-xs font-bold text-base-content block">
                  Upload Primary Product Photo
                </span>
                <span className="text-[11px] text-base-content/50 mt-1 block">
                  Supports JPG, PNG, WEBP up to 10MB
                </span>
                <span className="mt-3 rounded-2xl px-5 py-2 text-xs font-bold bg-white dark:bg-base-100 border border-slate-200 dark:border-base-300 text-base-content shadow-xs hover:bg-slate-50 dark:hover:bg-base-200 hover:border-primary/50 transition-all">
                  Browse File
                </span>
              </div>
            )}

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              multiple
              hidden
              onChange={(e) => {
                handleCatalogImagesUpload(e.target.files);
                e.target.value = "";
              }}
            />
          </div>

          {/* ================================================================= */}
          {/* SECTION 4: BARCODE GLOBAL SETTINGS                                */}
          {/* ================================================================= */}
          <div className="bg-base-100 rounded-3xl border border-slate-200/80 dark:border-base-300/80 p-6 sm:p-7 shadow-xs space-y-4">
            <h2 className="text-base font-bold text-base-content tracking-tight flex items-center gap-2">
              <Barcode className="w-4 h-4 text-primary" />
              Barcode Generation Policy
            </h2>

            <div className="space-y-3">
              <label className="flex items-center gap-3 p-3.5 rounded-2xl bg-base-200/40 border border-base-300 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={barcodeSettings.auto_generate}
                  onChange={(e) =>
                    setBarcodeSettings((prev) => ({
                      ...prev,
                      auto_generate: e.target.checked,
                    }))
                  }
                  className="checkbox checkbox-primary checkbox-sm rounded-lg"
                />
                <div>
                  <span className="text-xs font-bold text-base-content block">
                    Auto-Generate Variant Barcodes
                  </span>
                  <span className="text-[10px] text-base-content/40 block">
                    Automatically assigns internal barcodes if left empty
                  </span>
                </div>
              </label>

              <FormSelect
                label="Default Barcode Standard"
                value={barcodeSettings.barcode_type}
                options={BARCODE_TYPES.map((bt) => ({
                  value: bt,
                  label: bt === "INTERNAL" ? "Internal Store Standard (INT)" : bt,
                }))}
                onChange={(val) =>
                  setBarcodeSettings((prev) => ({ ...prev, barcode_type: val }))
                }
              />
            </div>
          </div>
        </div>
      </div>

      {/* ================================================================= */}
      {/* BOTTOM SECTION: FULL WIDTH PRODUCT VARIANTS, PRICING & PHOTOS     */}
      {/* ================================================================= */}
      <div className="mt-8 space-y-6">
        <div className="bg-base-100 rounded-3xl border border-slate-200/80 dark:border-base-300/80 p-6 sm:p-8 shadow-xs space-y-6">
          <div className="flex items-center justify-between border-b border-base-200 pb-4">
            <div>
              <h2 className="text-lg font-bold text-base-content tracking-tight flex items-center gap-2.5">
                <Layers className="w-5 h-5 text-primary" />
                Product Variants, Multi-Tier Pricing & Photos ({variants.length})
              </h2>
              <p className="text-xs text-base-content/50 mt-0.5">
                Each SKU variant owns its specific color, size, photo, selling price, purchase cost, barcode, and tax slab
              </p>
            </div>

            <div className="flex items-center gap-2.5">
              <Button
                type="button"
                variant="outline"
                size="sm"
                icon={Sparkles}
                onClick={() => {
                  setShowMatrixGen((prev) => !prev);
                  if (!matrixGen.sizeGroupId && sizeGroupId) {
                    setMatrixGen((prev) => ({ ...prev, sizeGroupId }));
                  }
                }}
              >
                {showMatrixGen ? "Hide Generator" : "Generate Sizes × Colors"}
              </Button>
              <Button
                type="button"
                variant="clip-six"
                size="sm"
                icon={Plus}
                onClick={addVariant}
              >
                Add Variant
              </Button>
            </div>
          </div>

          {/* ========================================================= */}
          {/* MATRIX VARIANT GENERATOR (Sizes x Colors Bulk Creator)   */}
          {/* ========================================================= */}
          {showMatrixGen && (
            <div className="p-5 rounded-3xl bg-base-200/50 border border-primary/20 space-y-4 shadow-sm animate-in fade-in-50">
              <div className="flex items-center justify-between border-b border-base-300 pb-3">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
                    <Sparkles className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-base-content">
                      Matrix Variant Generator (Sizes × Colors)
                    </h3>
                    <p className="text-[11px] text-base-content/50">
                      Instantly generate all combinations of selected sizes and colors with SKU, naming, and baseline pricing.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowMatrixGen(false)}
                  className="p-1.5 rounded-xl hover:bg-base-300 text-base-content/50 hover:text-base-content transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* 1. Size Group & Material Selection */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <FormSelect
                  label="Filter Sizes by Size Group"
                  value={matrixGen.sizeGroupId || sizeGroupId}
                  options={[
                    { value: "", label: "— All Size Groups / Standalone Sizes —" },
                    ...sizeGroups.map((sg) => ({
                      value: String(sg.id),
                      label: getSizeGroupName(sg),
                    })),
                  ]}
                  onChange={(val) => setMatrixGen((prev) => ({ ...prev, sizeGroupId: val, selectedSizes: [] }))}
                  placeholder="— All Size Groups —"
                />

                <FormSelect
                  label="Material / Fabric (Optional)"
                  value={matrixGen.materialId}
                  options={[
                    { value: "", label: "— None —" },
                    ...materials.map((m) => ({
                      value: String(m.id),
                      label: getMaterialName(m),
                    })),
                  ]}
                  onChange={(val) => setMatrixGen((prev) => ({ ...prev, materialId: val }))}
                  placeholder="— None —"
                />
              </div>

              {/* 2. Multi-Select Sizes */}
              {(() => {
                const targetGroupId = matrixGen.sizeGroupId || sizeGroupId;
                const availableSizes = targetGroupId
                  ? sizes.filter((s) => getSizeGroupIdFromSize(s) === String(targetGroupId))
                  : sizes;
                const allSelected = availableSizes.length > 0 && availableSizes.every((s) => matrixGen.selectedSizes.includes(String(s.id)));

                return (
                  <div className="space-y-2 p-3.5 rounded-2xl bg-base-100 border border-base-300">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-bold text-base-content flex items-center gap-1.5">
                        <Ruler className="w-3.5 h-3.5 text-primary" />
                        Select Sizes ({matrixGen.selectedSizes.length} selected of {availableSizes.length})
                      </label>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            if (allSelected) {
                              setMatrixGen((prev) => ({ ...prev, selectedSizes: [] }));
                            } else {
                              setMatrixGen((prev) => ({
                                ...prev,
                                selectedSizes: availableSizes.map((s) => String(s.id)),
                              }));
                            }
                          }}
                          className="text-[11px] font-bold text-primary hover:underline cursor-pointer"
                        >
                          {allSelected ? "Clear All" : "Select All Sizes"}
                        </button>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 flex-wrap max-h-36 overflow-y-auto scrollbar-thin">
                      {availableSizes.map((s) => {
                        const isSelected = matrixGen.selectedSizes.includes(String(s.id));
                        return (
                          <button
                            type="button"
                            key={s.id}
                            onClick={() => {
                              setMatrixGen((prev) => ({
                                ...prev,
                                selectedSizes: isSelected
                                  ? prev.selectedSizes.filter((id) => id !== String(s.id))
                                  : [...prev.selectedSizes, String(s.id)],
                              }));
                            }}
                            className={`px-3 py-1 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer border ${
                              isSelected
                                ? "bg-primary text-primary-content border-primary shadow-xs"
                                : "bg-base-200/60 border-base-300 text-base-content/75 hover:border-primary/50"
                            }`}
                          >
                            {isSelected && <Check className="w-3 h-3 stroke-[3]" />}
                            <span>{getSizeName(s)}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })()}

              {/* 3. Multi-Select Colors */}
              {(() => {
                const allColorsSelected = colors.length > 0 && colors.every((c) => matrixGen.selectedColors.includes(String(c.id)));

                return (
                  <div className="space-y-2 p-3.5 rounded-2xl bg-base-100 border border-base-300">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-bold text-base-content flex items-center gap-1.5">
                        <Palette className="w-3.5 h-3.5 text-primary" />
                        Select Colors ({matrixGen.selectedColors.length} selected of {colors.length})
                      </label>
                      <button
                        type="button"
                        onClick={() => {
                          if (allColorsSelected) {
                            setMatrixGen((prev) => ({ ...prev, selectedColors: [] }));
                          } else {
                            setMatrixGen((prev) => ({
                              ...prev,
                              selectedColors: colors.map((c) => String(c.id)),
                            }));
                          }
                        }}
                        className="text-[11px] font-bold text-primary hover:underline cursor-pointer"
                      >
                        {allColorsSelected ? "Clear All" : "Select All Colors"}
                      </button>
                    </div>

                    <div className="flex items-center gap-2 flex-wrap max-h-36 overflow-y-auto scrollbar-thin">
                      {colors.map((c) => {
                        const isSelected = matrixGen.selectedColors.includes(String(c.id));
                        const hex = getColorHex(c);
                        return (
                          <button
                            type="button"
                            key={c.id}
                            onClick={() => {
                              setMatrixGen((prev) => ({
                                ...prev,
                                selectedColors: isSelected
                                  ? prev.selectedColors.filter((id) => id !== String(c.id))
                                  : [...prev.selectedColors, String(c.id)],
                              }));
                            }}
                            className={`px-2.5 py-1 rounded-xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer border ${
                              isSelected
                                ? "bg-primary text-primary-content border-primary shadow-xs"
                                : "bg-base-200/60 border-base-300 text-base-content/75 hover:border-primary/50"
                            }`}
                          >
                            <span
                              className="w-3.5 h-3.5 rounded-full border border-black/15 shadow-2xs shrink-0"
                              style={{ backgroundColor: hex || "#CCCCCC" }}
                            />
                            <span>{getColorName(c)}</span>
                            {isSelected && <Check className="w-3 h-3 stroke-[3]" />}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })()}

              {/* 4. Rates & Summary Generation Button */}
              <div className="p-3.5 rounded-2xl bg-base-100 border border-base-300 space-y-3">
                <span className="text-xs font-bold text-base-content block">
                  Default Pricing for Generated Variants (Optional)
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <input
                    type="number"
                    step="0.01"
                    placeholder={`Retail Price (₹) ${bulkRetailPrice ? `(Default: ${bulkRetailPrice})` : ""}`}
                    value={matrixGen.retailPrice}
                    onChange={(e) => setMatrixGen((prev) => ({ ...prev, retailPrice: e.target.value }))}
                    className="w-full px-3 py-2 text-xs rounded-xl bg-base-200/60 border border-base-300 text-base-content placeholder:text-base-content/40 font-mono font-bold focus:outline-none focus:border-primary"
                  />
                  <input
                    type="number"
                    step="0.01"
                    placeholder={`MRP (₹) ${bulkMrp ? `(Default: ${bulkMrp})` : ""}`}
                    value={matrixGen.mrp}
                    onChange={(e) => setMatrixGen((prev) => ({ ...prev, mrp: e.target.value }))}
                    className="w-full px-3 py-2 text-xs rounded-xl bg-base-200/60 border border-base-300 text-base-content placeholder:text-base-content/40 font-mono focus:outline-none focus:border-primary"
                  />
                  <input
                    type="number"
                    step="0.01"
                    placeholder={`Purchase Price (₹) ${bulkPurchasePrice ? `(Default: ${bulkPurchasePrice})` : ""}`}
                    value={matrixGen.purchasePrice}
                    onChange={(e) => setMatrixGen((prev) => ({ ...prev, purchasePrice: e.target.value }))}
                    className="w-full px-3 py-2 text-xs rounded-xl bg-base-200/60 border border-base-300 text-base-content placeholder:text-base-content/40 font-mono focus:outline-none focus:border-primary"
                  />
                </div>
              </div>

              {/* Generate Button */}
              <div className="flex items-center justify-between pt-1">
                <span className="text-xs text-base-content/60">
                  {matrixGen.selectedSizes.length > 0 && matrixGen.selectedColors.length > 0
                    ? `Will generate up to ${matrixGen.selectedSizes.length * matrixGen.selectedColors.length} variants (${matrixGen.selectedSizes.length} sizes × ${matrixGen.selectedColors.length} colors)`
                    : matrixGen.selectedSizes.length > 0
                    ? `Will generate up to ${matrixGen.selectedSizes.length} size variants`
                    : matrixGen.selectedColors.length > 0
                    ? `Will generate up to ${matrixGen.selectedColors.length} color variants`
                    : "Select at least one Size or Color"}
                </span>

                <Button
                  type="button"
                  variant="clip-six"
                  size="sm"
                  icon={Sparkles}
                  onClick={handleGenerateMatrixVariants}
                  disabled={matrixGen.selectedSizes.length === 0 && matrixGen.selectedColors.length === 0}
                >
                  Generate Variants
                </Button>
              </div>
            </div>
          )}

          {/* Quick Bulk Pricing Helper (Applies rates to all variants) */}
          <div className="relative z-20 p-4 rounded-2xl bg-base-200/40 border border-base-300 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-base-content flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-amber-500" />
                Fast Rates Apply (Populate all variants at once)
              </span>
              <Button
                type="button"
                variant="clip-six"
                size="xs"
                icon={Check}
                onClick={handleApplyBulkRates}
              >
                Apply To All
              </Button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <input
                type="number"
                step="0.01"
                placeholder="Retail Price (₹)"
                value={bulkRetailPrice}
                onChange={(e) => setBulkRetailPrice(e.target.value)}
                className="w-full px-3.5 py-2 text-xs rounded-xl bg-base-100 border border-base-300 text-base-content placeholder:text-base-content/40 font-mono font-bold focus:outline-none focus:border-primary"
              />
              <input
                type="number"
                step="0.01"
                placeholder="MRP (₹)"
                value={bulkMrp}
                onChange={(e) => setBulkMrp(e.target.value)}
                className="w-full px-3.5 py-2 text-xs rounded-xl bg-base-100 border border-base-300 text-base-content placeholder:text-base-content/40 font-mono focus:outline-none focus:border-primary"
              />
              <input
                type="number"
                step="0.01"
                placeholder="Purchase (₹)"
                value={bulkPurchasePrice}
                onChange={(e) => setBulkPurchasePrice(e.target.value)}
                className="w-full px-3.5 py-2 text-xs rounded-xl bg-base-100 border border-base-300 text-base-content placeholder:text-base-content/40 font-mono focus:outline-none focus:border-primary"
              />
              <FormSelect
                size="sm"
                value={bulkTaxId}
                options={[
                  { value: "", label: "— No Tax (0%) —" },
                  ...sortedTaxes.map((t) => ({
                    value: String(t.id),
                    label: getTaxLabel(t),
                  })),
                ]}
                onChange={setBulkTaxId}
                placeholder="— No Tax (0%) —"
              />
            </div>
          </div>

          {/* Variant Cards List */}
          <div className="space-y-4">
            {variants.map((v, vIdx) => {
              const isExpanded = expandedVariantIdx === vIdx;
              const retailPriceObj = v.prices?.find((p) => p.price_type === "RETAIL") || v.prices?.[0] || {};
              const variantColorObj = colors.find((c) => String(c.id) === String(v.color_id));
              const colorHex = getColorHex(variantColorObj);
              const discountPercent = calculateDiscount(retailPriceObj.mrp, retailPriceObj.selling_price);
              const resolveImgStr = (im) => {
                if (!im) return "";
                if (typeof im === "string") return im;
                return im.preview_url || im.image_url || im.url || "";
              };
              const variantImages = Array.isArray(v.images) && v.images.length > 0
                ? v.images.map(resolveImgStr).filter(Boolean)
                : v.image_url
                ? [resolveImgStr(v.image_url)].filter(Boolean)
                : [];
              const activeImgIdx = variantActiveImgIdx[vIdx] !== undefined && variantActiveImgIdx[vIdx] < variantImages.length
                ? variantActiveImgIdx[vIdx]
                : 0;
              const activeImgUrl = variantImages[activeImgIdx] || variantImages[0] || "";

              // Resolve dynamic sizes for this variant (strictly scoped to variant's or product's selected size group)
              const currentVSizeGroupId = v.size_group_id || sizeGroupId;
              let variantSizes = [];
              if (currentVSizeGroupId) {
                variantSizes = sizes.filter((s) => getSizeGroupIdFromSize(s) === String(currentVSizeGroupId));
              }

              // Selected size IDs for this variant (supporting multiple sizes inside 1 variant card)
              const selectedSizeIds = Array.isArray(v.selected_size_ids) && v.selected_size_ids.length > 0
                ? v.selected_size_ids.map(String)
                : (v.size_id ? [String(v.size_id)] : []);
              const selectedSizesForCard = sizes.filter((s) => selectedSizeIds.includes(String(s.id)));

              return (
                <div
                  key={v.key || v.id || vIdx}
                  className={`rounded-3xl border transition-all ${
                    isExpanded
                      ? "border-slate-300 dark:border-base-content/30 bg-base-100 shadow-md ring-1 ring-slate-200 dark:ring-base-content/10"
                      : "border-slate-200/80 dark:border-base-300 bg-base-100/70 dark:bg-base-200/20 hover:border-primary/40"
                  }`}
                >
                  {/* Collapsed Header Bar */}
                  <div
                    onClick={() => setExpandedVariantIdx(isExpanded ? null : vIdx)}
                    className="p-4 sm:p-5 flex items-center justify-between cursor-pointer select-none"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      {/* Thumbnail indicator */}
                      <div className="w-12 h-12 rounded-2xl bg-base-200/80 border border-slate-200 dark:border-base-300 overflow-hidden flex items-center justify-center shrink-0 shadow-2xs">
                        {variantImages[0] ? (
                          <img
                            src={normalizeProductImageUrl(variantImages[0]) || ""}
                            alt="Variant"
                            className="w-full h-full object-cover"
                            onError={(e) => {
                              e.currentTarget.style.display = "none";
                            }}
                          />
                        ) : (
                          <ImageIcon className="w-5 h-5 text-base-content/30" />
                        )}
                      </div>

                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-bold text-xs sm:text-sm text-base-content font-mono truncate">
                            {v.sku || `[SKU #${vIdx + 1}]`}
                          </span>

                          {/* Color swatch dot pill */}
                          {variantColorObj && (
                            <span className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-base-200/70 border border-base-300/60 text-xs font-semibold text-base-content">
                              <span
                                className="w-2.5 h-2.5 rounded-full border border-black/15 shadow-2xs shrink-0"
                                style={{ backgroundColor: colorHex || "#CCCCCC" }}
                              />
                              <span>{getColorName(variantColorObj)}</span>
                            </span>
                          )}

                          {/* Multiple Size Badges */}
                          {selectedSizesForCard.length > 0 ? (
                            <div className="flex items-center gap-1 flex-wrap">
                              {selectedSizesForCard.slice(0, 5).map((sObj) => (
                                <span key={sObj.id} className="badge badge-sm badge-neutral font-bold rounded-lg px-2">
                                  {getSizeName(sObj)}
                                </span>
                              ))}
                              {selectedSizesForCard.length > 5 && (
                                <span className="text-[10px] font-bold text-base-content/60">
                                  +{selectedSizesForCard.length - 5}
                                </span>
                              )}
                              <span className="text-[10px] text-base-content/50 font-semibold ml-0.5">
                                ({selectedSizesForCard.length} size{selectedSizesForCard.length === 1 ? "" : "s"})
                              </span>
                            </div>
                          ) : (
                            <span className="badge badge-sm badge-ghost text-base-content/40 font-normal">
                              No sizes selected
                            </span>
                          )}

                          {v.variant_name && !variantColorObj && (
                            <span className="badge badge-sm badge-neutral font-medium rounded-lg">
                              {v.variant_name}
                            </span>
                          )}

                          {v.is_default && (
                            <span className="badge badge-sm bg-primary/10 text-primary font-bold border border-primary/20 rounded-lg px-2">
                              Default Variant
                            </span>
                          )}
                        </div>

                        <div className="text-xs text-base-content/60 flex items-center gap-2.5 mt-1 font-mono">
                          <span className="font-bold text-emerald-600 dark:text-emerald-400">
                            ₹{retailPriceObj.selling_price || "0.00"}
                          </span>
                          {retailPriceObj.mrp && (
                            <span className="line-through text-base-content/40">
                              MRP: ₹{retailPriceObj.mrp}
                            </span>
                          )}
                          {discountPercent && (
                            <span className="text-[10px] font-bold text-primary bg-primary/10 border border-primary/20 px-1.5 py-0.5 rounded-md">
                              {discountPercent}% OFF
                            </span>
                          )}
                          {v.prices?.length > 1 && (
                            <span className="text-base-content/40">• {v.prices.length} price tiers</span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
                      <button
                        type="button"
                        onClick={() => duplicateVariant(vIdx)}
                        className="px-2.5 py-1 rounded-xl text-xs font-semibold bg-base-100 hover:bg-base-200 text-base-content border border-base-300 flex items-center gap-1.5 transition-all cursor-pointer shadow-2xs"
                        title="Add another color variant (inherits sizes and prices)"
                      >
                        <Copy className="w-3.5 h-3.5 text-primary" />
                        <span className="hidden sm:inline">Add Another Color</span>
                      </button>
                      {variants.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeVariant(vIdx)}
                          className="p-2 rounded-xl text-base-content/40 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors"
                          title="Remove Variant"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                      <div className="w-8 h-8 rounded-xl bg-base-200/60 flex items-center justify-center text-base-content/50">
                        {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                      </div>
                    </div>
                  </div>

                  {/* Expanded Variant Form */}
                  {isExpanded && (
                    <div className="p-5 sm:p-6 pt-2 border-t border-slate-200/80 dark:border-base-200 space-y-6">
                      {/* 1. Variant Identifiers: SKU, Code, Name */}
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between">
                            <label className="text-xs font-bold text-base-content/70">
                              Variant SKU
                            </label>
                            <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-primary/10 text-primary border border-primary/20">
                              Auto-generated
                            </span>
                          </div>
                          <input
                            type="text"
                            readOnly
                            disabled
                            tabIndex={-1}
                            value={v.sku || ""}
                            placeholder="Auto-generated by backend (e.g. PF-MEN-001-BLU-M)"
                            className="w-full px-4 py-2.5 text-xs sm:text-sm rounded-xl bg-base-200/60 dark:bg-base-200/40 border border-base-300 font-mono font-bold uppercase text-base-content/70 placeholder:text-base-content/40 cursor-not-allowed select-none focus:outline-none transition-all"
                          />
                          <p className="text-[10px] text-base-content/45">
                            Unique SKU managed and assigned by the backend system.
                          </p>
                        </div>

                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between">
                            <label className="text-xs font-bold text-base-content/70">
                              Variant Code
                            </label>
                            <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-primary/10 text-primary border border-primary/20">
                              Auto-generated
                            </span>
                          </div>
                          <input
                            type="text"
                            readOnly
                            disabled
                            tabIndex={-1}
                            value={v.variant_code || ""}
                            placeholder="Auto-generated (e.g. BLU-M)"
                            className="w-full px-4 py-2.5 text-xs sm:text-sm rounded-xl bg-base-200/60 dark:bg-base-200/40 border border-base-300 font-mono uppercase text-base-content/70 placeholder:text-base-content/40 cursor-not-allowed select-none focus:outline-none transition-all"
                          />
                          <p className="text-[10px] text-base-content/45">
                            Auto-assigned code derived from variant attributes or sequence.
                          </p>
                        </div>

                        <div className="space-y-1.5">
                          <label className="text-xs font-bold text-base-content/70">
                            Variant Name
                          </label>
                          <input
                            type="text"
                            value={v.variant_name}
                            onChange={(e) => updateVariantField(vIdx, "variant_name", e.target.value)}
                            placeholder="Blue / M"
                            className="w-full px-4 py-2.5 text-xs sm:text-sm rounded-xl bg-base-100 border border-base-300 font-medium text-base-content placeholder:text-base-content/40 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
                          />
                        </div>
                      </div>

                      {/* 2. Color, Material & Unit Specification */}
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 p-4 rounded-2xl bg-base-200/40 border border-base-300">
                        {/* Color Selection Section */}
                        <div className="space-y-2">
                          <div className="flex items-center justify-between">
                            <label className="text-xs font-bold text-base-content/70 flex items-center gap-1.5">
                              <Palette className="w-3.5 h-3.5 text-primary" /> Variant Color
                            </label>
                            <span className="text-[10px] text-base-content/40">1 color per card</span>
                          </div>

                          {/* Quick Color Swatches */}
                          {colors.length > 0 && (
                            <div className="flex items-center gap-1.5 flex-wrap">
                              {colors.slice(0, 10).map((c) => {
                                const hex = getColorHex(c);
                                const isSelected = String(v.color_id) === String(c.id);
                                return (
                                  <button
                                    type="button"
                                    key={c.id}
                                    onClick={() => updateVariantField(vIdx, "color_id", String(c.id))}
                                    className={`w-7 h-7 rounded-full transition-all flex items-center justify-center shrink-0 cursor-pointer shadow-2xs ${
                                      isSelected
                                        ? "ring-2 ring-primary ring-offset-2 scale-110"
                                        : "ring-1 ring-black/10 hover:scale-105"
                                    }`}
                                    style={{ backgroundColor: hex || "#CCCCCC" }}
                                    title={getColorName(c)}
                                  >
                                    {isSelected && (
                                      <Check
                                        className={`w-3.5 h-3.5 stroke-[3] ${
                                          hex && (hex === "#FFFFFF" || hex.toLowerCase() === "#fff" || hex.toLowerCase() === "#f5f5dc" || hex.toLowerCase() === "#fffdd0" || hex.toLowerCase() === "#e6e6fa")
                                            ? "text-black"
                                            : "text-white"
                                        }`}
                                      />
                                    )}
                                  </button>
                                );
                              })}
                            </div>
                          )}

                          <FormSelect
                            label=""
                            value={v.color_id}
                            options={colors.map((c) => ({
                              value: String(c.id),
                              label: getColorName(c),
                              color: getColorHex(c),
                              sub: c.colorCode || c.color_code || "",
                            }))}
                            onChange={(val) => updateVariantField(vIdx, "color_id", val)}
                            placeholder="— Select Color —"
                            error={errors[`variant_${vIdx}_color`]}
                          />
                        </div>

                        {/* Material / Fabric */}
                        <div className="space-y-1">
                          <FormSelect
                            label="Material / Fabric"
                            value={v.material_id}
                            options={materials.map((m) => ({
                              value: String(m.id),
                              label: getMaterialName(m),
                              sub: m.materialCode || m.material_code || "",
                            }))}
                            onChange={(val) => updateVariantField(vIdx, "material_id", val)}
                            placeholder="— Material —"
                          />
                        </div>

                        {/* Measurement Unit */}
                        <div className="space-y-1">
                          <FormSelect
                            label="Measurement Unit"
                            value={v.unit_id || defaultUnitId}
                            options={units.map((u) => ({
                              value: String(u.id),
                              label: `${getUnitName(u)} (${getUnitSymbol(u)})`,
                              sub: u.unitCode || u.unit_code || "",
                            }))}
                            onChange={(val) => updateVariantField(vIdx, "unit_id", val)}
                            placeholder="— Unit —"
                          />
                        </div>
                      </div>

                      {/* 3. MULTIPLE SIZES SELECTION FOR THIS VARIANT */}
                      <div className="p-4 sm:p-5 rounded-2xl bg-base-200/40 border border-base-300 space-y-4">
                        <div className="flex items-center justify-between flex-wrap gap-2">
                          <div>
                            <label className="text-xs font-bold text-base-content flex items-center gap-1.5">
                              <Ruler className="w-3.5 h-3.5 text-primary" />
                              Multiple Sizes Selection ({selectedSizesForCard.length} of {variantSizes.length} sizes selected)
                            </label>
                            <p className="text-[11px] text-base-content/50 mt-0.5">
                              Select all sizes available for this variant. All sizes share this card's photos and pricing.
                            </p>
                          </div>

                          <div className="flex items-center gap-2">
                            {variantSizes.length > 0 && (
                              <button
                                type="button"
                                onClick={() => handleSelectAllSizesForVariant(vIdx, variantSizes)}
                                className="text-[11px] font-bold text-primary hover:underline cursor-pointer"
                              >
                                {selectedSizesForCard.length === variantSizes.length ? "Clear All" : "Select All Sizes"}
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => setSizeModalOpen(true)}
                              className="text-[11px] font-bold text-primary hover:underline flex items-center gap-1 cursor-pointer"
                            >
                              <Plus className="w-3 h-3" /> Add Size
                            </button>
                          </div>
                        </div>
                        {errors[`variant_${vIdx}_size_group`] && (
                          <p className="text-[11px] text-rose-500 font-medium px-2 py-1 bg-rose-500/10 rounded-lg">
                            {errors[`variant_${vIdx}_size_group`]}
                          </p>
                        )}

                        {/* Interactive Size Chips (Multi-Select) */}
                        {variantSizes.length > 0 ? (
                          <div className="flex items-center gap-2 flex-wrap">
                            {variantSizes.map((s) => {
                              const sId = String(s.id);
                              const isSelected = selectedSizeIds.includes(sId);
                              return (
                                <button
                                  type="button"
                                  key={s.id}
                                  onClick={() => handleToggleVariantSize(vIdx, sId)}
                                  className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer border ${
                                    isSelected
                                      ? "bg-primary text-primary-content border-primary shadow-xs"
                                      : "bg-base-100 border-base-300 text-base-content/75 hover:border-primary/50 hover:bg-base-200/50"
                                  }`}
                                >
                                  <span>{getSizeName(s)}</span>
                                  {isSelected ? (
                                    <Check className="w-3.5 h-3.5 stroke-[3]" />
                                  ) : (
                                    <Plus className="w-3 h-3 text-base-content/30" />
                                  )}
                                </button>
                              );
                            })}
                          </div>
                        ) : (
                          <div className="p-3 rounded-xl bg-base-100 border border-dashed border-base-300 text-center">
                            <p className="text-xs text-base-content/50">
                              {currentVSizeGroupId
                                ? "No sizes found in the selected Size Group."
                                : "Select a Size Group in section 1 above to filter sizes for this product."}
                            </p>
                          </div>
                        )}

                        {/* Selected Sizes & Auto-generated SKUs Table */}
                        {selectedSizesForCard.length > 0 && (
                          <div className="rounded-xl border border-base-300 bg-base-100 overflow-hidden">
                            <div className="px-3.5 py-2 bg-base-200/50 border-b border-base-300 flex items-center justify-between text-xs font-bold text-base-content/70">
                              <span>Configured Sizes ({selectedSizesForCard.length})</span>
                              <span className="text-[11px] font-mono text-base-content/50">
                                Pricing Inherited from this Card
                              </span>
                            </div>
                            <div className="divide-y divide-base-200 max-h-48 overflow-y-auto scrollbar-thin">
                              {selectedSizesForCard.map((sObj) => {
                                const sName = getSizeName(sObj);
                                const sCode = sObj?.sizeCode || sObj?.size_code || sName;
                                const cCode = variantColorObj ? (variantColorObj.colorCode || variantColorObj.color_code || variantColorObj.color_name?.slice(0, 3).toUpperCase()) : "";
                                const skuPreview = `${productCode || "PF-PROD"}-${[cCode, sCode].filter(Boolean).join("-")}`;
                                return (
                                  <div key={sObj.id} className="px-3.5 py-2 flex items-center justify-between flex-wrap gap-2 text-xs">
                                    <div className="flex items-center gap-2.5">
                                      <span className="badge badge-sm badge-neutral font-bold rounded-lg px-2">
                                        {sName}
                                      </span>
                                      <span className="font-mono text-base-content/70 text-[11px]">
                                        SKU: <span className="font-bold text-base-content">{skuPreview}</span>
                                      </span>
                                    </div>
                                    <div className="flex items-center gap-3">
                                      <span className="font-mono text-[11px] text-emerald-600 dark:text-emerald-400 font-bold">
                                        ₹{retailPriceObj.selling_price || "0.00"}
                                      </span>
                                      {retailPriceObj.mrp && (
                                        <span className="font-mono text-[10px] text-base-content/40 line-through">
                                          ₹{retailPriceObj.mrp}
                                        </span>
                                      )}
                                      <button
                                        type="button"
                                        onClick={() => handleToggleVariantSize(vIdx, String(sObj.id))}
                                        className="text-base-content/40 hover:text-rose-500 transition-colors p-1 cursor-pointer"
                                        title="Remove this size"
                                      >
                                        <Trash2 className="w-3.5 h-3.5" />
                                      </button>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        )}
                      </div>

                      {/* =================================================== */}
                      {/* 3. Variant Photo Gallery & Showcase (Image 4)       */}
                      {/* =================================================== */}
                      <div className="p-4 sm:p-5 rounded-3xl bg-base-100 border border-base-300 space-y-3.5">
                        {/* Header bar matching Reference Image 4 */}
                        <div className="flex items-center justify-between flex-wrap gap-2">
                          <div className="flex items-center gap-2">
                            <ImageIcon className="w-4 h-4 text-primary" />
                            <div>
                              <div className="flex items-center gap-2">
                                <label className="text-xs font-bold text-base-content">
                                  Variant Photos (Color Gallery — Shared Across All Sizes)
                                </label>
                                {variantImages.length > 0 && (
                                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-primary/10 text-primary border border-primary/20">
                                    {variantImages.length} Photo{variantImages.length === 1 ? "" : "s"}
                                  </span>
                                )}
                              </div>
                              <span className="text-[11px] text-base-content/50 block">
                                Upload photos for this color once. Photos apply to all selected sizes without duplicating cards.
                              </span>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              setVariantUrlOpen((prev) => ({
                                ...prev,
                                [vIdx]: !prev[vIdx],
                              }))
                            }
                            className="text-xs font-bold text-primary hover:underline cursor-pointer"
                          >
                            {variantUrlOpen[vIdx] ? "Hide URL" : "+ Image URL"}
                          </button>
                        </div>

                        {/* URL input if opened */}
                        {variantUrlOpen[vIdx] && (
                          <div className="flex items-center gap-2 p-2 rounded-2xl bg-base-200 border border-base-300 shadow-2xs">
                            <input
                              type="text"
                              value={variantUrlInputText[vIdx] || ""}
                              onChange={(e) =>
                                setVariantUrlInputText((prev) => ({
                                  ...prev,
                                  [vIdx]: e.target.value,
                                }))
                              }
                              placeholder="Paste variant image URL (e.g. https://... or /uploads/...)..."
                              className="flex-1 px-3 py-1.5 text-xs rounded-xl bg-base-100 border border-base-300 text-base-content placeholder:text-base-content/40 focus:outline-none focus:border-primary font-mono"
                              onKeyDown={(e) => {
                                if (e.key === "Enter") {
                                  e.preventDefault();
                                  handleAddVariantImageUrl(vIdx, variantUrlInputText[vIdx]);
                                  setVariantUrlInputText((prev) => ({ ...prev, [vIdx]: "" }));
                                }
                              }}
                            />
                            <Button
                              type="button"
                              variant="clip-six"
                              size="xs"
                              onClick={() => {
                                handleAddVariantImageUrl(vIdx, variantUrlInputText[vIdx]);
                                setVariantUrlInputText((prev) => ({ ...prev, [vIdx]: "" }));
                              }}
                            >
                              Add
                            </Button>
                          </div>
                        )}

                        {/* Multi-Image Variant Gallery Layout (Pixel-Perfect Matching User Reference Image 2) */}
                        {variantImages.length > 0 ? (
                          <div className="grid grid-cols-1 md:grid-cols-12 gap-3.5 items-stretch">
                            {/* Left: Large Featured Cover Preview (taking 7 of 12 columns) */}
                            <div className="md:col-span-7 relative aspect-square sm:aspect-[4/3] md:aspect-auto rounded-2xl bg-base-100 dark:bg-base-200/40 border border-base-300 overflow-hidden flex items-center justify-center p-3 group shadow-2xs min-h-[250px] md:min-h-[290px]">
                              {(() => {
                                const curSrc = normalizeProductImageUrl(activeImgUrl || variantImages[0]);
                                return curSrc ? (
                                  <img
                                    src={curSrc}
                                    alt={`Variant Angle ${activeImgIdx + 1}`}
                                    className="max-h-full max-w-full object-contain rounded-xl transition-transform duration-300 group-hover:scale-102"
                                    onError={(e) => {
                                      e.currentTarget.style.display = "none";
                                    }}
                                  />
                                ) : (
                                  <div className="flex flex-col items-center justify-center text-base-content/40 p-4">
                                    <ImageIcon className="w-10 h-10 stroke-[1.5] mb-2 text-base-content/30" />
                                    <span className="text-xs font-semibold text-base-content/50">Upload or Select Photo to Preview</span>
                                  </div>
                                );
                              })()}

                              {/* "Cover" Badge at Bottom-Left (Pixel-perfect matching User Reference Image 2) */}
                              <div className="absolute bottom-3 left-3 px-3 py-1 rounded-xl bg-base-100/95 dark:bg-base-100/90 backdrop-blur-md border border-base-300 text-xs font-black text-base-content shadow-xs flex items-center gap-1.5 select-none">
                                <span className="w-2 h-2 rounded-full bg-primary" />
                                <span>{activeImgIdx === 0 ? "Cover" : `Angle #${activeImgIdx + 1}`}</span>
                              </div>

                              {/* Top-Right Quick Controls: Set Cover (if not cover), Replace, Remove */}
                              <div className="absolute top-3 right-3 flex items-center gap-1.5">
                                {activeImgIdx !== 0 && (
                                  <button
                                    type="button"
                                    onClick={() => handleSetCoverVariantImage(vIdx, activeImgIdx)}
                                    className="px-2.5 py-1 rounded-xl bg-base-100/90 hover:bg-base-100 text-xs font-bold text-primary border border-base-300 shadow-xs flex items-center gap-1 cursor-pointer transition-all"
                                    title="Make this photo the SKU Cover"
                                  >
                                    <Sparkles className="w-3 h-3 text-primary" />
                                    <span>Set Cover</span>
                                  </button>
                                )}

                                <label
                                  htmlFor={`var-replace-${vIdx}-${activeImgIdx}`}
                                  className="p-1.5 rounded-xl bg-base-100/90 hover:bg-base-100 text-base-content/70 hover:text-base-content border border-base-300 shadow-xs cursor-pointer transition-all"
                                  title="Replace this photo"
                                >
                                  <Edit2 className="w-3.5 h-3.5" />
                                  <input
                                    id={`var-replace-${vIdx}-${activeImgIdx}`}
                                    type="file"
                                    accept="image/*"
                                    hidden
                                    onChange={(e) => {
                                      if (e.target.files?.[0]) {
                                        handleReplaceVariantImage(vIdx, activeImgIdx, e.target.files[0]);
                                      }
                                      e.target.value = "";
                                    }}
                                  />
                                </label>

                                <button
                                  type="button"
                                  onClick={() => handleRemoveVariantImage(vIdx, activeImgIdx)}
                                  className="p-1.5 rounded-xl bg-base-100/90 hover:bg-rose-50 text-base-content/70 hover:text-rose-600 border border-base-300 shadow-xs cursor-pointer transition-all"
                                  title="Remove this photo"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>

                            {/* Right: 2x2 Multi-Angle Thumbnail Grid + Dashed Add Slot (taking 5 of 12 columns) */}
                            <div className="md:col-span-5 grid grid-cols-2 gap-2.5 content-start">
                              {variantImages.map((imgUrl, imgIdx) => {
                                const isSelected = imgIdx === activeImgIdx;
                                const isCover = imgIdx === 0;
                                return (
                                  <div
                                    key={imgIdx}
                                    onClick={() => setVariantActiveImgIdx((prev) => ({ ...prev, [vIdx]: imgIdx }))}
                                    className={`relative aspect-square rounded-2xl bg-base-100 dark:bg-base-200/40 border overflow-hidden cursor-pointer transition-all p-1 flex items-center justify-center group ${
                                      isSelected
                                        ? "ring-2 ring-primary border-primary shadow-xs scale-102"
                                        : "border-base-300 opacity-80 hover:opacity-100 hover:border-primary/50"
                                    }`}
                                  >
                                    <img
                                      src={normalizeProductImageUrl(typeof imgUrl === "string" ? imgUrl : imgUrl?.image_url) || ""}
                                      alt={`Angle ${imgIdx + 1}`}
                                      className="w-full h-full object-cover rounded-xl"
                                      onError={(e) => {
                                        e.currentTarget.style.display = "none";
                                      }}
                                    />

                                    {isCover && (
                                      <span className="absolute top-2 left-2 text-[9px] font-black uppercase px-1.5 py-0.5 rounded-md bg-primary text-primary-content shadow-2xs">
                                        Cover
                                      </span>
                                    )}

                                    {/* Hover overlay with quick actions */}
                                    <div className="absolute inset-0 bg-black/45 opacity-0 group-hover:opacity-100 transition-opacity rounded-2xl flex items-center justify-center gap-1.5 p-1">
                                      {!isCover && (
                                        <button
                                          type="button"
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            handleSetCoverVariantImage(vIdx, imgIdx);
                                          }}
                                          className="w-7 h-7 rounded-lg bg-base-100 text-primary flex items-center justify-center shadow-xs hover:scale-110 transition-transform font-bold text-xs"
                                          title="Make this photo the Cover"
                                        >
                                          ★
                                        </button>
                                      )}
                                      <button
                                        type="button"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          handleRemoveVariantImage(vIdx, imgIdx);
                                        }}
                                        className="w-7 h-7 rounded-lg bg-base-100 text-rose-600 flex items-center justify-center shadow-xs hover:scale-110 transition-transform"
                                        title="Remove this angle"
                                      >
                                        <Trash2 className="w-3.5 h-3.5" />
                                      </button>
                                    </div>
                                  </div>
                                );
                              })}

                              {/* Dashed Add Card with '+' Icon (Matching Image 2 exactly) */}
                              <label
                                htmlFor={`var-add-photo-${vIdx}`}
                                className="aspect-square rounded-2xl border-2 border-dashed border-base-300 hover:border-primary bg-base-200/20 hover:bg-primary/5 flex flex-col items-center justify-center cursor-pointer transition-all group shadow-2xs text-center p-2"
                                title="Add another photo / angle for this SKU"
                              >
                                <div className="w-8 h-8 rounded-full bg-primary/10 group-hover:bg-primary text-primary group-hover:text-primary-content flex items-center justify-center transition-all group-hover:scale-110 shadow-2xs">
                                  <Plus className="w-5 h-5 stroke-[2.5]" />
                                </div>
                                <span className="text-[10px] font-bold text-base-content/60 group-hover:text-primary mt-1.5 transition-colors">
                                  Add Photo
                                </span>
                                <input
                                  id={`var-add-photo-${vIdx}`}
                                  type="file"
                                  accept="image/*"
                                  multiple
                                  hidden
                                  onChange={(e) => {
                                    handleVariantImagesUpload(vIdx, e.target.files);
                                    e.target.value = "";
                                  }}
                                />
                              </label>
                            </div>
                          </div>
                        ) : (
                          /* Empty State with Aligned Multi-Slot Layout matching Image 2 */
                          <div className="grid grid-cols-1 md:grid-cols-12 gap-3.5 items-stretch">
                            {/* Left: Featured Cover Placeholder Dropzone */}
                            <div
                              onClick={() => {
                                const el = document.getElementById(`var-file-empty-cover-${vIdx}`);
                                el?.click();
                              }}
                              className="md:col-span-7 relative rounded-2xl bg-base-200/40 hover:bg-base-200/70 border-2 border-dashed border-base-300 hover:border-primary transition-all flex flex-col items-center justify-center p-6 text-center cursor-pointer min-h-[240px] md:min-h-[280px] group shadow-2xs"
                            >
                              <div className="w-14 h-14 rounded-2xl bg-base-100 border border-base-300 flex items-center justify-center text-primary mb-3 shadow-2xs group-hover:scale-105 transition-transform">
                                <UploadCloud className="w-7 h-7 text-primary" />
                              </div>
                              <span className="text-xs sm:text-sm font-bold text-base-content block">
                                Upload Variant Cover Photo
                              </span>
                              <span className="text-[11px] text-base-content/50 mt-1 max-w-xs block">
                                Main image displayed for {v.variant_name || v.sku || "this SKU"} across catalog cards and invoices.
                              </span>
                              <span className="rounded-full px-4 py-1.5 text-xs font-bold bg-base-100 border border-base-300 text-base-content shadow-2xs hover:bg-base-200 mt-3 group-hover:border-primary transition-colors">
                                Browse Cover Photo
                              </span>
                              <input
                                id={`var-file-empty-cover-${vIdx}`}
                                type="file"
                                accept="image/*"
                                multiple
                                hidden
                                onChange={(e) => {
                                  handleVariantImagesUpload(vIdx, e.target.files);
                                  e.target.value = "";
                                }}
                              />
                            </div>

                            {/* Right: 2x2 Empty Angle Placeholders + '+' Slot */}
                            <div className="md:col-span-5 grid grid-cols-2 gap-2.5 content-start">
                              <label
                                htmlFor={`var-file-empty-angles-${vIdx}`}
                                className="aspect-square rounded-2xl border-2 border-dashed border-base-300 hover:border-primary bg-base-200/20 hover:bg-primary/5 flex flex-col items-center justify-center cursor-pointer transition-all group p-2 text-center"
                              >
                                <span className="text-[10px] font-bold text-base-content/40 group-hover:text-primary">Angle 1</span>
                                <span className="text-[9px] text-base-content/30 mt-0.5">Side View</span>
                              </label>

                              <label
                                htmlFor={`var-file-empty-angles-${vIdx}`}
                                className="aspect-square rounded-2xl border-2 border-dashed border-base-300 hover:border-primary bg-base-200/20 hover:bg-primary/5 flex flex-col items-center justify-center cursor-pointer transition-all group p-2 text-center"
                              >
                                <span className="text-[10px] font-bold text-base-content/40 group-hover:text-primary">Angle 2</span>
                                <span className="text-[9px] text-base-content/30 mt-0.5">Back View</span>
                              </label>

                              <label
                                htmlFor={`var-file-empty-angles-${vIdx}`}
                                className="aspect-square rounded-2xl border-2 border-dashed border-base-300 hover:border-primary bg-base-200/20 hover:bg-primary/5 flex flex-col items-center justify-center cursor-pointer transition-all group p-2 text-center"
                              >
                                <span className="text-[10px] font-bold text-base-content/40 group-hover:text-primary">Angle 3</span>
                                <span className="text-[9px] text-base-content/30 mt-0.5">Detail / Fabric</span>
                              </label>

                              {/* Dashed '+' Slot */}
                              <label
                                htmlFor={`var-file-empty-angles-${vIdx}`}
                                className="aspect-square rounded-2xl border-2 border-dashed border-base-300 hover:border-primary bg-base-200/30 hover:bg-primary/5 flex flex-col items-center justify-center cursor-pointer transition-all group p-2 text-center"
                                title="Browse multi-angle photos for this SKU"
                              >
                                <div className="w-8 h-8 rounded-full bg-primary/10 group-hover:bg-primary text-primary group-hover:text-primary-content flex items-center justify-center transition-all group-hover:scale-110 shadow-2xs">
                                  <Plus className="w-5 h-5 stroke-[2.5]" />
                                </div>
                                <span className="text-[10px] font-bold text-base-content/60 group-hover:text-primary mt-1.5 transition-colors">
                                  Add Photos
                                </span>
                                <input
                                  id={`var-file-empty-angles-${vIdx}`}
                                  type="file"
                                  accept="image/*"
                                  multiple
                                  hidden
                                  onChange={(e) => {
                                    handleVariantImagesUpload(vIdx, e.target.files);
                                    e.target.value = "";
                                  }}
                                />
                              </label>
                            </div>
                          </div>
                        )}
                      </div>

                      {/* =================================================== */}
                      {/* 4. Variant Multi-Tier Pricing (product_prices)      */}
                      {/* =================================================== */}
                      <div className="p-4 rounded-2xl bg-base-100 border border-base-300 space-y-3.5">
                        <div className="flex items-center justify-between flex-wrap gap-2">
                          <div className="flex items-center gap-2">
                            <DollarSign className="w-4 h-4 text-primary" />
                            <div>
                              <span className="text-xs font-bold text-base-content block">
                                Variant Price Tiers (Inherited by All Selected Sizes)
                              </span>
                              <span className="text-[11px] text-base-content/50 block">
                                Prices defined here automatically apply to all sizes selected for this color variant.
                              </span>
                            </div>
                          </div>
                          <Button
                            type="button"
                            variant="outline"
                            size="xs"
                            icon={Plus}
                            onClick={() => addVariantPriceTier(vIdx)}
                          >
                            Add Price Tier
                          </Button>
                        </div>

                        <div className="space-y-2.5">
                          {v.prices.map((p, pIdx) => {
                            const disc = calculateDiscount(p.mrp, p.selling_price);
                            const marg = calculateMargin(p.purchase_price, p.selling_price);

                            return (
                              <div
                                key={pIdx}
                                style={{ zIndex: Math.max(1, 40 - pIdx) }}
                                className="relative grid grid-cols-2 sm:grid-cols-12 gap-3 p-3 rounded-2xl bg-base-200 border border-base-300 items-center shadow-2xs"
                              >
                                {/* Price Tier Type */}
                                <div className="space-y-1 col-span-2 sm:col-span-2">
                                  <label className="text-[10px] font-bold text-base-content/60">
                                    Price Tier
                                  </label>
                                  <FormSelect
                                    size="sm"
                                    searchable={false}
                                    value={p.price_type}
                                    options={PRICE_TYPES.map((pt) => ({
                                      value: pt,
                                      label: pt,
                                    }))}
                                    onChange={(val) => updateVariantPrice(vIdx, pIdx, "price_type", val)}
                                    placeholder="Tier"
                                  />
                                </div>

                                {/* Selling Price */}
                                <div className="space-y-1 col-span-1 sm:col-span-2">
                                  <div className="flex items-center justify-between">
                                    <label className="text-[10px] font-bold text-base-content/60">
                                      Selling (₹) *
                                    </label>
                                    {disc && (
                                      <span className="text-[9px] font-bold text-primary bg-primary/10 px-1 rounded">
                                        {disc}% off
                                      </span>
                                    )}
                                  </div>
                                  <input
                                    type="number"
                                    step="0.01"
                                    value={p.selling_price}
                                    onChange={(e) => updateVariantPrice(vIdx, pIdx, "selling_price", e.target.value)}
                                    placeholder="799.00"
                                    className="w-full px-3 py-1.5 text-xs rounded-xl bg-base-100 border border-base-300 font-mono font-bold text-base-content placeholder:text-base-content/40 focus:outline-none focus:border-primary"
                                  />
                                </div>

                                {/* MRP */}
                                <div className="space-y-1 col-span-1 sm:col-span-2">
                                  <label className="text-[10px] font-bold text-base-content/60">
                                    MRP (₹)
                                  </label>
                                  <input
                                    type="number"
                                    step="0.01"
                                    value={p.mrp}
                                    onChange={(e) => updateVariantPrice(vIdx, pIdx, "mrp", e.target.value)}
                                    placeholder="999.00"
                                    className="w-full px-3 py-1.5 text-xs rounded-xl bg-base-100 border border-base-300 font-mono text-base-content placeholder:text-base-content/40 focus:outline-none focus:border-primary"
                                  />
                                </div>

                                {/* Purchase Cost */}
                                <div className="space-y-1 col-span-1 sm:col-span-2">
                                  <div className="flex items-center justify-between">
                                    <label className="text-[10px] font-bold text-base-content/60">
                                      Purchase (₹)
                                    </label>
                                    {marg && (
                                      <span className="text-[9px] font-bold text-blue-500 bg-blue-500/10 px-1 rounded">
                                        +{marg}%
                                      </span>
                                    )}
                                  </div>
                                  <input
                                    type="number"
                                    step="0.01"
                                    value={p.purchase_price}
                                    onChange={(e) => updateVariantPrice(vIdx, pIdx, "purchase_price", e.target.value)}
                                    placeholder="450.00"
                                    className="w-full px-3 py-1.5 text-xs rounded-xl bg-base-100 border border-base-300 font-mono text-base-content placeholder:text-base-content/40 focus:outline-none focus:border-primary"
                                  />
                                </div>

                                {/* Cost Price */}
                                <div className="space-y-1 col-span-1 sm:col-span-2">
                                  <label className="text-[10px] font-bold text-base-content/60">
                                    Cost (₹)
                                  </label>
                                  <input
                                    type="number"
                                    step="0.01"
                                    value={p.cost_price}
                                    onChange={(e) => updateVariantPrice(vIdx, pIdx, "cost_price", e.target.value)}
                                    placeholder="400.00"
                                    className="w-full px-3 py-1.5 text-xs rounded-xl bg-base-100 border border-base-300 font-mono text-base-content placeholder:text-base-content/40 focus:outline-none focus:border-primary"
                                  />
                                </div>

                                {/* Min Selling Price */}
                                <div className="space-y-1 col-span-1 sm:col-span-1">
                                  <label className="text-[10px] font-bold text-base-content/60">
                                    Min (₹)
                                  </label>
                                  <input
                                    type="number"
                                    step="0.01"
                                    value={p.min_selling_price}
                                    onChange={(e) => updateVariantPrice(vIdx, pIdx, "min_selling_price", e.target.value)}
                                    placeholder="699.00"
                                    className="w-full px-2 py-1.5 text-xs rounded-xl bg-base-100 border border-base-300 font-mono text-base-content placeholder:text-base-content/40 focus:outline-none focus:border-primary"
                                  />
                                </div>

                                {/* Action button */}
                                <div className="flex items-center justify-end col-span-2 sm:col-span-1 pt-3 sm:pt-0">
                                  {v.prices.length > 1 && (
                                    <button
                                      type="button"
                                      onClick={() => removeVariantPriceTier(vIdx, pIdx)}
                                      className="w-7 h-7 rounded-lg hover:bg-rose-50 text-rose-500 flex items-center justify-center transition-colors cursor-pointer"
                                      title="Remove Price Tier"
                                    >
                                      <X className="w-4 h-4" />
                                    </button>
                                  )}
                                </div>

                                {(errors[`variant_${vIdx}_price_${pIdx}_sell_mrp`] ||
                                  errors[`variant_${vIdx}_price_${pIdx}_min_sell`] ||
                                  errors[`variant_${vIdx}_price_${pIdx}_type`] ||
                                  errors[`variant_${vIdx}_price_${pIdx}_sell`] ||
                                  errors[`variant_${vIdx}_price_${pIdx}_mrp`] ||
                                  errors[`variant_${vIdx}_price_${pIdx}_purch`] ||
                                  errors[`variant_${vIdx}_price_${pIdx}_cost`] ||
                                  errors[`variant_${vIdx}_price_${pIdx}_min`] ||
                                  errors[`variants_${vIdx}_prices_${pIdx}_selling_price`] ||
                                  errors[`variants_${vIdx}_prices_${pIdx}_price_type`]) && (
                                  <div className="col-span-2 sm:col-span-12 px-2.5 py-1 rounded-lg bg-rose-500/10 border border-rose-500/20 text-[11px] text-rose-500 font-medium">
                                    {errors[`variant_${vIdx}_price_${pIdx}_sell_mrp`] ||
                                      errors[`variant_${vIdx}_price_${pIdx}_min_sell`] ||
                                      errors[`variant_${vIdx}_price_${pIdx}_type`] ||
                                      errors[`variant_${vIdx}_price_${pIdx}_sell`] ||
                                      errors[`variant_${vIdx}_price_${pIdx}_mrp`] ||
                                      errors[`variant_${vIdx}_price_${pIdx}_purch`] ||
                                      errors[`variant_${vIdx}_price_${pIdx}_cost`] ||
                                      errors[`variant_${vIdx}_price_${pIdx}_min`] ||
                                      errors[`variants_${vIdx}_prices_${pIdx}_selling_price`] ||
                                      errors[`variants_${vIdx}_prices_${pIdx}_price_type`]}
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </div>

                      {/* 5. Variant Barcode (1 per variant) & Tax Slab */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                        {(() => {
                          const curBc = v.barcodes?.[0] || null;
                          const targetFmt = (
                            curBc?.barcode_type ||
                            barcodeSettings.barcode_type ||
                            "INTERNAL"
                          ).toUpperCase();
                          const isInternalBc = targetFmt === "INTERNAL";
                          const willBackendGenBc =
                            isInternalBc &&
                            (!curBc?.id || Boolean(curBc?.regenerate) || !curBc?.barcode);

                          return (
                            <div className="space-y-1.5">
                              <div className="flex items-center justify-between gap-2">
                                <label className="text-xs font-bold text-base-content/70">
                                  Variant Barcode
                                </label>
                                {isInternalBc && curBc?.id ? (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      updateVariantField(vIdx, "barcodes", [
                                        {
                                          ...curBc,
                                          regenerate: !curBc.regenerate,
                                        },
                                      ])
                                    }
                                    className="inline-flex items-center gap-1 text-[10px] font-bold text-primary hover:underline cursor-pointer"
                                  >
                                    <RefreshCw className="w-2.5 h-2.5" />
                                    {curBc.regenerate ? "Keep Existing" : "Regenerate on Backend"}
                                  </button>
                                ) : (
                                  <span className="rounded-full px-2.5 py-0.5 text-[10px] font-bold bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/20">
                                    {isInternalBc ? "1 Barcode • Backend Auto" : "Manufacturer EAN"}
                                  </span>
                                )}
                              </div>
                              <div className="flex items-center gap-2">
                                {isInternalBc ? (
                                  <div className="flex-1 px-3.5 py-2 text-xs sm:text-sm rounded-xl bg-base-200/55 border border-base-300 font-mono font-bold flex items-center justify-between gap-2 select-none">
                                    {willBackendGenBc ? (
                                      <span className="text-emerald-700 dark:text-emerald-300 font-sans font-semibold text-xs flex items-center gap-1.5 truncate">
                                        <Sparkles className="w-3.5 h-3.5 shrink-0" />
                                        Auto-generated by backend (GS1 EAN-13)
                                      </span>
                                    ) : (
                                      <span className="text-primary truncate">{curBc.barcode}</span>
                                    )}
                                    <Lock className="w-3.5 h-3.5 text-base-content/45 shrink-0" />
                                  </div>
                                ) : (
                                  <input
                                    type="text"
                                    value={curBc?.barcode || ""}
                                    onChange={(e) => {
                                      const val = e.target.value.trim();
                                      updateVariantField(
                                        vIdx,
                                        "barcodes",
                                        val
                                          ? [
                                              {
                                                ...(curBc?.id ? { id: curBc.id } : {}),
                                                ...(curBc?.variant_item_id
                                                  ? { variant_item_id: curBc.variant_item_id }
                                                  : {}),
                                                barcode: val,
                                                barcode_type: targetFmt,
                                                is_primary: true,
                                              },
                                            ]
                                          : curBc?.id
                                          ? [{ ...curBc, barcode: "", barcode_type: targetFmt }]
                                          : [{ barcode: "", barcode_type: targetFmt, is_primary: true }]
                                      );
                                    }}
                                    placeholder="Scan or enter manufacturer barcode"
                                    className="flex-1 px-4 py-2 text-xs sm:text-sm rounded-xl bg-base-100 border border-base-300 font-mono text-base-content placeholder:text-base-content/40 focus:outline-none focus:border-primary"
                                  />
                                )}
                                <select
                                  value={targetFmt}
                                  onChange={(e) => {
                                    const fmt = e.target.value;
                                    const origType = curBc?.orig_barcode_type || curBc?.barcode_type;
                                    const origCode = curBc?.orig_barcode ?? curBc?.barcode ?? "";
                                    updateVariantField(
                                      vIdx,
                                      "barcodes",
                                      curBc
                                        ? [
                                            {
                                              ...curBc,
                                              barcode_type: fmt,
                                              barcode:
                                                fmt === "INTERNAL" && origType === "INTERNAL"
                                                  ? origCode
                                                  : fmt !== "INTERNAL" &&
                                                    origType === "INTERNAL" &&
                                                    curBc.barcode === origCode
                                                  ? ""
                                                  : curBc.barcode,
                                              is_primary: true,
                                              regenerate:
                                                Boolean(curBc.id) &&
                                                fmt === "INTERNAL" &&
                                                Boolean(origType) &&
                                                origType !== "INTERNAL",
                                            },
                                          ]
                                        : [{ barcode: "", barcode_type: fmt, is_primary: true }]
                                    );
                                  }}
                                  className="px-2.5 py-2 text-xs rounded-xl bg-base-100 border border-base-300 font-mono focus:outline-none focus:border-primary"
                                >
                                  {BARCODE_TYPES.map((bt) => (
                                    <option key={bt} value={bt}>
                                      {bt}
                                    </option>
                                  ))}
                                </select>
                              </div>
                            </div>
                          );
                        })()}

                        <FormSelect
                          label="Variant GST Tax Slab"
                          value={v.taxes?.[0]?.tax_id ? String(v.taxes[0].tax_id) : ""}
                          options={[
                            { value: "", label: "— No Tax / Exempt (0%) —" },
                            ...sortedTaxes.map((t) => ({
                              value: String(t.id),
                              label: getTaxLabel(t),
                            })),
                          ]}
                          onChange={(val) => {
                            updateVariantField(
                              vIdx,
                              "taxes",
                              val ? [{ tax_id: Number(val), is_primary: true }] : []
                            );
                          }}
                          placeholder="— No Tax / Exempt (0%) —"
                        />
                      </div>

                      {/* Set as Default Variant Toggle */}
                      <div className="pt-2 flex items-center justify-between border-t border-base-200">
                        <label className="flex items-center gap-2 cursor-pointer select-none">
                          <input
                            type="radio"
                            name="defaultVariantRadio"
                            checked={Boolean(v.is_default)}
                            onChange={() => setDefaultVariant(vIdx)}
                            className="radio radio-primary radio-sm"
                          />
                          <span className="text-xs font-bold text-base-content">
                            Set as Default SKU for Catalog
                          </span>
                        </label>

                        {v.is_default && (
                          <span className="text-[11px] font-bold text-primary bg-primary/10 border border-primary/20 px-2.5 py-0.5 rounded-full">
                            Primary Showcase Variant
                          </span>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Sticky Bottom Action Bar matching User Reference Image 1 & 3 Theme */}
      <div className="fixed bottom-0 left-0 right-0 z-40 bg-base-100/90 backdrop-blur-md border-t border-base-300 py-3 px-6 shadow-xl">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-primary animate-pulse" />
            <span className="text-xs text-base-content/60 font-medium">
              {variants.length} variant{variants.length === 1 ? "" : "s"} configured
            </span>
          </div>

          <div className="flex items-center gap-3">
            <Button
              type="button"
              variant="outline"
              size="sm"
              icon={FileText}
              onClick={() => handleSave(true)}
              disabled={isSaving}
            >
              Save Draft
            </Button>

            <Button
              type="button"
              variant="clip-six"
              size="sm"
              icon={Check}
              onClick={() => handleSave(false)}
              loading={isSaving}
            >
              {isEdit ? "Save Changes" : "Add Product"}
            </Button>
          </div>
        </div>
      </div>

      {/* In-Page Quick Master Creation Modals (Category, Brand, Unit, Size Group, Size) */}
      {categoryModalOpen && (
        <CategoryFormModal
          isOpen={categoryModalOpen}
          onClose={() => setCategoryModalOpen(false)}
          saving={createCategoryMutation.isPending}
          initialCompanyId={effectiveCompanyId ? Number(effectiveCompanyId) : null}
          onSubmit={async ({ values, imageFile }) => {
            try {
              const res = await createCategoryMutation.mutateAsync({ data: values, imageFile });
              const newId = res?.data?.id || res?.id;
              await handleRefreshLookups();
              if (newId) setCategoryId(String(newId));
              setCategoryModalOpen(false);
              toast.success("Category created successfully!");
              return res;
            } catch (err) {
              const errMap = err?.response?.data?.errors || {
                category_name: err?.response?.data?.message || err?.message || "Failed to create category",
              };
              return { errors: errMap };
            }
          }}
        />
      )}

      {brandModalOpen && (
        <BrandFormModal
          isOpen={brandModalOpen}
          onClose={() => setBrandModalOpen(false)}
          saving={createBrandMutation.isPending}
          initialCompanyId={effectiveCompanyId ? Number(effectiveCompanyId) : null}
          onSubmit={async ({ values, logoFile }) => {
            try {
              const res = await createBrandMutation.mutateAsync({ data: values, logoFile });
              const newId = res?.data?.id || res?.id;
              await handleRefreshLookups();
              if (newId) setBrandId(String(newId));
              setBrandModalOpen(false);
              toast.success("Brand created successfully!");
              return res;
            } catch (err) {
              const errMap = err?.response?.data?.errors || {
                brand_name: err?.response?.data?.message || err?.message || "Failed to create brand",
              };
              return { errors: errMap };
            }
          }}
        />
      )}

      {unitModalOpen && (
        <UnitFormModal
          isOpen={unitModalOpen}
          onClose={() => setUnitModalOpen(false)}
          saving={createUnitMutation.isPending}
          initialCompanyId={effectiveCompanyId ? Number(effectiveCompanyId) : null}
          onSubmit={async ({ values }) => {
            try {
              const res = await createUnitMutation.mutateAsync(values);
              const newId = res?.data?.id || res?.id;
              await handleRefreshLookups();
              if (newId) setDefaultUnitId(String(newId));
              setUnitModalOpen(false);
              toast.success("Unit created successfully!");
              return res;
            } catch (err) {
              const errMap = err?.response?.data?.errors || {
                unit_name: err?.response?.data?.message || err?.message || "Failed to create unit",
              };
              return { errors: errMap };
            }
          }}
        />
      )}

      {sizeGroupModalOpen && (
        <SizeGroupFormModal
          isOpen={sizeGroupModalOpen}
          onClose={() => setSizeGroupModalOpen(false)}
          saving={createSizeGroupMutation.isPending}
          initialCompanyId={effectiveCompanyId ? Number(effectiveCompanyId) : null}
          onSubmit={async ({ values }) => {
            try {
              const res = await createSizeGroupMutation.mutateAsync(values);
              const newId = res?.data?.id || res?.id;
              await handleRefreshLookups();
              if (newId) handleSizeGroupChange(String(newId));
              setSizeGroupModalOpen(false);
              toast.success("Size group created successfully!");
              return res;
            } catch (err) {
              const errMap = err?.response?.data?.errors || {
                size_group_name: err?.response?.data?.message || err?.message || "Failed to create size group",
              };
              return { errors: errMap };
            }
          }}
        />
      )}

      {sizeModalOpen && (
        <SizeFormModal
          isOpen={sizeModalOpen}
          onClose={() => setSizeModalOpen(false)}
          saving={createSizeMutation.isPending}
          initialCompanyId={effectiveCompanyId ? Number(effectiveCompanyId) : null}
          initialSizeGroupId={
            sizeGroupId
              ? Number(sizeGroupId)
              : expandedVariantIdx !== null && variants[expandedVariantIdx]?.size_group_id
              ? Number(variants[expandedVariantIdx].size_group_id)
              : null
          }
          onSubmit={async ({ values }) => {
            try {
              const res = await createSizeMutation.mutateAsync(values);
              const newId = res?.data?.id || res?.id;
              await handleRefreshLookups();
              if (newId && expandedVariantIdx !== null) {
                updateVariantField(expandedVariantIdx, "size_id", String(newId));
              }
              setSizeModalOpen(false);
              toast.success("Size created successfully!");
              return res;
            } catch (err) {
              const errMap = err?.response?.data?.errors || {
                size_name: err?.response?.data?.message || err?.message || "Failed to create size",
              };
              return { errors: errMap };
            }
          }}
        />
      )}
    </div>
  );
}
