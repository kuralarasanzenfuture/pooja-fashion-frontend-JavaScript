import api from "../../../../config/api.js";

const BASE_URL = "/reports";

const cleanParams = (params = {}) => {
  const out = {};
  Object.entries(params || {}).forEach(([key, val]) => {
    if (val === "" || val === undefined || val === null) return;
    out[key] = val;
  });
  return out;
};

export const getReportsCatalog = async () => {
  const response = await api.get(`${BASE_URL}/catalog`);
  return response.data;
};

export const fetchReportByEndpoint = async (endpoint, params = {}) => {
  const normalized = String(endpoint || "").replace(/^\/+/, "");
  const response = await api.get(`${BASE_URL}/${normalized}`, {
    params: cleanParams(params),
  });
  return response.data;
};
