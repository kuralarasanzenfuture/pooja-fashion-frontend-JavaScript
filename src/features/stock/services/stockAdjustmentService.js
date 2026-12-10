import api from "../../../config/api.js";

const BASE_URL = "/stock-adjustments";

export const getStockAdjustments = async (params = {}) => {
  const response = await api.get(BASE_URL, { params });
  return response.data;
};

export const getStockAdjustmentById = async (id) => {
  const response = await api.get(`${BASE_URL}/${id}`);
  return response.data;
};

export const createStockAdjustment = async (data) => {
  const response = await api.post(BASE_URL, data);
  return response.data;
};

export const updateStockAdjustment = async (id, data) => {
  const response = await api.put(`${BASE_URL}/${id}`, data);
  return response.data;
};

export const postStockAdjustment = async (id) => {
  const response = await api.post(`${BASE_URL}/${id}/post`);
  return response.data;
};

export const cancelStockAdjustment = async (id) => {
  const response = await api.post(`${BASE_URL}/${id}/cancel`);
  return response.data;
};

export const deleteStockAdjustment = async (id) => {
  const response = await api.delete(`${BASE_URL}/${id}`);
  return response.data;
};
