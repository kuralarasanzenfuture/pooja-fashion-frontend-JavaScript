import api from "../../../config/api.js";

const BASE_URL = "/stock-counts";

export const getStockCounts = async (params = {}) => {
  const response = await api.get(BASE_URL, { params });
  return response.data;
};

export const getStockCountById = async (id) => {
  const response = await api.get(`${BASE_URL}/${id}`);
  return response.data;
};

export const createStockCount = async (data) => {
  const response = await api.post(BASE_URL, data);
  return response.data;
};

export const updateStockCount = async (id, data) => {
  const response = await api.put(`${BASE_URL}/${id}`, data);
  return response.data;
};

export const startStockCount = async (id) => {
  const response = await api.post(`${BASE_URL}/${id}/start`);
  return response.data;
};

export const completeStockCount = async (id, data = {}) => {
  const response = await api.post(`${BASE_URL}/${id}/complete`, data);
  return response.data;
};

export const postStockCount = async (id) => {
  const response = await api.post(`${BASE_URL}/${id}/post`);
  return response.data;
};

export const cancelStockCount = async (id) => {
  const response = await api.post(`${BASE_URL}/${id}/cancel`);
  return response.data;
};

export const deleteStockCount = async (id) => {
  const response = await api.delete(`${BASE_URL}/${id}`);
  return response.data;
};
