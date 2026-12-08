import api from "../../../../config/api.js";

/**
 * Product Price History API Service
 * Connects to backend /api/product-master/product-prices endpoints.
 * Matches C:\Users\zenfu\Desktop\pb\pooja-fashion-backend-javascript\src\modules\product-master\productPrices\productPrice.routes.js
 */

const BASE_URL = "/product-master/product-prices";

/**
 * Global audit history feed with pagination & filters
 * GET /api/product-master/product-prices/history
 * Allowed query params: page, limit (<=100), sort_by (id|changed_at|price_type), sort_order (asc|desc),
 * company_id, product_id, variant_id, product_price_id, price_type, date_from, date_to
 */
export const getGlobalPriceHistory = async (params = {}) => {
  const response = await api.get(`${BASE_URL}/history`, { params });
  return response.data;
};

/**
 * Audit history for a specific product_prices record ID
 * GET /api/product-master/product-prices/:id/history
 */
export const getPriceHistoryByPriceId = async (priceId, params = {}) => {
  const response = await api.get(`${BASE_URL}/${priceId}/history`, { params });
  return response.data;
};

/**
 * Fetch single live product price record by ID
 * GET /api/product-master/product-prices/:id
 */
export const getProductPriceById = async (priceId) => {
  const response = await api.get(`${BASE_URL}/${priceId}`);
  return response.data;
};

/**
 * Resolve active POS price as of a timestamp
 * GET /api/product-master/product-prices/current
 */
export const getCurrentActivePrice = async (params = {}) => {
  const response = await api.get(`${BASE_URL}/current`, { params });
  return response.data;
};

/**
 * Update a price record (automatically logs a product_price_history entry)
 * PUT /api/product-master/product-prices/:id
 */
export const reviseProductPrice = async (priceId, data) => {
  const response = await api.put(`${BASE_URL}/${priceId}`, data);
  return response.data;
};

const priceHistoryService = {
  getGlobalPriceHistory,
  getPriceHistoryByPriceId,
  getProductPriceById,
  getCurrentActivePrice,
  reviseProductPrice,
};

export default priceHistoryService;
