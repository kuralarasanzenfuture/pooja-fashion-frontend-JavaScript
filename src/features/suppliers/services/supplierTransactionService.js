import api from "../../../config/api.js";

const BASE_URL = "/supplier-transactions";

export const getSupplierTransactions = async (params = {}) => {
  const response = await api.get(BASE_URL, { params });
  return response.data;
};

export const getSupplierOutstandingReport = async (params = {}) => {
  const response = await api.get(`${BASE_URL}/outstanding`, { params });
  return response.data;
};

export const getSupplierBalance = async (supplierId, params = {}) => {
  const response = await api.get(`${BASE_URL}/supplier/${supplierId}/balance`, { params });
  return response.data;
};

export const getSupplierStatement = async (supplierId, params = {}) => {
  const response = await api.get(`${BASE_URL}/statement/${supplierId}`, { params });
  return response.data;
};

export const getSupplierTransactionById = async (id) => {
  const response = await api.get(`${BASE_URL}/${id}`);
  return response.data;
};

export const createSupplierTransaction = async (data) => {
  const response = await api.post(BASE_URL, data);
  return response.data;
};

export const recordSupplierPayment = async (data) => {
  const response = await api.post(`${BASE_URL}/payment`, data);
  return response.data;
};

export const reverseSupplierTransaction = async (id, data = {}) => {
  const response = await api.post(`${BASE_URL}/${id}/reverse`, data);
  return response.data;
};

export default {
  getSupplierTransactions,
  getSupplierOutstandingReport,
  getSupplierBalance,
  getSupplierStatement,
  getSupplierTransactionById,
  createSupplierTransaction,
  recordSupplierPayment,
  reverseSupplierTransaction,
};

