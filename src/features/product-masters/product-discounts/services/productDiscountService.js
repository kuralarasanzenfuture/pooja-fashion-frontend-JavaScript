import api from "../../../../config/api.js";

/**
 * Product Discounts Mapping API Service
 * Matches backend src/modules/product-master/productDiscounts/productDiscount.routes.js
 * Mounted at /api/product-master/product-discounts (identical to /api/product-discounts).
 */

const BASE_URL = "/product-master/product-discounts";

/**
 * List product discount mappings with filters, search & pagination (limit <= 100)
 * GET /api/product-master/product-discounts
 */
export const getProductDiscounts = async (params = {}) => {
  const response = await api.get(BASE_URL, { params });
  return response.data;
};

/**
 * List all product discount mappings without pagination
 * GET /api/product-master/product-discounts/all
 */
export const getAllProductDiscounts = async (params = {}) => {
  const response = await api.get(`${BASE_URL}/all`, { params });
  return response.data;
};

/**
 * Get aggregate stats (total, active, primary, product_level, variant_level, unique_products, unique_discounts)
 * GET /api/product-master/product-discounts/stats
 */
export const getProductDiscountStats = async (params = {}) => {
  const response = await api.get(`${BASE_URL}/stats`, { params });
  return response.data;
};

/**
 * Resolve effective checkout discount for POS (Variant-specific wins over Product-level fallback)
 * GET /api/product-master/product-discounts/resolve
 */
export const resolveEffectiveDiscount = async (params = {}) => {
  const response = await api.get(`${BASE_URL}/resolve`, { params });
  return response.data;
};

/**
 * Bulk assign a discount campaign across multiple products
 * POST /api/product-master/product-discounts/bulk-assign
 */
export const bulkAssignProductDiscount = async (data) => {
  const response = await api.post(`${BASE_URL}/bulk-assign`, data);
  return response.data;
};

/**
 * Fetch all product discount mappings for a specific company
 * GET /api/product-master/product-discounts/company/:companyId
 */
export const getProductDiscountsByCompanyId = async (companyId, params = {}) => {
  const response = await api.get(`${BASE_URL}/company/${companyId}`, { params });
  return response.data;
};

/**
 * Fetch all discounts assigned to a product and its variants
 * GET /api/product-master/product-discounts/product/:productId
 */
export const getProductDiscountsByProductId = async (productId, params = {}) => {
  const response = await api.get(`${BASE_URL}/product/${productId}`, { params });
  return response.data;
};

/**
 * Fetch all discounts assigned specifically to a product variant
 * GET /api/product-master/product-discounts/variant/:variantId
 */
export const getProductDiscountsByVariantId = async (variantId, params = {}) => {
  const response = await api.get(`${BASE_URL}/variant/${variantId}`, { params });
  return response.data;
};

/**
 * Fetch all product mappings for a specific discount campaign
 * GET /api/product-master/product-discounts/discount/:discountId
 */
export const getProductDiscountsByDiscountId = async (discountId, params = {}) => {
  const response = await api.get(`${BASE_URL}/discount/${discountId}`, { params });
  return response.data;
};

/**
 * Get single product discount mapping by ID
 * GET /api/product-master/product-discounts/:id
 */
export const getProductDiscountById = async (id) => {
  const response = await api.get(`${BASE_URL}/${id}`);
  return response.data;
};

/**
 * Create a new product / variant discount mapping
 * POST /api/product-master/product-discounts
 */
export const createProductDiscount = async (data) => {
  const response = await api.post(BASE_URL, data);
  return response.data;
};

/**
 * Update an existing product discount mapping
 * PUT /api/product-master/product-discounts/:id
 */
export const updateProductDiscount = async (id, data) => {
  const response = await api.put(`${BASE_URL}/${id}`, data);
  return response.data;
};

/**
 * Toggle active status of a product discount mapping
 * PATCH /api/product-master/product-discounts/:id/status
 */
export const updateProductDiscountStatus = async (id, isActive) => {
  const response = await api.patch(`${BASE_URL}/${id}/status`, {
    is_active: Boolean(isActive),
  });
  return response.data;
};

/**
 * Promote a mapping to primary discount for its product or variant
 * POST /api/product-master/product-discounts/:id/set-primary
 */
export const setPrimaryProductDiscount = async (id) => {
  const response = await api.post(`${BASE_URL}/${id}/set-primary`);
  return response.data;
};

/**
 * Delete a product discount mapping
 * DELETE /api/product-master/product-discounts/:id
 */
export const deleteProductDiscount = async (id) => {
  const response = await api.delete(`${BASE_URL}/${id}`);
  return response.data;
};

const productDiscountService = {
  getProductDiscounts,
  getAllProductDiscounts,
  getProductDiscountStats,
  resolveEffectiveDiscount,
  bulkAssignProductDiscount,
  getProductDiscountsByCompanyId,
  getProductDiscountsByProductId,
  getProductDiscountsByVariantId,
  getProductDiscountsByDiscountId,
  getProductDiscountById,
  createProductDiscount,
  updateProductDiscount,
  updateProductDiscountStatus,
  setPrimaryProductDiscount,
  deleteProductDiscount,
};

export default productDiscountService;

