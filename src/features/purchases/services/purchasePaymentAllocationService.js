import api from "../../../config/api.js";

const BASE_URL = "/purchase-payment-allocations";

export const getPurchasePaymentAllocationsList = async (params = {}) => {
  const response = await api.get(BASE_URL, { params });
  return response.data;
};

export const getAllocationsByPayment = async (paymentId) => {
  const response = await api.get(`${BASE_URL}/payment/${paymentId}`);
  return response.data;
};

export const getAllocationsByInvoice = async (invoiceId) => {
  const response = await api.get(`${BASE_URL}/invoice/${invoiceId}`);
  return response.data;
};

export const getAllocationById = async (id) => {
  const response = await api.get(`${BASE_URL}/${id}`);
  return response.data;
};

export const createAllocation = async (data) => {
  const response = await api.post(BASE_URL, data);
  return response.data;
};

export const bulkAllocatePayment = async (data) => {
  const response = await api.post(`${BASE_URL}/bulk`, data);
  return response.data;
};

export const deleteAllocation = async (id) => {
  const response = await api.delete(`${BASE_URL}/${id}`);
  return response.data;
};
