import api from "../../../../config/api.js";
import { buildAnalyticsParams } from "../../shared/services/analyticsApi.js";

/**
 * Profit Analytics pure API client functions (/api/analytics/profit/*).
 */
export const getProfitAnalyticsApi = async (params = {}) => {
  const response = await api.get("/analytics/profit", {
    params: buildAnalyticsParams(params),
  });
  return response.data;
};

export const getProfitMarginsApi = async (params = {}) => {
  const response = await api.get("/analytics/profit/margins", {
    params: buildAnalyticsParams(params),
  });
  return response.data;
};

export const getProfitTrendsBranchesApi = async (params = {}) => {
  const response = await api.get("/analytics/profit/trends-branches", {
    params: buildAnalyticsParams(params),
  });
  return response.data;
};
