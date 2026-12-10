import api from "../../../config/api.js";

const BASE_URL = "/purchase-payments";

export const getPurchasePayments = async (params = {}) => {
  const response = await api.get(BASE_URL, { params });
  return response.data;
};

export const getPurchasePaymentStats = async (params = {}) => {
  const response = await api.get(`${BASE_URL}/stats`, { params });
  return response.data;
};

export const getPurchasePaymentsBySupplier = async (supplierId) => {
  const response = await api.get(`${BASE_URL}/supplier/${supplierId}`);
  return response.data;
};

export const getPurchasePaymentAllocations = async (paymentId) => {
  const response = await api.get(`${BASE_URL}/${paymentId}/allocations`);
  return response.data;
};

export const getPurchasePaymentById = async (id) => {
  const response = await api.get(`${BASE_URL}/${id}`);
  return response.data;
};

export const createPurchasePayment = async (data) => {
  const response = await api.post(BASE_URL, data);
  return response.data;
};

export const postPurchasePayment = async (id, data = {}) => {
  const response = await api.post(`${BASE_URL}/${id}/post`, data);
  return response.data;
};

export const cancelPurchasePayment = async (id) => {
  const response = await api.post(`${BASE_URL}/${id}/cancel`);
  return response.data;
};

export const deletePurchasePayment = async (id) => {
  const response = await api.delete(`${BASE_URL}/${id}`);
  return response.data;
};
