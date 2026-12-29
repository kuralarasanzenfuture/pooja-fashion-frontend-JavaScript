import api from "../../../../config/api.js";
import { buildAnalyticsParams } from "../../shared/services/analyticsApi.js";

/**
 * Product Analytics pure API client functions (/api/analytics/products/*).
 */
export const getProductAnalyticsApi = async (params = {}) => {
  const response = await api.get("/analytics/products", {
    params: buildAnalyticsParams(params),
  });
  return response.data;
};

export const getProductAbcApi = async (params = {}) => {
  const response = await api.get("/analytics/products/abc", {
    params: buildAnalyticsParams(params),
  });
  return response.data;
};

export const getProductAttributesApi = async (params = {}) => {
  const response = await api.get("/analytics/products/attributes", {
    params: buildAnalyticsParams(params),
  });
  return response.data;
};

export const getProductReturnsDiscountsApi = async (params = {}) => {
  const response = await api.get("/analytics/products/returns-discounts", {
    params: buildAnalyticsParams(params),
  });
  return response.data;
};
