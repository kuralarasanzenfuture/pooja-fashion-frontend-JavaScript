import api from "../../../config/api.js";

const BASE_URL = "/customer-transactions";

export const getCustomerTransactions = async (params = {}) => {
  const response = await api.get(BASE_URL, { params });
  return response.data;
};

export const getCustomerOutstandingReport = async (params = {}) => {
  const response = await api.get(`${BASE_URL}/outstanding`, { params });
  return response.data;
};

export const getCustomerBalance = async (customerId, params = {}) => {
  const response = await api.get(`${BASE_URL}/customer/${customerId}/balance`, { params });
  return response.data;
};

export const getCustomerStatement = async (customerId, params = {}) => {
  const response = await api.get(`${BASE_URL}/statement/${customerId}`, { params });
  return response.data;
};

export const getCustomerTransactionById = async (id) => {
  const response = await api.get(`${BASE_URL}/${id}`);
  return response.data;
};

export const createCustomerTransaction = async (data) => {
  const response = await api.post(BASE_URL, data);
  return response.data;
};

export const reverseCustomerTransaction = async (id, data = {}) => {
  const response = await api.post(`${BASE_URL}/${id}/reverse`, data);
  return response.data;
};

export default {
  getCustomerTransactions,
  getCustomerOutstandingReport,
  getCustomerBalance,
  getCustomerStatement,
  getCustomerTransactionById,
  createCustomerTransaction,
  reverseCustomerTransaction,
};

