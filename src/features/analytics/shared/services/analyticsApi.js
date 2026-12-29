import api from "../../../../config/api.js";

/**
 * Strips empty strings / null / undefined before dispatching GET queries.
 */
export const buildAnalyticsParams = (params = {}) => {
  const clean = {};
  Object.entries(params || {}).forEach(([key, val]) => {
    if (val === "" || val === undefined || val === null) return;
    clean[key] = val;
  });
  return clean;
};

/**
 * Pure API transport for the Analytics Hub catalog and executive overview endpoints.
 */
export const getAnalyticsCatalogApi = async () => {
  const response = await api.get("/analytics/catalog");
  return response.data;
};

export const getAnalyticsOverviewApi = async (params = {}) => {
  const response = await api.get("/analytics/overview", {
    params: buildAnalyticsParams(params),
  });
  return response.data;
};
