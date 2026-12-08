import api from "../../../../config/api.js";
import { STANDARD_DISCOUNT_TEMPLATES } from "../utils/discountHelper.js";

/**
 * Discount Master API Service
 * Communicates with backend /api/product-master/discounts (mounted identically to /api/discounts).
 * Matches C:\Users\zenfu\Desktop\pb\pooja-fashion-backend-javascript\src\modules\product-master\discounts\discount.routes.js
 */

const BASE_URL = "/product-master/discounts";

/**
 * List discounts with pagination, search, campaign status, type, and stackability filters
 * GET /api/product-master/discounts
 */
export const getDiscounts = async (params = {}) => {
  const response = await api.get(BASE_URL, { params });
  return response.data;
};

/**
 * List all discounts without pagination (for POS selectors / stacking simulator / dropdowns)
 * GET /api/product-master/discounts/all
 */
export const getAllDiscounts = async (params = {}) => {
  const response = await api.get(`${BASE_URL}/all`, { params });
  return response.data;
};

/**
 * Get aggregate campaign metrics and active/upcoming/expired counts
 * GET /api/product-master/discounts/stats
 */
export const getDiscountStats = async (params = {}) => {
  const response = await api.get(`${BASE_URL}/stats`, { params });
  return response.data;
};

/**
 * Check if discount name already exists in company scope
 * GET /api/product-master/discounts/check-name
 */
export const checkDiscountNameExists = async (params = {}) => {
  const response = await api.get(`${BASE_URL}/check-name`, { params });
  return response.data;
};

/**
 * Check if discount code already exists in company scope
 * GET /api/product-master/discounts/check-code
 */
export const checkDiscountCodeExists = async (params = {}) => {
  const response = await api.get(`${BASE_URL}/check-code`, { params });
  return response.data;
};

/**
 * Seed frontend demo promotional discounts
 * (SUMMER10, FESTIVE15, SHIRT100, BUY2GET10, CLEARANCE20, FLAT200, KIDS5, FABRIC50)
 * Idempotent: checks existing company promo codes first and creates only missing items.
 */
export const seedDefaultDiscounts = async (data = {}) => {
  const companyId = data?.company_id || data?.companyId || null;

  const existingResp = await getAllDiscounts(
    companyId ? { company_id: companyId } : {}
  );
  const rawExisting =
    existingResp?.data?.discounts ||
    existingResp?.discounts ||
    existingResp?.data ||
    existingResp ||
    [];
  const existingCodes = new Set(
    (Array.isArray(rawExisting) ? rawExisting : [])
      .map((item) => String(item?.discount_code || "").trim().toUpperCase())
      .filter(Boolean)
  );

  const created = [];
  let skipped = 0;

  for (const tpl of STANDARD_DISCOUNT_TEMPLATES) {
    const code = String(tpl.discount_code || "").trim().toUpperCase();
    if (!code || existingCodes.has(code)) {
      skipped += 1;
      continue;
    }

    const payload = {
      ...(companyId ? { company_id: String(companyId) } : {}),
      discount_code: code,
      discount_name: tpl.discount_name,
      discount_type: tpl.discount_type,
      discount_value: tpl.discount_value,
      minimum_quantity: tpl.minimum_quantity ?? null,
      maximum_discount: tpl.maximum_discount ?? null,
      priority: tpl.priority ?? 0,
      is_stackable: Boolean(tpl.is_stackable),
      is_active: tpl.is_active !== false,
    };

    try {
      const res = await createDiscount(payload);
      const dto = res?.data || res;
      if (dto) created.push(dto);
      existingCodes.add(code);
    } catch (err) {
      const msg = String(err?.response?.data?.message || err?.message || "").toLowerCase();
      if (msg.includes("already exists") || msg.includes("duplicate")) {
        skipped += 1;
        existingCodes.add(code);
      } else {
        throw err;
      }
    }
  }

  return {
    data: {
      seeded_count: created.length,
      skipped_count: skipped,
      discounts: created,
    },
    seeded_count: created.length,
    skipped_count: skipped,
    discounts: created,
  };
};

/**
 * Seed demo promotional discounts for specific company
 */
export const seedDefaultDiscountsByCompany = async (companyId) => {
  return seedDefaultDiscounts(companyId ? { company_id: companyId } : {});
};

/**
 * Calculate discount deduction, max cap, priority stacking breakdown, and final payable amount
 * POST /api/product-master/discounts/calculate
 */
export const calculateDiscount = async (data) => {
  const response = await api.post(`${BASE_URL}/calculate`, data);
  return response.data;
};

/**
 * List all discounts belonging to a specific company
 * GET /api/product-master/discounts/company/:companyId
 */
export const getDiscountsByCompanyId = async (companyId, params = {}) => {
  const response = await api.get(`${BASE_URL}/company/${companyId}`, { params });
  return response.data;
};

/**
 * Fetch single discount by promo code (supports company-scoped or explicit companyId)
 * GET /api/product-master/discounts/code/:companyId/:discountCode OR /code/:discountCode
 */
export const getDiscountByCode = async (discountCode, companyId = null) => {
  const encodedCode = encodeURIComponent(String(discountCode).trim().toUpperCase());
  const url = companyId
    ? `${BASE_URL}/code/${companyId}/${encodedCode}`
    : `${BASE_URL}/code/${encodedCode}`;
  const response = await api.get(url);
  return response.data;
};

/**
 * Get single discount campaign by ID
 * GET /api/product-master/discounts/:id
 */
export const getDiscountById = async (id) => {
  const response = await api.get(`${BASE_URL}/${id}`);
  return response.data;
};

/**
 * Create a new discount campaign
 * POST /api/product-master/discounts
 */
export const createDiscount = async (data) => {
  const response = await api.post(BASE_URL, data);
  return response.data;
};

/**
 * Update existing discount campaign
 * PUT /api/product-master/discounts/:id
 */
export const updateDiscount = async (id, data) => {
  const response = await api.put(`${BASE_URL}/${id}`, data);
  return response.data;
};

/**
 * Toggle active status of a discount campaign
 * PATCH /api/product-master/discounts/:id/status
 */
export const updateDiscountStatus = async (id, isActive) => {
  const response = await api.patch(`${BASE_URL}/${id}/status`, { is_active: Boolean(isActive) });
  return response.data;
};

/**
 * Delete discount campaign by ID
 * DELETE /api/product-master/discounts/:id
 */
export const deleteDiscount = async (id) => {
  const response = await api.delete(`${BASE_URL}/${id}`);
  return response.data;
};

const discountService = {
  getDiscounts,
  getAllDiscounts,
  getDiscountStats,
  checkDiscountNameExists,
  checkDiscountCodeExists,
  seedDefaultDiscounts,
  seedDefaultDiscountsByCompany,
  calculateDiscount,
  getDiscountsByCompanyId,
  getDiscountByCode,
  getDiscountById,
  createDiscount,
  updateDiscount,
  updateDiscountStatus,
  deleteDiscount,
};

export default discountService;
