import api from "../../../../config/api.js";
import { buildAnalyticsParams } from "../../shared/services/analyticsApi.js";

/**
 * Inventory Analytics pure API client functions (/api/analytics/inventory/*).
 */
export const getInventoryAnalyticsApi = async (params = {}) => {
  const response = await api.get("/analytics/inventory", {
    params: buildAnalyticsParams(params),
  });
  return response.data;
};

export const getInventoryTurnoverApi = async (params = {}) => {
  const response = await api.get("/analytics/inventory/turnover", {
    params: buildAnalyticsParams(params),
  });
  return response.data;
};

export const getInventoryHealthAgingApi = async (params = {}) => {
  const response = await api.get("/analytics/inventory/health-aging", {
    params: buildAnalyticsParams(params),
  });
  return response.data;
};
