import api from "../../../config/api.js";

const BASE_URL = "/purchase-orders";

export const getPurchaseOrders = async (params = {}) => {
  const response = await api.get(BASE_URL, { params });
  return response.data;
};

export const getPurchaseOrderStats = async (params = {}) => {
  const response = await api.get(`${BASE_URL}/stats`, { params });
  return response.data;
};

export const getPurchaseOrdersBySupplier = async (supplierId) => {
  const response = await api.get(`${BASE_URL}/supplier/${supplierId}`);
  return response.data;
};

export const getPurchaseOrderById = async (id) => {
  const response = await api.get(`${BASE_URL}/${id}`);
  return response.data;
};

export const createPurchaseOrder = async (data) => {
  const response = await api.post(BASE_URL, data);
  return response.data;
};

export const updatePurchaseOrder = async (id, data) => {
  const response = await api.put(`${BASE_URL}/${id}`, data);
  return response.data;
};

export const sendPurchaseOrder = async (id) => {
  const response = await api.post(`${BASE_URL}/${id}/send`);
  return response.data;
};

export const approvePurchaseOrder = async (id) => {
  const response = await api.post(`${BASE_URL}/${id}/approve`);
  return response.data;
};

export const cancelPurchaseOrder = async (id) => {
  const response = await api.post(`${BASE_URL}/${id}/cancel`);
  return response.data;
};

export const deletePurchaseOrder = async (id) => {
  const response = await api.delete(`${BASE_URL}/${id}`);
  return response.data;
};
