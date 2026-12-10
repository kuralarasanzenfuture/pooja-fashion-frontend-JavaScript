import api from "../../../config/api.js";

const BASE_URL = "/stock-balances";

export const getStockBalances = async (params = {}) => {
  const response = await api.get(BASE_URL, { params });
  return response.data;
};

export const getStockBalanceSummary = async (params = {}) => {
  const response = await api.get(`${BASE_URL}/summary`, { params });
  return response.data;
};

export const getLowStockBalances = async (params = {}) => {
  const response = await api.get(`${BASE_URL}/low-stock`, { params });
  return response.data;
};

export const getStockBalancesByLocation = async (locationId) => {
  const response = await api.get(`${BASE_URL}/location/${locationId}`);
  return response.data;
};

export const getStockBalancesByVariant = async (variantId) => {
  const response = await api.get(`${BASE_URL}/variant/${variantId}`);
  return response.data;
};

export const getStockBalanceById = async (id) => {
  const response = await api.get(`${BASE_URL}/${id}`);
  return response.data;
};
