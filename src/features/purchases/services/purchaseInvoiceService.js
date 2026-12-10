import api from "../../../config/api.js";

const BASE_URL = "/purchase-invoices";

export const getPurchaseInvoices = async (params = {}) => {
  const response = await api.get(BASE_URL, { params });
  return response.data;
};

export const getUnpaidPurchaseInvoices = async (params = {}) => {
  const response = await api.get(`${BASE_URL}/unpaid`, { params });
  return response.data;
};

export const getPurchaseInvoicesBySupplier = async (supplierId, params = {}) => {
  const response = await api.get(`${BASE_URL}/supplier/${supplierId}`, { params });
  return response.data;
};

export const getPurchaseInvoiceById = async (id) => {
  const response = await api.get(`${BASE_URL}/${id}`);
  return response.data;
};

export const createPurchaseInvoice = async (data) => {
  const response = await api.post(BASE_URL, data);
  return response.data;
};

export const updatePurchaseInvoice = async (id, data) => {
  const response = await api.put(`${BASE_URL}/${id}`, data);
  return response.data;
};

export const postPurchaseInvoice = async (id) => {
  const response = await api.post(`${BASE_URL}/${id}/post`);
  return response.data;
};

export const cancelPurchaseInvoice = async (id) => {
  const response = await api.post(`${BASE_URL}/${id}/cancel`);
  return response.data;
};

export const deletePurchaseInvoice = async (id) => {
  const response = await api.delete(`${BASE_URL}/${id}`);
  return response.data;
};
