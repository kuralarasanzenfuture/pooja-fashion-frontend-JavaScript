import api from "../../../config/api.js";

const BASE_URL = "/stock-transfers";

export const getStockTransfers = async (params = {}) => {
  const response = await api.get(BASE_URL, { params });
  return response.data;
};

export const getStockTransferById = async (id) => {
  const response = await api.get(`${BASE_URL}/${id}`);
  return response.data;
};

export const createStockTransfer = async (data) => {
  const response = await api.post(BASE_URL, data);
  return response.data;
};

export const updateStockTransfer = async (id, data) => {
  const response = await api.put(`${BASE_URL}/${id}`, data);
  return response.data;
};

export const shipStockTransfer = async (id) => {
  const response = await api.post(`${BASE_URL}/${id}/ship`);
  return response.data;
};

export const receiveStockTransfer = async (id, data = {}) => {
  const response = await api.post(`${BASE_URL}/${id}/receive`, data);
  return response.data;
};

export const cancelStockTransfer = async (id) => {
  const response = await api.post(`${BASE_URL}/${id}/cancel`);
  return response.data;
};

export const deleteStockTransfer = async (id) => {
  const response = await api.delete(`${BASE_URL}/${id}`);
  return response.data;
};
