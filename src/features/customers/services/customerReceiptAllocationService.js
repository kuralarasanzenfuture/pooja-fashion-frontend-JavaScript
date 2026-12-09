import api from "../../../config/api.js";

const BASE_URL = "/customer-receipt-allocations";

export const getReceiptAllocations = async (params = {}) => {
  const response = await api.get(BASE_URL, { params });
  return response.data;
};

export const getAllocationsByReceiptId = async (receiptId) => {
  const response = await api.get(`${BASE_URL}/receipt/${receiptId}`);
  return response.data;
};

export const getAllocationsBySalesId = async (salesId, params = {}) => {
  const response = await api.get(`${BASE_URL}/sales/${salesId}`, { params });
  return response.data;
};

export const getAllocationById = async (id) => {
  const response = await api.get(`${BASE_URL}/${id}`);
  return response.data;
};

export const createReceiptAllocation = async (data) => {
  const response = await api.post(BASE_URL, data);
  return response.data;
};

export const bulkAllocateReceipt = async (data) => {
  const response = await api.post(`${BASE_URL}/bulk`, data);
  return response.data;
};

export const deleteReceiptAllocation = async (id) => {
  const response = await api.delete(`${BASE_URL}/${id}`);
  return response.data;
};

export default {
  getReceiptAllocations,
  getAllocationsByReceiptId,
  getAllocationsBySalesId,
  getAllocationById,
  createReceiptAllocation,
  bulkAllocateReceipt,
  deleteReceiptAllocation,
};

