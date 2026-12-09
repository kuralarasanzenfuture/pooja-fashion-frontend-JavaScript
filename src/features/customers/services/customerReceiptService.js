import api from "../../../config/api.js";

const BASE_URL = "/customer-receipts";

export const getCustomerReceipts = async (params = {}) => {
  const response = await api.get(BASE_URL, { params });
  return response.data;
};

export const getCustomerReceiptStats = async (params = {}) => {
  const response = await api.get(`${BASE_URL}/stats`, { params });
  return response.data;
};

export const getCustomerReceiptsByCustomerId = async (customerId, params = {}) => {
  const response = await api.get(`${BASE_URL}/customer/${customerId}`, { params });
  return response.data;
};

export const getCustomerReceiptById = async (id) => {
  const response = await api.get(`${BASE_URL}/${id}`);
  return response.data;
};

export const getCustomerReceiptAllocations = async (receiptId) => {
  const response = await api.get(`${BASE_URL}/${receiptId}/allocations`);
  return response.data;
};

export const createCustomerReceipt = async (data) => {
  const response = await api.post(BASE_URL, data);
  return response.data;
};

export const postCustomerReceipt = async (id, data = {}) => {
  const response = await api.post(`${BASE_URL}/${id}/post`, data);
  return response.data;
};

export const cancelCustomerReceipt = async (id, data = {}) => {
  const response = await api.post(`${BASE_URL}/${id}/cancel`, data);
  return response.data;
};

export const deleteCustomerReceipt = async (id) => {
  const response = await api.delete(`${BASE_URL}/${id}`);
  return response.data;
};

export default {
  getCustomerReceipts,
  getCustomerReceiptStats,
  getCustomerReceiptsByCustomerId,
  getCustomerReceiptById,
  getCustomerReceiptAllocations,
  createCustomerReceipt,
  postCustomerReceipt,
  cancelCustomerReceipt,
  deleteCustomerReceipt,
};

