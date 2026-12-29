import api from "../../../../config/api.js";
import { buildAnalyticsParams } from "../../shared/services/analyticsApi.js";

/**
 * Customer Analytics pure API client functions (/api/analytics/customers/*).
 */
export const getCustomerAnalyticsApi = async (params = {}) => {
  const response = await api.get("/analytics/customers", {
    params: buildAnalyticsParams(params),
  });
  return response.data;
};

export const getCustomerSegmentsApi = async (params = {}) => {
  const response = await api.get("/analytics/customers/segments", {
    params: buildAnalyticsParams(params),
  });
  return response.data;
};

export const getCustomerRetentionRiskApi = async (params = {}) => {
  const response = await api.get("/analytics/customers/retention-risk", {
    params: buildAnalyticsParams(params),
  });
  return response.data;
};
