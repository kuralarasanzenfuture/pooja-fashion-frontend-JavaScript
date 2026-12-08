import api from "../../../../config/api.js";

/**
 * Product Variants, SKUs, Barcodes, Pricing & History Service
 */

const VARIANT_URL = "/product-master/product-variants";
const ITEM_URL = "/product-master/product-variant-items";
const BARCODE_URL = "/product-master/product-barcodes";
const PRICE_URL = "/product-master/product-prices";
const IMAGE_URL = "/product-master/product-images";
const TAX_URL = "/product-master/product-taxes";

// ============================================================================
// VARIANTS
// ============================================================================

export const getVariants = async (params = {}) => {
  const response = await api.get(VARIANT_URL, { params });
  return response.data;
};

export const getVariantsByProductId = async (productId, params = {}) => {
  const response = await api.get(`${VARIANT_URL}/product/${productId}`, { params });
  return response.data;
};

export const getVariantById = async (id) => {
  const response = await api.get(`${VARIANT_URL}/${id}`);
  return response.data;
};

export const getFullVariantById = async (id) => {
  const response = await api.get(`${VARIANT_URL}/${id}/full`);
  return response.data;
};

export const getVariantBySku = async (companyId, sku) => {
  const response = await api.get(`${VARIANT_URL}/company/${companyId}/sku/${encodeURIComponent(sku)}`);
  return response.data;
};

export const createVariant = async (data) => {
  const response = await api.post(VARIANT_URL, data);
  return response.data;
};

export const updateVariant = async (id, data) => {
  const response = await api.put(`${VARIANT_URL}/${id}`, data);
  return response.data;
};

export const updateVariantStatus = async (id, is_active) => {
  const response = await api.patch(`${VARIANT_URL}/${id}/status`, { is_active });
  return response.data;
};

export const setDefaultVariant = async (id) => {
  const response = await api.post(`${VARIANT_URL}/${id}/set-default`);
  return response.data;
};

export const deleteVariant = async (id) => {
  const response = await api.delete(`${VARIANT_URL}/${id}`);
  return response.data;
};

// ============================================================================
// VARIANT ITEMS (SIZE / UNIT SKUs)
// ============================================================================

export const getVariantItems = async (params = {}) => {
  const response = await api.get(ITEM_URL, { params });
  return response.data;
};

export const getVariantItemsByVariant = async (variantId) => {
  const response = await api.get(`${ITEM_URL}/variant/${variantId}`);
  return response.data;
};

export const createVariantItem = async (data) => {
  const response = await api.post(ITEM_URL, data);
  return response.data;
};

export const updateVariantItem = async (id, data) => {
  const response = await api.put(`${ITEM_URL}/${id}`, data);
  return response.data;
};

export const updateVariantItemStatus = async (id, is_active) => {
  const response = await api.patch(`${ITEM_URL}/${id}/status`, { is_active });
  return response.data;
};

export const deleteVariantItem = async (id) => {
  const response = await api.delete(`${ITEM_URL}/${id}`);
  return response.data;
};

// ============================================================================
// BARCODES (AUTOMATIC BACKEND GS1 GENERATION & POS SCAN)
// ============================================================================

export const getBarcodes = async (params = {}) => {
  const response = await api.get(BARCODE_URL, { params });
  return response.data;
};

export const getBarcodesByVariant = async (variantId, params = {}) => {
  const response = await api.get(`${BARCODE_URL}/variant/${variantId}`, { params });
  return response.data;
};

export const scanBarcode = async (companyId, barcode) => {
  const response = await api.get(`${BARCODE_URL}/scan/${companyId}/${encodeURIComponent(barcode)}`);
  return response.data;
};

export const autoGenerateBarcode = async (data = {}) => {
  const response = await api.post(`${BARCODE_URL}/auto-generate`, data);
  return response.data;
};

export const createBarcode = async (data) => {
  const response = await api.post(BARCODE_URL, data);
  return response.data;
};

export const updateBarcode = async (id, data) => {
  const response = await api.put(`${BARCODE_URL}/${id}`, data);
  return response.data;
};

export const updateBarcodeStatus = async (id, is_active) => {
  const response = await api.patch(`${BARCODE_URL}/${id}/status`, { is_active });
  return response.data;
};

export const setPrimaryBarcode = async (id) => {
  const response = await api.post(`${BARCODE_URL}/${id}/set-primary`);
  return response.data;
};

export const deleteBarcode = async (id) => {
  const response = await api.delete(`${BARCODE_URL}/${id}`);
  return response.data;
};

// ============================================================================
// PRICING & AUDIT HISTORY
// ============================================================================

export const getPrices = async (params = {}) => {
  const response = await api.get(PRICE_URL, { params });
  return response.data;
};

export const getCurrentPrice = async (params = {}) => {
  const response = await api.get(`${PRICE_URL}/current`, { params });
  return response.data;
};

export const createPrice = async (data) => {
  const response = await api.post(PRICE_URL, data);
  return response.data;
};

export const updatePrice = async (id, data) => {
  const response = await api.put(`${PRICE_URL}/${id}`, data);
  return response.data;
};

export const updatePriceStatus = async (id, { is_active, reason } = {}) => {
  const response = await api.patch(`${PRICE_URL}/${id}/status`, { is_active, reason });
  return response.data;
};

export const deletePrice = async (id) => {
  const response = await api.delete(`${PRICE_URL}/${id}`);
  return response.data;
};

export const getPriceHistory = async (params = {}) => {
  const response = await api.get(`${PRICE_URL}/history`, { params });
  return response.data;
};

// ============================================================================
// VARIANT IMAGES & TAXES
// ============================================================================

export const getVariantImages = async (variantId, params = {}) => {
  const response = await api.get(IMAGE_URL, {
    params: {
      variant_id: variantId,
      limit: 100,
      sortBy: "display_order",
      sortOrder: "asc",
      ...params,
    },
  });
  return response.data;
};

export const uploadVariantImage = async ({
  company_id,
  product_id,
  variant_id,
  file = null,
  image_url = "",
  alt_text = "",
  display_order = 0,
  is_primary = false,
  is_active = true,
}) => {
  if (file) {
    const fd = new FormData();
    // Append identity fields before file so multer storage resolves folder/filename
    fd.append("company_id", String(company_id));
    fd.append("product_id", String(product_id));
    if (variant_id) fd.append("variant_id", String(variant_id));
    if (alt_text) fd.append("alt_text", alt_text);
    fd.append("display_order", String(display_order ?? 0));
    fd.append("is_primary", String(Boolean(is_primary)));
    fd.append("is_active", String(Boolean(is_active)));
    fd.append("image", file);

    const response = await api.post(IMAGE_URL, fd, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    return response.data;
  }

  const response = await api.post(IMAGE_URL, {
    company_id: Number(company_id),
    product_id: Number(product_id),
    variant_id: variant_id ? Number(variant_id) : null,
    image_url: image_url?.trim(),
    alt_text: alt_text?.trim() || null,
    display_order: Number(display_order ?? 0),
    is_primary: Boolean(is_primary),
    is_active: Boolean(is_active),
  });
  return response.data;
};

export const updateVariantImage = async (id, data) => {
  const response = await api.put(`${IMAGE_URL}/${id}`, data);
  return response.data;
};

export const reorderVariantImages = async (items = []) => {
  const response = await api.post(`${IMAGE_URL}/reorder`, { items });
  return response.data;
};

export const setPrimaryImage = async (id) => {
  const response = await api.post(`${IMAGE_URL}/${id}/set-primary`);
  return response.data;
};

export const deleteImage = async (id) => {
  const response = await api.delete(`${IMAGE_URL}/${id}`);
  return response.data;
};

/**
 * Atomically synchronize variant gallery additions, updates, cover selection, and deletions.
 */
export const syncVariantMedia = async ({
  companyId,
  productId,
  variantId,
  images = [],
  removedImageIds = [],
}) => {
  if (!variantId || !companyId || !productId) return;

  // 1. Delete any removed existing photos first
  for (const imgId of removedImageIds) {
    if (imgId) {
      await deleteImage(imgId);
    }
  }

  // 2. Process non-primary images first, then primary image last so backend primary state is deterministic
  const indexed = images.map((im, idx) => ({ ...im, _order: idx }));
  const orderedPasses = [
    ...indexed.filter((im) => !im.is_primary),
    ...indexed.filter((im) => im.is_primary),
  ];

  for (const im of orderedPasses) {
    if (im.id) {
      await updateVariantImage(im.id, {
        alt_text: im.alt_text?.trim() || null,
        display_order: im._order,
        is_primary: Boolean(im.is_primary),
        is_active: im.is_active !== undefined ? Boolean(im.is_active) : true,
      });
    } else if (im.file || (im.image_url && !String(im.image_url).startsWith("blob:"))) {
      await uploadVariantImage({
        company_id: Number(companyId),
        product_id: Number(productId),
        variant_id: Number(variantId),
        file: im.file || null,
        image_url: im.image_url || "",
        alt_text: im.alt_text?.trim() || "",
        display_order: im._order,
        is_primary: Boolean(im.is_primary),
        is_active: true,
      });
    }
  }
};

export const createProductTax = async (data) => {
  const response = await api.post(TAX_URL, data);
  return response.data;
};

export const setPrimaryProductTax = async (id) => {
  const response = await api.post(`${TAX_URL}/${id}/set-primary`);
  return response.data;
};

export const deleteProductTax = async (id) => {
  const response = await api.delete(`${TAX_URL}/${id}`);
  return response.data;
};

export default {
  getVariants,
  getVariantsByProductId,
  getVariantById,
  getFullVariantById,
  getVariantBySku,
  createVariant,
  updateVariant,
  updateVariantStatus,
  setDefaultVariant,
  deleteVariant,
  getVariantItems,
  getVariantItemsByVariant,
  createVariantItem,
  updateVariantItem,
  updateVariantItemStatus,
  deleteVariantItem,
  getBarcodes,
  getBarcodesByVariant,
  scanBarcode,
  autoGenerateBarcode,
  createBarcode,
  updateBarcode,
  updateBarcodeStatus,
  setPrimaryBarcode,
  deleteBarcode,
  getPrices,
  getCurrentPrice,
  createPrice,
  updatePrice,
  updatePriceStatus,
  deletePrice,
  getPriceHistory,
  uploadVariantImage,
  getVariantImages,
  updateVariantImage,
  reorderVariantImages,
  setPrimaryImage,
  deleteImage,
  syncVariantMedia,
  createProductTax,
  setPrimaryProductTax,
  deleteProductTax,
};
