import api from "../../../config/api.js";

const BASE_URL = "/purchase-returns";

export const getPurchaseReturns = async (params = {}) => {
  const response = await api.get(BASE_URL, { params });
  return response.data;
};

export const getPurchaseReturnsByInvoice = async (invoiceId) => {
  const response = await api.get(`${BASE_URL}/invoice/${invoiceId}`);
  return response.data;
};

export const getPurchaseReturnById = async (id) => {
  const response = await api.get(`${BASE_URL}/${id}`);
  return response.data;
};

export const createPurchaseReturn = async (data) => {
  const response = await api.post(BASE_URL, data);
  return response.data;
};

export const updatePurchaseReturn = async (id, data) => {
  const response = await api.put(`${BASE_URL}/${id}`, data);
  return response.data;
};

export const postPurchaseReturn = async (id, data = { deduct_stock: true }) => {
  const response = await api.post(`${BASE_URL}/${id}/post`, data);
  return response.data;
};

export const cancelPurchaseReturn = async (id) => {
  const response = await api.post(`${BASE_URL}/${id}/cancel`);
  return response.data;
};

export const deletePurchaseReturn = async (id) => {
  const response = await api.delete(`${BASE_URL}/${id}`);
  return response.data;
};
