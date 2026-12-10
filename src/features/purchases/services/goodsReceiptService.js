import api from "../../../config/api.js";

const BASE_URL = "/goods-receipts";

export const getGoodsReceipts = async (params = {}) => {
  const response = await api.get(BASE_URL, { params });
  return response.data;
};

export const getGoodsReceiptsByPO = async (purchaseOrderId) => {
  const response = await api.get(`${BASE_URL}/po/${purchaseOrderId}`);
  return response.data;
};

export const getGoodsReceiptById = async (id) => {
  const response = await api.get(`${BASE_URL}/${id}`);
  return response.data;
};

export const createGoodsReceipt = async (data) => {
  const response = await api.post(BASE_URL, data);
  return response.data;
};

export const updateGoodsReceipt = async (id, data) => {
  const response = await api.put(`${BASE_URL}/${id}`, data);
  return response.data;
};

export const postGoodsReceipt = async (id) => {
  const response = await api.post(`${BASE_URL}/${id}/post`);
  return response.data;
};

export const cancelGoodsReceipt = async (id) => {
  const response = await api.post(`${BASE_URL}/${id}/cancel`);
  return response.data;
};

export const deleteGoodsReceipt = async (id) => {
  const response = await api.delete(`${BASE_URL}/${id}`);
  return response.data;
};
