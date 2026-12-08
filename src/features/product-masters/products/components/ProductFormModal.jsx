import React, { useState, useEffect, useMemo, useRef } from "react";
import { useSelector } from "react-redux";
import {
  X,
  Package,
  Sparkles,
  Layers,
  Building,
  Tag,
  FileText,
  Check,
  Zap,
  Ruler,
  AlertCircle,
  Image as ImageIcon,
  Upload,
  Star,
  Trash2,
  Link,
  Plus,
  UploadCloud,
} from "lucide-react";
import { Button } from "../../../../common/components/ui/buttons/index.js";
import { useModalAnimation } from "../../../../common/hooks/useModalAnimation.js";
import { CompanySelect } from "../../../company/components/index.js";
import FormSelect from "./FormSelect.jsx";
import { useCompanies } from "../../../company/hooks/useCompanies.js";
import { useCategories } from "../../categories/hooks/useCategories.js";
import { useSubcategories } from "../../sub-categories/hooks/useSubCategories.js";
import { useBrands, useAllBrands } from "../../brand/hooks/useBrands.js";
import { useProductTypes } from "../../product-types/hooks/useProductTypes.js";
import { useAllUnits } from "../../units/hooks/useUnits.js";
import { useFullProduct } from "../hooks/useProducts.js";
import { normalizeProductImageUrl } from "../utils/productHelper.js";

/**
 * ProductFormModal
 * Clean, high-end modal implementing CRUD strictly for the `products` table.
 *
 * Supported table schema:
 * - company_id (BIGINT NOT NULL)
 * - product_code (VARCHAR(50) NOT NULL)
 * - product_name (VARCHAR(255) NOT NULL)
 * - category_id (BIGINT NOT NULL)
 * - subcategory_id (BIGINT)
 * - brand_id (BIGINT)
 * - product_type_id (BIGINT)
 * - description (TEXT)
 * - short_description (TEXT)
 * - manufacturer_name (VARCHAR(150))
 * - manufacturer_part_no (VARCHAR(100))
 * - default_unit_id (BIGINT NOT NULL)
 * - is_variant_product (BOOLEAN NOT NULL DEFAULT TRUE)
 * - track_stock (BOOLEAN NOT NULL DEFAULT TRUE)
 * - allow_negative_stock (BOOLEAN NOT NULL DEFAULT FALSE)
 * - is_active (BOOLEAN NOT NULL DEFAULT TRUE)
 */
export default function ProductFormModal({
  isOpen = false,
  open,
  mode = "add", // "add" | "edit"
  isEdit = false,
  initialData = null,
  initialCompanyId = "",
  saving = false,
  isLoading = false,
  onClose,
  onSubmit,
}) {
  const isModalOpen = open ?? isOpen ?? false;
  const isEditing = mode === "edit" || isEdit;
  const isSubmitting = saving || isLoading;

  const { isRendered, handleClose, backdropClasses, cardClasses } = useModalAnimation(
    isModalOpen,
    onClose
  );

  const currentUser = useSelector((state) => state.auth?.user);
  const roleCode = String(currentUser?.roleCode || currentUser?.role || "").toUpperCase();
  const userCompanyId = currentUser?.companyId || currentUser?.company_id;
  const canSelectCompany = (roleCode === "SUPERADMIN" || roleCode === "ADMIN") && !userCompanyId;

  // Companies directory
  const { data: companiesResp } = useCompanies({ limit: 100, status: "active" });
  const companies = Array.isArray(companiesResp?.data)
    ? companiesResp.data
    : Array.isArray(companiesResp?.data?.companies)
    ? companiesResp.data.companies
    : Array.isArray(companiesResp)
    ? companiesResp
    : [];

  const [companyId, setCompanyId] = useState("");
  const effectiveCompanyId = companyId || initialCompanyId || userCompanyId || (companies[0]?.id ? String(companies[0].id) : "");

  // Relational Lookups scoped to effectiveCompanyId
  const { data: categoriesResp } = useCategories({
    company_id: effectiveCompanyId ? Number(effectiveCompanyId) : undefined,
    limit: 100,
    is_active: true,
  });
  const categories = Array.isArray(categoriesResp?.data)
    ? categoriesResp.data
    : Array.isArray(categoriesResp?.data?.categories)
    ? categoriesResp.data.categories
    : Array.isArray(categoriesResp)
    ? categoriesResp
    : [];

  const { data: subcategoriesResp } = useSubcategories({
    company_id: effectiveCompanyId ? Number(effectiveCompanyId) : undefined,
    limit: 100,
    is_active: true,
  });
  const allSubcategories = Array.isArray(subcategoriesResp?.data)
    ? subcategoriesResp.data
    : Array.isArray(subcategoriesResp?.data?.subcategories)
    ? subcategoriesResp.data.subcategories
    : Array.isArray(subcategoriesResp)
    ? subcategoriesResp
    : [];

  const extractList = (resp) => {
    if (!resp) return [];
    if (Array.isArray(resp)) return resp;
    if (Array.isArray(resp.data)) return resp.data;
    if (Array.isArray(resp.brands)) return resp.brands;
    if (Array.isArray(resp.categories)) return resp.categories;
    if (Array.isArray(resp.subcategories)) return resp.subcategories;
    if (Array.isArray(resp.product_types)) return resp.product_types;
    if (Array.isArray(resp.productTypes)) return resp.productTypes;
    if (Array.isArray(resp.units)) return resp.units;
    if (resp.data && typeof resp.data === "object") {
      if (Array.isArray(resp.data.brands)) return resp.data.brands;
      if (Array.isArray(resp.data.categories)) return resp.data.categories;
      if (Array.isArray(resp.data.subcategories)) return resp.data.subcategories;
      if (Array.isArray(resp.data.productTypes)) return resp.data.productTypes;
      if (Array.isArray(resp.data.units)) return resp.data.units;
      for (const key of Object.keys(resp.data)) {
        if (Array.isArray(resp.data[key])) return resp.data[key];
      }
    }
    return [];
  };

  const { data: brandsResp } = useAllBrands({
    company_id: effectiveCompanyId ? Number(effectiveCompanyId) : undefined,
    is_active: true,
  });
  const { data: brandsPaginatedResp } = useBrands({
    company_id: effectiveCompanyId ? Number(effectiveCompanyId) : undefined,
    limit: 100,
    is_active: true,
  });
  const brands = useMemo(() => {
    const l1 = extractList(brandsResp);
    if (l1.length > 0) return l1;
    return extractList(brandsPaginatedResp);
  }, [brandsResp, brandsPaginatedResp]);

  const { data: typesResp } = useProductTypes({
    company_id: effectiveCompanyId ? Number(effectiveCompanyId) : undefined,
    limit: 100,
    is_active: true,
  });
  const productTypes = Array.isArray(typesResp?.data)
    ? typesResp.data
    : Array.isArray(typesResp?.data?.productTypes)
    ? typesResp.data.productTypes
    : Array.isArray(typesResp)
    ? typesResp
    : [];

  const { data: unitsResp } = useAllUnits({
    company_id: effectiveCompanyId ? Number(effectiveCompanyId) : undefined,
    is_active: true,
  });
  const units = Array.isArray(unitsResp?.data)
    ? unitsResp.data
    : Array.isArray(unitsResp?.data?.units)
    ? unitsResp.data.units
    : Array.isArray(unitsResp)
    ? unitsResp
    : [];

  // Form Fields State matching `products` table schema
  const [formData, setFormData] = useState({
    product_name: "",
    product_code: "",
    category_id: "",
    subcategory_id: "",
    brand_id: "",
    product_type_id: "",
    default_unit_id: "",
    description: "",
    short_description: "",
    manufacturer_name: "",
    manufacturer_part_no: "",
    is_variant_product: true,
    track_stock: true,
    allow_negative_stock: false,
    is_active: true,
  });

  // Image Management State
  const [images, setImages] = useState([]);
  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [showUrlInput, setShowUrlInput] = useState(false);
  const [imageUrlInput, setImageUrlInput] = useState("");
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef(null);

  // Fetch full product in edit mode to load complete image collection
  const { data: fullProductResp } = useFullProduct(
    isEditing && initialData?.id ? initialData.id : null,
    { enabled: Boolean(isModalOpen && isEditing && initialData?.id) }
  );
  const fullProduct = fullProductResp?.data || fullProductResp || null;

  const [codeManuallyEdited, setCodeManuallyEdited] = useState(false);
  const [errors, setErrors] = useState({});

  // Filter subcategories strictly by selected category
  const filteredSubcategories = useMemo(() => {
    if (!formData.category_id) return [];
    return allSubcategories.filter(
      (sub) => String(sub.category_id || sub.categoryId) === String(formData.category_id)
    );
  }, [allSubcategories, formData.category_id]);

  // Synchronize on modal open or initialData change
  useEffect(() => {
    if (isModalOpen) {
      setErrors({});
      setShowUrlInput(false);
      setImageUrlInput("");

      if (isEditing && initialData) {
        setCompanyId(String(initialData.company_id || initialData.companyId || ""));
        setCodeManuallyEdited(true);
        setFormData({
          product_name: initialData.product_name || initialData.productName || "",
          product_code: initialData.product_code || initialData.productCode || "",
          category_id: String(initialData.category_id || initialData.categoryId || ""),
          subcategory_id: initialData.subcategory_id ? String(initialData.subcategory_id) : "",
          brand_id: initialData.brand_id ? String(initialData.brand_id) : "",
          product_type_id: initialData.product_type_id ? String(initialData.product_type_id) : "",
          default_unit_id: String(initialData.default_unit_id || initialData.defaultUnitId || ""),
          description: initialData.description || "",
          short_description: initialData.short_description || "",
          manufacturer_name: initialData.manufacturer_name || "",
          manufacturer_part_no: initialData.manufacturer_part_no || "",
          is_variant_product: initialData.is_variant_product !== undefined ? Boolean(initialData.is_variant_product) : true,
          track_stock: initialData.track_stock !== undefined ? Boolean(initialData.track_stock) : true,
          allow_negative_stock: initialData.allow_negative_stock !== undefined ? Boolean(initialData.allow_negative_stock) : false,
          is_active: initialData.is_active !== undefined ? Boolean(initialData.is_active) : true,
        });

        // Initialize existing images from initialData
        const existingImgs = (Array.isArray(initialData.images) && initialData.images.length > 0)
          ? initialData.images
          : (initialData.default_image || initialData.defaultImage || initialData.image_url || initialData.imageUrl)
          ? [{
              image_url: initialData.default_image || initialData.defaultImage || initialData.image_url || initialData.imageUrl,
              preview_url: initialData.default_image || initialData.defaultImage || initialData.image_url || initialData.imageUrl,
              is_primary: true,
              display_order: 0,
              is_active: true,
            }]
          : [];

        setImages(
          existingImgs.map((im, i) => ({
            id: im.id,
            image_url: im.image_url || im.preview_url || (typeof im === "string" ? im : ""),
            preview_url: im.image_url || im.preview_url || (typeof im === "string" ? im : ""),
            original_file_name: im.original_file_name || null,
            alt_text: im.alt_text || "",
            display_order: im.display_order !== undefined ? Number(im.display_order) : i,
            is_primary: Boolean(im.is_primary ?? i === 0),
            is_active: im.is_active !== undefined ? Boolean(im.is_active) : true,
          }))
        );
      } else {
        const defaultComp = initialCompanyId || userCompanyId || (companies[0]?.id ? String(companies[0].id) : "");
        setCompanyId(defaultComp);
        setCodeManuallyEdited(false);
        setFormData({
          product_name: "",
          product_code: "",
          category_id: "",
          subcategory_id: "",
          brand_id: "",
          product_type_id: "",
          default_unit_id: "",
          description: "",
          short_description: "",
          manufacturer_name: "",
          manufacturer_part_no: "",
          is_variant_product: true,
          track_stock: true,
          allow_negative_stock: false,
          is_active: true,
        });
        setImages([]);
      }
    }
  }, [isModalOpen, isEditing, initialData, initialCompanyId, userCompanyId]);

  // Synchronize when fullProduct loads with image collection
  useEffect(() => {
    if (isModalOpen && isEditing && fullProduct) {
      const prodImages = Array.isArray(fullProduct.images) ? fullProduct.images : [];
      if (prodImages.length > 0) {
        setImages((prev) => {
          const hasLocalFiles = prev.some((p) => p.file instanceof File);
          if (hasLocalFiles) return prev;
          return prodImages.map((im, i) => ({
            id: im.id,
            image_url: im.image_url,
            preview_url: im.image_url,
            original_file_name: im.original_file_name || null,
            alt_text: im.alt_text || "",
            display_order: im.display_order !== undefined ? Number(im.display_order) : i,
            is_primary: Boolean(im.is_primary ?? i === 0),
            is_active: im.is_active !== undefined ? Boolean(im.is_active) : true,
          }));
        });
      } else if (fullProduct.default_image || fullProduct.defaultImage) {
        const defImg = fullProduct.default_image || fullProduct.defaultImage;
        setImages((prev) => {
          if (prev.length > 0) return prev;
          return [{
            image_url: defImg,
            preview_url: defImg,
            is_primary: true,
            display_order: 0,
            is_active: true,
          }];
        });
      }

      setFormData((prev) => ({
        ...prev,
        description: prev.description || fullProduct.description || "",
        short_description: prev.short_description || fullProduct.short_description || "",
        manufacturer_name: prev.manufacturer_name || fullProduct.manufacturer_name || "",
        manufacturer_part_no: prev.manufacturer_part_no || fullProduct.manufacturer_part_no || "",
      }));
    }
  }, [isModalOpen, isEditing, fullProduct]);

  // Image Action Handlers
  const handleFileSelect = (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    const newImgs = files.map((file, idx) => ({
      file,
      image_url: "",
      preview_url: URL.createObjectURL(file),
      original_file_name: file.name,
      file_size: file.size,
      mime_type: file.type,
      alt_text: file.name.replace(/\.[^/.]+$/, ""),
      display_order: images.length + idx,
      is_primary: images.length === 0 && idx === 0,
      is_active: true,
    }));

    setImages((prev) => {
      const combined = [...prev, ...newImgs];
      if (!combined.some((im) => im.is_primary) && combined.length > 0) {
        combined[0].is_primary = true;
      }
      return combined;
    });
    setActiveImageIdx(images.length);

    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    const files = Array.from(e.dataTransfer.files || []).filter((f) => f.type.startsWith("image/"));
    if (files.length === 0) return;

    const newImgs = files.map((file, idx) => ({
      file,
      image_url: "",
      preview_url: URL.createObjectURL(file),
      original_file_name: file.name,
      file_size: file.size,
      mime_type: file.type,
      alt_text: file.name.replace(/\.[^/.]+$/, ""),
      display_order: images.length + idx,
      is_primary: images.length === 0 && idx === 0,
      is_active: true,
    }));

    setImages((prev) => {
      const combined = [...prev, ...newImgs];
      if (!combined.some((im) => im.is_primary) && combined.length > 0) {
        combined[0].is_primary = true;
      }
      return combined;
    });
    setActiveImageIdx(images.length);
  };

  const handleAddImageUrl = () => {
    const trimmed = imageUrlInput.trim();
    if (!trimmed) return;

    const newImg = {
      image_url: trimmed,
      preview_url: trimmed,
      original_file_name: trimmed.split("/").pop() || "Image",
      alt_text: "",
      display_order: images.length,
      is_primary: images.length === 0,
      is_active: true,
    };

    setImages((prev) => {
      const combined = [...prev, newImg];
      if (!combined.some((im) => im.is_primary) && combined.length > 0) {
        combined[0].is_primary = true;
      }
      return combined;
    });
    setActiveImageIdx(images.length);

    setImageUrlInput("");
    setShowUrlInput(false);
  };

  const handleSetPrimary = (index) => {
    setImages((prev) =>
      prev.map((img, idx) => ({
        ...img,
        is_primary: idx === index,
      }))
    );
  };

  const handleRemoveImage = (index) => {
    setImages((prev) => {
      const filtered = prev.filter((_, idx) => idx !== index);
      // If we removed the primary image, make the first remaining image primary
      if (filtered.length > 0 && !filtered.some((im) => im.is_primary)) {
        filtered[0].is_primary = true;
      }
      return filtered.map((img, idx) => ({ ...img, display_order: idx }));
    });
    setActiveImageIdx((prev) => Math.max(0, Math.min(prev, images.length - 2)));
  };

  const handleUpdateAltText = (index, val) => {
    setImages((prev) =>
      prev.map((img, idx) => (idx === index ? { ...img, alt_text: val } : img))
    );
  };

  // Meaningful Fashion Product Code Generator
  const generateMeaningfulCode = (name = formData.product_name, catId = formData.category_id) => {
    const selectedCat = categories.find((c) => String(c.id) === String(catId));
    let catSegment = "";
    if (selectedCat) {
      const catText = (
        selectedCat.category_code ||
        selectedCat.categoryCode ||
        selectedCat.category_name ||
        selectedCat.categoryName ||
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

  const handleInputChange = (field, value) => {
    setFormData((prev) => {
      const updated = { ...prev, [field]: value };
      // Auto-generate code when product name or category changes in add mode if not manually customized
      if (!isEditing && !codeManuallyEdited && (field === "product_name" || field === "category_id")) {
        const nameVal = field === "product_name" ? value : prev.product_name;
        const catVal = field === "category_id" ? value : prev.category_id;
        if (nameVal && nameVal.trim()) {
          updated.product_code = generateMeaningfulCode(nameVal, catVal);
        }
      }
      return updated;
    });

    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: null }));
    }
  };

  const handleAutoGenerateCode = () => {
    if (!formData.product_name.trim()) return;
    const generated = generateMeaningfulCode(formData.product_name, formData.category_id);
    setFormData((prev) => ({ ...prev, product_code: generated }));
    setCodeManuallyEdited(false);
  };

  const validate = () => {
    const errs = {};
    if (!effectiveCompanyId) errs.company_id = "Please select a target company.";
    if (!formData.product_name.trim()) errs.product_name = "Product name is required.";
    else if (formData.product_name.trim().length > 255) errs.product_name = "Product name cannot exceed 255 characters.";

    if (formData.product_code && formData.product_code.trim()) {
      if (formData.product_code.trim().length > 50) {
        errs.product_code = "Product code cannot exceed 50 characters.";
      } else if (!/^[A-Za-z0-9_.-]+$/.test(formData.product_code.trim())) {
        errs.product_code = "Code must contain only letters, numbers, hyphens, and underscores.";
      }
    }

    if (!formData.category_id) errs.category_id = "Category is required.";
    if (!formData.default_unit_id) errs.default_unit_id = "Default unit is required.";
    if (formData.short_description && formData.short_description.trim().length > 500) {
      errs.short_description = "Short description cannot exceed 500 characters.";
    }
    if (formData.manufacturer_name && formData.manufacturer_name.trim().length > 150) {
      errs.manufacturer_name = "Manufacturer name cannot exceed 150 characters.";
    }
    if (formData.manufacturer_part_no && formData.manufacturer_part_no.trim().length > 100) {
      errs.manufacturer_part_no = "Manufacturer part no cannot exceed 100 characters.";
    }

    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!validate()) return;

    // Payload mapped strictly to `products` table schema
    const payload = {
      company_id: Number(effectiveCompanyId),
      product_name: formData.product_name.trim(),
      product_code: formData.product_code.trim() ? formData.product_code.trim().toUpperCase() : undefined,
      category_id: Number(formData.category_id),
      subcategory_id: formData.subcategory_id ? Number(formData.subcategory_id) : null,
      brand_id: formData.brand_id ? Number(formData.brand_id) : null,
      product_type_id: formData.product_type_id ? Number(formData.product_type_id) : null,
      default_unit_id: Number(formData.default_unit_id),
      description: formData.description.trim() || null,
      short_description: formData.short_description.trim() || null,
      manufacturer_name: formData.manufacturer_name.trim() || null,
      manufacturer_part_no: formData.manufacturer_part_no.trim() || null,
      is_variant_product: Boolean(formData.is_variant_product),
      track_stock: Boolean(formData.track_stock),
      allow_negative_stock: Boolean(formData.allow_negative_stock),
      is_active: Boolean(formData.is_active),
    };

    // Check if any image contains a new File object
    const hasFiles = images.some((img) => img.file instanceof File);

    // Format images strictly matching `product_images` table schema
    const formattedImages = images.map((img, idx) => ({
      ...(img.id ? { id: Number(img.id) } : {}),
      image_url: img.image_url || img.preview_url || "",
      original_file_name: img.original_file_name || img.file?.name || null,
      mime_type: img.mime_type || img.file?.type || null,
      file_size: img.file_size ? Number(img.file_size) : img.file?.size ? Number(img.file.size) : null,
      alt_text: img.alt_text ? img.alt_text.trim() : null,
      display_order: idx,
      is_primary: Boolean(img.is_primary),
      is_active: img.is_active !== undefined ? Boolean(img.is_active) : true,
    }));

    // Filter to valid server URLs only (exclude blob: and data: URLs)
    const validServerImages = formattedImages.filter((im, idx) => {
      const srcImg = images[idx];
      if (srcImg?.file instanceof File) return false;
      const url = im.image_url || "";
      return url && !url.startsWith("blob:") && !url.startsWith("data:");
    });

    if (hasFiles) {
      const formDataObj = new FormData();
      formDataObj.append(
        "product_data",
        JSON.stringify({
          ...payload,
          images: validServerImages,
        })
      );

      // Append raw files to 'images' field
      images.forEach((img) => {
        if (img.file instanceof File) {
          formDataObj.append("images", img.file);
        }
      });

      // Pass primary image identifier if primary is one of the new files
      const primaryIndex = images.findIndex((img) => img.is_primary);
      if (primaryIndex !== -1) {
        formDataObj.append("primary_image_index", String(primaryIndex));
        if (images[primaryIndex].file instanceof File) {
          formDataObj.append("primary_image_name", images[primaryIndex].file.name);
        }
      }

      onSubmit(formDataObj);
    } else {
      onSubmit({
        ...payload,
        images: validServerImages,
      });
    }
  };

  if (!isRendered) return null;

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center p-4 ${backdropClasses}`}
      onClick={handleClose}
      role="dialog"
      aria-modal="true"
    >
      <div
        className={`w-full max-w-4xl max-h-[92vh] rounded-3xl bg-base-100 border border-base-300 shadow-2xl flex flex-col overflow-hidden ${cardClasses}`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-base-200 shrink-0 bg-base-200/40">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-primary/10 text-primary flex items-center justify-center shrink-0 shadow-2xs">
              <Package className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base sm:text-lg font-bold text-base-content">
                  {isEditing ? "Edit Product" : "Add New Product"}
                </h3>
                <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-primary/10 text-primary border border-primary/20">
                  Products Master
                </span>
              </div>
              <p className="text-xs text-base-content/60 mt-0.5">
                {isEditing
                  ? "Update product catalog attributes and inventory tracking configurations."
                  : "Catalogue a new textile or apparel product into the master catalog."}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleClose}
            disabled={isSubmitting}
            className="p-2 rounded-xl text-base-content/40 hover:text-base-content hover:bg-base-200 transition-colors cursor-pointer"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body - 2 Column Balanced Layout */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-6 scrollbar-thin">
          {/* Target Company Selector (Admin / SuperAdmin only) */}
          {canSelectCompany && (
            <div className="p-4 rounded-2xl bg-base-200/40 border border-base-300">
              <CompanySelect
                value={effectiveCompanyId}
                onChange={(val) => setCompanyId(val)}
                required={true}
                error={errors.company_id}
                label="Target Company Entity"
                placeholder="-- Select Company Entity --"
              />
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-5 gap-6 items-start">
            {/* Left Column (3 of 5 cols): Core Details & Content */}
            <div className="md:col-span-3 space-y-4">
              {/* Product Name */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-base-content flex items-center justify-between">
                  <span>
                    Product Name <span className="text-rose-500">*</span>
                  </span>
                  <span className="text-[10px] font-normal text-base-content/40">Max 255 chars</span>
                </label>
                <input
                  type="text"
                  value={formData.product_name}
                  onChange={(e) => handleInputChange("product_name", e.target.value)}
                  placeholder="e.g. Silk Kanjeevaram Saree, Cotton Casual Shirt"
                  maxLength={255}
                  className={`w-full px-4 py-2.5 text-xs sm:text-sm rounded-xl bg-base-100 border text-base-content placeholder:text-base-content/40 focus:outline-none focus:ring-2 focus:ring-primary/20 transition-all ${
                    errors.product_name
                      ? "border-rose-400 ring-1 ring-rose-300 bg-rose-50/10"
                      : "border-slate-200/90 dark:border-base-300 focus:border-primary"
                  }`}
                  autoFocus
                />
                {errors.product_name && (
                  <p className="text-[11px] text-rose-500 font-medium">{errors.product_name}</p>
                )}
              </div>

              {/* Product Code (Auto-generated by backend, non-editable) */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-base-content/80 flex items-center gap-1.5">
                    <span>Product Code</span>
                    <span className="text-rose-500 font-black">*</span>
                  </label>
                  <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-primary/10 text-primary border border-primary/20">
                    Backend Generated
                  </span>
                </div>
                <input
                  type="text"
                  readOnly
                  disabled
                  value={formData.product_code || ""}
                  placeholder="Auto-generated by backend on save"
                  className="w-full px-4 py-2.5 text-xs sm:text-sm rounded-xl bg-base-200/60 dark:bg-base-200/40 border border-base-300 font-mono font-bold uppercase text-base-content/70 placeholder:text-base-content/40 cursor-not-allowed select-none focus:outline-none transition-all"
                />
                <p className="text-[11px] text-base-content/45">
                  Unique product code automatically managed and assigned by the backend system.
                </p>
              </div>

              {/* Short Description */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-base-content flex items-center justify-between">
                  <span>Short Description / Tagline</span>
                  <span className="text-[10px] font-normal text-base-content/40">Max 500 chars</span>
                </label>
                <input
                  type="text"
                  value={formData.short_description}
                  onChange={(e) => handleInputChange("short_description", e.target.value)}
                  placeholder="e.g. Pure Zari Woven Traditional Wedding Saree with Contrast Pallu"
                  maxLength={500}
                  className="w-full px-4 py-2.5 text-xs sm:text-sm rounded-xl bg-base-100 border border-slate-200/90 dark:border-base-300 text-base-content placeholder:text-base-content/40 focus:outline-none focus:border-primary transition-all"
                />
                {errors.short_description && (
                  <p className="text-[11px] text-rose-500 font-medium">{errors.short_description}</p>
                )}
              </div>

              {/* Detailed Description */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-base-content">
                  Detailed Catalog Description
                </label>
                <textarea
                  rows={3}
                  value={formData.description}
                  onChange={(e) => handleInputChange("description", e.target.value)}
                  placeholder="Provide fabric composition, zari density, embroidery details, care instructions, wash guidelines..."
                  className="w-full px-4 py-2.5 text-xs rounded-xl bg-base-100 border border-slate-200/90 dark:border-base-300 text-base-content placeholder:text-base-content/40 focus:outline-none focus:border-primary transition-all resize-y"
                />
              </div>

              {/* Manufacturer Information (2 columns) */}
              <div className="p-4 rounded-2xl bg-base-200/40 border border-base-300 space-y-3">
                <div className="flex items-center gap-1.5 text-xs font-bold text-base-content/70">
                  <Building className="w-3.5 h-3.5 text-primary" />
                  <span>Manufacturing & Part Identifiers</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-[11px] font-bold text-base-content/60">
                      Manufacturer / Mill Name
                    </label>
                    <input
                      type="text"
                      value={formData.manufacturer_name}
                      onChange={(e) => handleInputChange("manufacturer_name", e.target.value)}
                      placeholder="e.g. Pooja Textile Mills"
                      maxLength={150}
                      className="w-full px-3 py-2 text-xs rounded-xl bg-base-100 border border-base-300 text-base-content placeholder:text-base-content/40 focus:outline-none focus:border-primary"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11px] font-bold text-base-content/60">
                      Manufacturer Part No
                    </label>
                    <input
                      type="text"
                      value={formData.manufacturer_part_no}
                      onChange={(e) => handleInputChange("manufacturer_part_no", e.target.value)}
                      placeholder="e.g. PTM-SK-091"
                      maxLength={100}
                      className="w-full px-3 py-2 text-xs rounded-xl bg-base-100 border border-base-300 text-base-content placeholder:text-base-content/40 focus:outline-none focus:border-primary font-mono"
                    />
                  </div>
                </div>
              </div>

              {/* SECTION: PRODUCT IMAGES & MEDIA (Matching Image 5) */}
              <div className="bg-base-100 rounded-3xl border border-slate-200/80 dark:border-base-300/80 p-5 sm:p-6 shadow-xs space-y-4">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center font-bold shadow-2xs">
                      <ImageIcon className="w-5 h-5 text-primary" />
                    </div>
                    <div>
                      <h2 className="text-sm font-bold text-base-content tracking-tight">
                        Product Images & Media
                      </h2>
                      <span className="text-[11px] text-base-content/50">
                        First or starred image is set as the catalog primary cover.
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setShowUrlInput((prev) => !prev)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-base-300 bg-base-100 hover:bg-base-200 text-xs font-semibold text-base-content cursor-pointer transition-colors shadow-2xs"
                    >
                      <Link className="w-3.5 h-3.5 text-base-content/60" />
                      <span>URL</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-primary text-primary-content text-xs font-bold cursor-pointer hover:bg-primary/90 transition-colors shadow-xs"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      <span>Upload</span>
                    </button>
                  </div>
                </div>

                {/* Direct URL input accordion */}
                {showUrlInput && (
                  <div className="flex items-center gap-2 p-2 rounded-2xl bg-base-200 border border-base-300 animate-in fade-in-50 duration-150">
                    <input
                      type="url"
                      value={imageUrlInput}
                      onChange={(e) => setImageUrlInput(e.target.value)}
                      placeholder="Paste image URL (https://... or /uploads/...)"
                      className="flex-1 px-3 py-2 text-xs rounded-xl bg-base-100 border border-base-300 text-base-content placeholder:text-base-content/40 focus:outline-none focus:border-primary font-mono"
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          handleAddImageUrl();
                        }
                      }}
                    />
                    <Button
                      type="button"
                      variant="clip-six"
                      size="xs"
                      onClick={handleAddImageUrl}
                    >
                      Set
                    </Button>
                    <button
                      type="button"
                      onClick={() => {
                        setImageUrlInput("");
                        setShowUrlInput(false);
                      }}
                      className="p-1.5 rounded-xl hover:bg-base-300 text-base-content/40 hover:text-base-content cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                )}

                {/* Visual Image Showcase & Gallery Strip */}
                {images.length > 0 ? (
                  <div className="space-y-3.5">
                    {/* Large Main Showcase Image Preview */}
                    {(() => {
                      const curImg = images[activeImageIdx] || images[0];
                      const imgSrc = curImg ? (curImg.preview_url || normalizeProductImageUrl(curImg.image_url)) : "";
                      const isCover = Boolean(curImg?.is_primary);

                      return (
                        <div className="relative aspect-square w-full rounded-3xl bg-base-100 dark:bg-base-200/40 border border-base-300 overflow-hidden flex items-center justify-center p-3 group shadow-xs">
                          <img
                            src={imgSrc}
                            alt={curImg?.alt_text || formData.product_name || `Showcase photo ${activeImageIdx + 1}`}
                            className="max-h-full max-w-full object-contain rounded-2xl transition-transform duration-300 group-hover:scale-102"
                            onError={(e) => {
                              e.currentTarget.style.display = "none";
                            }}
                          />
                          <div className="absolute top-3 left-3 px-3 py-1 rounded-full bg-base-100/90 dark:bg-base-100/90 backdrop-blur-md border border-base-300 text-[11px] font-bold text-base-content/80 shadow-xs flex items-center gap-1.5">
                            <span className="w-2 h-2 rounded-full bg-primary" />
                            <span>Photo {activeImageIdx + 1} of {images.length}</span>
                          </div>

                          {/* "Cover" Badge at Bottom-Left */}
                          <div className="absolute bottom-3 left-3 px-3 py-1 rounded-xl bg-base-100/95 dark:bg-base-100/90 backdrop-blur-md border border-base-300 text-xs font-black text-base-content shadow-xs flex items-center gap-1.5 select-none">
                            <span className="w-2 h-2 rounded-full bg-primary" />
                            <span>{isCover ? "Cover" : `Photo #${activeImageIdx + 1}`}</span>
                          </div>

                          <div className="absolute top-3 right-3 flex items-center gap-1.5">
                            {!isCover && (
                              <button
                                type="button"
                                onClick={() => handleSetPrimary(activeImageIdx)}
                                className="px-2.5 py-1 rounded-xl bg-base-100/90 hover:bg-base-100 text-xs font-bold text-primary border border-base-300 shadow-xs flex items-center gap-1 cursor-pointer transition-all"
                                title="Set as catalog cover photo"
                              >
                                <Sparkles className="w-3 h-3 text-primary" />
                                <span>Set Cover</span>
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => handleRemoveImage(activeImageIdx)}
                              className="w-8 h-8 rounded-full bg-base-100/90 hover:bg-rose-50 text-base-content/70 hover:text-rose-600 shadow-md flex items-center justify-center border border-base-300 cursor-pointer transition-all"
                              title="Remove image"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      );
                    })()}

                    {/* Horizontal Thumbnail Strip Below */}
                    <div className="flex items-center gap-3 overflow-x-auto pb-1.5 pt-1 scrollbar-thin">
                      {images.map((img, idx) => {
                        const isActive = idx === activeImageIdx;
                        const isCover = Boolean(img.is_primary);
                        const thumbSrc = img.preview_url || normalizeProductImageUrl(img.image_url);

                        return (
                          <div
                            key={img.id || img.preview_url || img.image_url || idx}
                            onClick={() => setActiveImageIdx(idx)}
                            className={`relative w-16 h-16 sm:w-18 sm:h-18 rounded-2xl overflow-hidden shrink-0 cursor-pointer transition-all bg-base-100 dark:bg-base-200/50 ${
                              isActive
                                ? "ring-2 ring-primary border-2 border-transparent shadow-sm scale-102"
                                : "border-2 border-base-300 opacity-75 hover:opacity-100 hover:border-primary/50"
                            }`}
                          >
                            <img
                              src={thumbSrc}
                              alt={`Thumbnail ${idx + 1}`}
                              className="w-full h-full object-cover"
                              onError={(e) => {
                                e.currentTarget.style.display = "none";
                              }}
                            />
                            {isCover && (
                              <span className="absolute top-1 left-1 text-[8px] font-black uppercase px-1.5 py-0.5 rounded-md bg-primary text-white shadow-xs">
                                Cover
                              </span>
                            )}
                          </div>
                        );
                      })}

                      {/* Dashed Add Card with Royal Indigo Circular + */}
                      <label
                        htmlFor="catalog-modal-file-input"
                        className="w-16 h-16 sm:w-18 sm:h-18 rounded-2xl border-2 border-dashed border-base-300 hover:border-primary bg-base-100 dark:bg-base-200/40 flex items-center justify-center cursor-pointer transition-all shrink-0 hover:bg-primary/5 group shadow-2xs"
                        title="Add more catalog showcase photos"
                      >
                        <div className="w-7 h-7 rounded-full bg-gradient-to-r from-indigo-600 to-indigo-700 group-hover:from-indigo-500 group-hover:to-indigo-600 flex items-center justify-center text-white shadow-xs transition-transform group-hover:scale-110">
                          <Plus className="w-4 h-4 stroke-[3]" />
                        </div>
                      </label>
                    </div>

                    {/* Active Photo Caption / Alt Text Input */}
                    {images[activeImageIdx] && (
                      <div className="flex items-center gap-2 p-2 rounded-xl bg-base-200/50 border border-base-300 shadow-2xs">
                        <span className="text-[11px] font-bold text-base-content/60 pl-1 shrink-0">
                          Alt Caption:
                        </span>
                        <input
                          type="text"
                          value={images[activeImageIdx]?.alt_text || ""}
                          onChange={(e) => handleUpdateAltText(activeImageIdx, e.target.value)}
                          placeholder="e.g. Front view of navy blue cotton shirt..."
                          className="flex-1 text-xs px-2.5 py-1 rounded-lg bg-base-100 border border-base-300 focus:border-primary focus:outline-none text-base-content placeholder:text-base-content/40 transition-all"
                        />
                      </div>
                    )}
                  </div>
                ) : (
                  /* Empty Dropzone State (Matching Image 5) */
                  <div
                    onDragOver={handleDragOver}
                    onDragLeave={handleDragLeave}
                    onDrop={handleDrop}
                    onClick={() => fileInputRef.current?.click()}
                    className={`w-full py-8 px-4 rounded-2xl border-2 border-dashed ${
                      isDragging
                        ? "border-primary bg-primary/10 scale-[1.01]"
                        : "border-slate-200 dark:border-base-300 hover:border-primary/50 hover:bg-base-200/40"
                    } flex items-center justify-center gap-3 cursor-pointer transition-all text-center select-none`}
                  >
                    <Upload className="w-5 h-5 text-primary shrink-0" />
                    <span className="text-xs text-base-content/70 font-medium">
                      Drag & drop product images here, or click to{" "}
                      <span className="text-primary font-bold underline">browse files</span>{" "}
                      <span className="text-[11px] text-base-content/40 font-mono">(PNG, JPG, WebP up to 10MB)</span>
                    </span>
                  </div>
                )}

                <input
                  id="catalog-modal-file-input"
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/svg+xml,image/gif"
                  multiple
                  hidden
                  onChange={(e) => {
                    handleFileSelect(e);
                    if (e.target) e.target.value = "";
                  }}
                />
              </div>
            </div>

            {/* Right Column (2 of 5 cols): Catalog Hierarchy & Operational Toggles */}
            <div className="md:col-span-2 space-y-4">
              {/* Catalog Hierarchy Card */}
              <div className="p-4 sm:p-5 rounded-2xl bg-base-200/40 border border-base-300 space-y-3.5">
                <div className="flex items-center gap-1.5 text-xs font-bold text-base-content/70">
                  <Layers className="w-3.5 h-3.5 text-primary" />
                  <span>Catalog Classification</span>
                </div>

                {/* Category Select */}
                <div>
                  <FormSelect
                    label="Category"
                    required
                    value={formData.category_id}
                    options={categories.map((c) => ({
                      value: String(c.id),
                      label: c.categoryName || c.category_name || c.name || `Category #${c.id}`,
                      sub: c.categoryCode || c.category_code || c.code || "",
                    }))}
                    onChange={(val) => {
                      handleInputChange("category_id", val);
                      handleInputChange("subcategory_id", "");
                    }}
                    placeholder="— Select Category —"
                    error={errors.category_id}
                  />
                </div>

                {/* Subcategory Select */}
                <div>
                  <FormSelect
                    label="Subcategory"
                    value={formData.subcategory_id}
                    options={filteredSubcategories.map((s) => ({
                      value: String(s.id),
                      label: s.subcategoryName || s.subcategory_name || s.name || `Subcategory #${s.id}`,
                      sub: s.subcategoryCode || s.subcategory_code || s.code || "",
                    }))}
                    onChange={(val) => handleInputChange("subcategory_id", val)}
                    placeholder={
                      !formData.category_id
                        ? "Select category first"
                        : filteredSubcategories.length === 0
                        ? "No subcategories found"
                        : "— Select Subcategory —"
                    }
                    disabled={!formData.category_id || filteredSubcategories.length === 0}
                  />
                </div>

                {/* Brand Select */}
                <div>
                  <FormSelect
                    label="Brand / Label"
                    value={formData.brand_id}
                    options={brands.map((b) => {
                      const bId = typeof b === "object" ? b.id : b;
                      const bName = typeof b === "object"
                        ? (b.brandName || b.brand_name || b.name || b.title || (bId ? `Brand #${bId}` : "Brand"))
                        : `Brand #${b}`;
                      const bCode = typeof b === "object" ? (b.brandCode || b.brand_code || b.code || "") : "";
                      return {
                        value: String(bId),
                        label: bName,
                        sub: bCode,
                      };
                    })}
                    onChange={(val) => handleInputChange("brand_id", val)}
                    placeholder="— Select Brand / In-house —"
                  />
                </div>

                {/* Product Type Select */}
                <div>
                  <FormSelect
                    label="Product Type"
                    value={formData.product_type_id}
                    options={productTypes.map((t) => ({
                      value: String(t.id),
                      label: t.typeName || t.type_name || t.product_type_name || t.name || `Type #${t.id}`,
                      sub: t.typeCode || t.type_code || t.code || "",
                    }))}
                    onChange={(val) => handleInputChange("product_type_id", val)}
                    placeholder="— Select Product Type —"
                  />
                </div>

                {/* Default Measurement Unit */}
                <div>
                  <FormSelect
                    label="Default Unit"
                    required
                    value={formData.default_unit_id}
                    options={units.map((u) => {
                      const uName = u.unitName || u.unit_name || u.name || `Unit #${u.id}`;
                      const uSym = u.unitCode || u.unit_code || u.unit_symbol || u.symbol || "";
                      return {
                        value: String(u.id),
                        label: uSym ? `${uName} (${uSym})` : uName,
                        sub: uSym,
                      };
                    })}
                    onChange={(val) => handleInputChange("default_unit_id", val)}
                    placeholder="— Select Measurement Unit —"
                    error={errors.default_unit_id}
                  />
                </div>
              </div>

              {/* Operational & Inventory Flags */}
              <div className="p-4 sm:p-5 rounded-2xl bg-base-200/40 border border-base-300 space-y-3">
                <div className="flex items-center gap-1.5 text-xs font-bold text-base-content/70">
                  <Tag className="w-3.5 h-3.5 text-primary" />
                  <span>Inventory & POS Behavior</span>
                </div>

                {/* 1. Has Multiple Variants */}
                <div
                  onClick={() => handleInputChange("is_variant_product", !formData.is_variant_product)}
                  className={`flex items-center justify-between p-3 rounded-xl border transition-all cursor-pointer select-none ${
                    formData.is_variant_product
                      ? "border-primary/40 bg-primary/[0.04]"
                      : "border-base-300 bg-base-100"
                  }`}
                >
                  <div className="pr-2 min-w-0">
                    <span className="text-xs font-bold text-base-content block">Has Multiple Variants</span>
                    <span className="text-[10px] text-base-content/50 block mt-0.5">
                      Supports color, size, and SKU variations
                    </span>
                  </div>
                  <input
                    type="checkbox"
                    checked={formData.is_variant_product}
                    onChange={(e) => handleInputChange("is_variant_product", e.target.checked)}
                    onClick={(e) => e.stopPropagation()}
                    className="toggle toggle-primary toggle-sm cursor-pointer shrink-0"
                  />
                </div>

                {/* 2. Track Stock */}
                <div
                  onClick={() => handleInputChange("track_stock", !formData.track_stock)}
                  className={`flex items-center justify-between p-3 rounded-xl border transition-all cursor-pointer select-none ${
                    formData.track_stock
                      ? "border-primary/40 bg-primary/[0.04]"
                      : "border-base-300 bg-base-100"
                  }`}
                >
                  <div className="pr-2 min-w-0">
                    <span className="text-xs font-bold text-base-content block">Track Inventory Quantity</span>
                    <span className="text-[10px] text-base-content/50 block mt-0.5">
                      Real-time stock deduction during billing
                    </span>
                  </div>
                  <input
                    type="checkbox"
                    checked={formData.track_stock}
                    onChange={(e) => handleInputChange("track_stock", e.target.checked)}
                    onClick={(e) => e.stopPropagation()}
                    className="toggle toggle-primary toggle-sm cursor-pointer shrink-0"
                  />
                </div>

                {/* 3. Allow Negative Stock */}
                <div
                  onClick={() => handleInputChange("allow_negative_stock", !formData.allow_negative_stock)}
                  className={`flex items-center justify-between p-3 rounded-xl border transition-all cursor-pointer select-none ${
                    formData.allow_negative_stock
                      ? "border-amber-400/40 bg-amber-500/[0.04]"
                      : "border-base-300 bg-base-100"
                  }`}
                >
                  <div className="pr-2 min-w-0">
                    <span className="text-xs font-bold text-base-content block">Allow Negative Stock</span>
                    <span className="text-[10px] text-base-content/50 block mt-0.5">
                      Permit sales even if counter inventory shows 0
                    </span>
                  </div>
                  <input
                    type="checkbox"
                    checked={formData.allow_negative_stock}
                    onChange={(e) => handleInputChange("allow_negative_stock", e.target.checked)}
                    onClick={(e) => e.stopPropagation()}
                    className="toggle toggle-warning toggle-sm cursor-pointer shrink-0"
                  />
                </div>

                {/* 4. Active Status Toggle */}
                <div
                  onClick={() => handleInputChange("is_active", !formData.is_active)}
                  className={`flex items-center justify-between p-3 rounded-xl border transition-all cursor-pointer select-none ${
                    formData.is_active
                      ? "border-emerald-500/40 bg-emerald-500/[0.04] ring-1 ring-emerald-500/20"
                      : "border-base-300 bg-base-100"
                  }`}
                >
                  <div className="pr-2 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-base-content block">Active in Catalog & POS</span>
                      <span
                        className={`px-2 py-0.2 rounded-full text-[10px] font-bold border transition-colors ${
                          formData.is_active
                            ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30"
                            : "bg-rose-500/10 text-rose-500 border-rose-500/20"
                        }`}
                      >
                        {formData.is_active ? "Active" : "Inactive"}
                      </span>
                    </div>
                    <span className="text-[10px] text-base-content/50 block mt-0.5">
                      Enabled for store billing, catalog search, and barcode scanning
                    </span>
                  </div>
                  <input
                    type="checkbox"
                    checked={formData.is_active}
                    onChange={(e) => handleInputChange("is_active", e.target.checked)}
                    onClick={(e) => e.stopPropagation()}
                    className="toggle toggle-success toggle-sm cursor-pointer shrink-0"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Modal Footer Actions */}
          <div className="flex items-center justify-between pt-4 border-t border-base-200">
            <span className="text-[11px] text-base-content/40 font-mono">
              * Required fields
            </span>
            <div className="flex items-center gap-3">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleClose}
                disabled={isSubmitting}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                variant="clip-six"
                size="sm"
                icon={Check}
                loading={isSubmitting}
              >
                {isEditing ? "Save Changes" : "Add Product"}
              </Button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
