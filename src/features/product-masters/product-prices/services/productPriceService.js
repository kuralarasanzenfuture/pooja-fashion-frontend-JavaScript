import api from "../../../../config/api.js";

const BASE_URL = "/product-master/product-prices";

export const getPrices = async (params = {}) => {
  const response = await api.get(BASE_URL, { params });
  return response.data;
};

export const getPriceById = async (id) => {
  const response = await api.get(`${BASE_URL}/${id}`);
  return response.data;
};

export const getCurrentPrice = async (params = {}) => {
  const response = await api.get(`${BASE_URL}/current`, { params });
  return response.data;
};

export const createPrice = async (data) => {
  const response = await api.post(BASE_URL, data);
  return response.data;
};

export const updatePrice = async (id, data) => {
  const response = await api.put(`${BASE_URL}/${id}`, data);
  return response.data;
};

export const updatePriceStatus = async (id, { is_active, reason } = {}) => {
  const response = await api.patch(`${BASE_URL}/${id}/status`, { is_active, reason });
  return response.data;
};

export const deletePrice = async (id) => {
  const response = await api.delete(`${BASE_URL}/${id}`);
  return response.data;
};

export default {
  getPrices,
  getPriceById,
  getCurrentPrice,
  createPrice,
  updatePrice,
  updatePriceStatus,
  deletePrice,
};
