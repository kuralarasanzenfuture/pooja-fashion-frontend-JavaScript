import api from "../../../config/api.js";

const BASE_URL = "/stock-locations";

export const getStockLocations = async (params = {}) => {
  const response = await api.get(BASE_URL, { params });
  return response.data;
};

export const getAllStockLocations = async (params = {}) => {
  const response = await api.get(`${BASE_URL}/all`, { params });
  return response.data;
};

export const getStockLocationStats = async (params = {}) => {
  const response = await api.get(`${BASE_URL}/stats`, { params });
  return response.data;
};

export const getStockLocationsByBranch = async (branchId) => {
  const response = await api.get(`${BASE_URL}/branch/${branchId}`);
  return response.data;
};

export const seedDefaultStockLocations = async (data = {}) => {
  const response = await api.post(`${BASE_URL}/seed-defaults`, data);
  return response.data;
};

export const getStockLocationById = async (id) => {
  const response = await api.get(`${BASE_URL}/${id}`);
  return response.data;
};

export const createStockLocation = async (data) => {
  const response = await api.post(BASE_URL, data);
  return response.data;
};

export const updateStockLocation = async (id, data) => {
  const response = await api.put(`${BASE_URL}/${id}`, data);
  return response.data;
};

export const setDefaultStockLocation = async (id) => {
  const response = await api.patch(`${BASE_URL}/${id}/set-default`);
  return response.data;
};

export const updateStockLocationStatus = async (id, is_active) => {
  const response = await api.patch(`${BASE_URL}/${id}/status`, { is_active });
  return response.data;
};

export const deleteStockLocation = async (id) => {
  const response = await api.delete(`${BASE_URL}/${id}`);
  return response.data;
};
