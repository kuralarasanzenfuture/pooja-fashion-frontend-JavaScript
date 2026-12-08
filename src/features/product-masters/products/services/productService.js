import api from "../../../../config/api.js";

/**
 * Product Master API Service
 * Communicates with backend /api/product-master/products endpoints.
 */

const BASE_URL = "/product-master/products";

/**
 * List products with pagination, search, status filter, and multi-relational filters
 * @param {Object} params - { page, limit, company_id, category_id, subcategory_id, brand_id, product_type_id, default_unit_id, is_variant_product, track_stock, is_active, search, sortBy, sortOrder, full }
 */
export const getProducts = async (params = {}) => {
  const response = await api.get(BASE_URL, { params });
  return response.data;
};

/**
 * Get single product by ID
 * @param {number|string} id
 * @param {Object} options - { full: boolean }
 */
export const getProductById = async (id, { full = false } = {}) => {
  const response = await api.get(`${BASE_URL}/${id}`, {
    params: full ? { full: "true" } : undefined,
  });
  return response.data;
};

/**
 * Get full composite product with all 6 tables populated
 * (variants, barcodes, images, prices, taxes)
 * @param {number|string} id
 */
export const getFullProductById = async (id) => {
  const response = await api.get(`${BASE_URL}/${id}/full`);
  return response.data;
};

/**
 * Get product by company ID and product code
 * @param {number|string} companyId
 * @param {string} productCode
 */
export const getProductByCode = async (companyId, productCode) => {
  const response = await api.get(`${BASE_URL}/company/${companyId}/code/${productCode}`);
  return response.data;
};

/**
 * Create a new product (supports simple or 6-table composite payload, JSON or multipart FormData)
 * @param {Object|FormData} data
 */
export const createProduct = async (data) => {
  const isFormData = typeof FormData !== "undefined" && data instanceof FormData;
  const response = await api.post(BASE_URL, data, {
    headers: isFormData ? { "Content-Type": "multipart/form-data" } : undefined,
  });
  return response.data;
};

/**
 * Update an existing product (JSON or multipart FormData)
 * @param {number|string} id
 * @param {Object|FormData} data
 */
export const updateProduct = async (id, data) => {
  const isFormData = typeof FormData !== "undefined" && data instanceof FormData;
  const response = await api.put(`${BASE_URL}/${id}`, data, {
    headers: isFormData ? { "Content-Type": "multipart/form-data" } : undefined,
  });
  return response.data;
};

/**
 * Update product active status
 * @param {number|string} id
 * @param {boolean} isActive
 */
export const updateProductStatus = async (id, isActive) => {
  const response = await api.patch(`${BASE_URL}/${id}/status`, { is_active: Boolean(isActive) });
  return response.data;
};

/**
 * Delete a product by ID
 * @param {number|string} id
 */
export const deleteProduct = async (id) => {
  const response = await api.delete(`${BASE_URL}/${id}`);
  return response.data;
};

/* -------------------------------------------------------------------------- */
/*                            SUB-RESOURCE ENDPOINTS                          */
/* -------------------------------------------------------------------------- */

/**
 * Fetch variants belonging to product
 * @param {number|string} id
 */
export const getProductVariants = async (id) => {
  const response = await api.get(`${BASE_URL}/${id}/variants`);
  return response.data;
};

/**
 * Add a new variant to product
 * @param {number|string} id
 * @param {Object} variantData
 */
export const addProductVariant = async (id, variantData) => {
  const response = await api.post(`${BASE_URL}/${id}/variants`, variantData);
  return response.data;
};

/**
 * Fetch barcodes for product variants
 * @param {number|string} id
 */
export const getProductBarcodes = async (id) => {
  const response = await api.get(`${BASE_URL}/${id}/barcodes`);
  return response.data;
};

/**
 * Add barcode to product variant
 * @param {number|string} id
 * @param {Object} barcodeData
 */
export const addProductBarcode = async (id, barcodeData) => {
  const response = await api.post(`${BASE_URL}/${id}/barcodes`, barcodeData);
  return response.data;
};

/**
 * Fetch images for product and variants
 * @param {number|string} id
 */
export const getProductImages = async (id) => {
  const response = await api.get(`${BASE_URL}/${id}/images`);
  return response.data;
};

/**
 * Add image to product or variant
 * @param {number|string} id
 * @param {Object} imageData
 */
export const addProductImage = async (id, imageData) => {
  const response = await api.post(`${BASE_URL}/${id}/images`, imageData);
  return response.data;
};

/**
 * Fetch price tiers for product variants
 * @param {number|string} id
 */
export const getProductPrices = async (id) => {
  const response = await api.get(`${BASE_URL}/${id}/prices`);
  return response.data;
};

/**
 * Add price tier to product variant
 * @param {number|string} id
 * @param {Object} priceData
 */
export const addProductPrice = async (id, priceData) => {
  const response = await api.post(`${BASE_URL}/${id}/prices`, priceData);
  return response.data;
};

/**
 * Fetch tax mappings for product
 * @param {number|string} id
 */
export const getProductTaxes = async (id) => {
  const response = await api.get(`${BASE_URL}/${id}/taxes`);
  return response.data;
};

/**
 * Add tax mapping to product
 * @param {number|string} id
 * @param {Object} taxData
 */
export const addProductTax = async (id, taxData) => {
  const response = await api.post(`${BASE_URL}/${id}/taxes`, taxData);
  return response.data;
};

export default {
  getProducts,
  getProductById,
  getFullProductById,
  getProductByCode,
  createProduct,
  updateProduct,
  updateProductStatus,
  deleteProduct,
  getProductVariants,
  addProductVariant,
  getProductBarcodes,
  addProductBarcode,
  getProductImages,
  addProductImage,
  getProductPrices,
  addProductPrice,
  getProductTaxes,
  addProductTax,
};

