import api from "../../../../config/api.js";
import { buildAnalyticsParams } from "../../shared/services/analyticsApi.js";

/**
 * Supplier Analytics pure API client functions (/api/analytics/suppliers/*).
 */
export const getSupplierAnalyticsApi = async (params = {}) => {
  const response = await api.get("/analytics/suppliers", {
    params: buildAnalyticsParams(params),
  });
  return response.data;
};

export const getSupplierPerformanceApi = async (params = {}) => {
  const response = await api.get("/analytics/suppliers/performance", {
    params: buildAnalyticsParams(params),
  });
  return response.data;
};

export const getSupplierSpendPayablesApi = async (params = {}) => {
  const response = await api.get("/analytics/suppliers/spend-payables", {
    params: buildAnalyticsParams(params),
  });
  return response.data;
};
