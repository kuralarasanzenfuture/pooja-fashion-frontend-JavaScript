import api from "../../../../config/api.js";
import { buildAnalyticsParams } from "../../shared/services/analyticsApi.js";

/**
 * Sales Analytics pure API client functions (/api/analytics/sales/*).
 */
export const getSalesAnalyticsApi = async (params = {}) => {
  const response = await api.get("/analytics/sales", {
    params: buildAnalyticsParams(params),
  });
  return response.data;
};

export const getSalesTrendsApi = async (params = {}) => {
  const response = await api.get("/analytics/sales/trends", {
    params: buildAnalyticsParams(params),
  });
  return response.data;
};

export const getSalesPeakHoursApi = async (params = {}) => {
  const response = await api.get("/analytics/sales/peak-hours", {
    params: buildAnalyticsParams(params),
  });
  return response.data;
};

export const getSalesChannelsApi = async (params = {}) => {
  const response = await api.get("/analytics/sales/channels", {
    params: buildAnalyticsParams(params),
  });
  return response.data;
};
