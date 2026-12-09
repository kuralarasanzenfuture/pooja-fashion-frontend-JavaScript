import api from "../../../config/api.js";

const BASE_URL = "/customers";

export const getCustomers = async (params = {}) => {
  const response = await api.get(BASE_URL, { params });
  return response.data;
};

export const getAllCustomers = async (params = {}) => {
  const response = await api.get(`${BASE_URL}/all`, { params });
  return response.data;
};

export const getCustomersByCompanyId = async (companyId, params = {}) => {
  const response = await api.get(`${BASE_URL}/company/${companyId}`, { params });
  return response.data;
};

export const getCustomerStats = async (params = {}) => {
  const response = await api.get(`${BASE_URL}/stats`, { params });
  return response.data;
};

export const getCustomerOutstandingList = async (params = {}) => {
  const response = await api.get(`${BASE_URL}/outstanding`, { params });
  return response.data;
};

export const checkCustomerCode = async (params = {}) => {
  const response = await api.get(`${BASE_URL}/check-code`, { params });
  return response.data;
};

export const getCustomerByCode = async (customerCode, params = {}) => {
  const response = await api.get(`${BASE_URL}/code/${encodeURIComponent(customerCode)}`, { params });
  return response.data;
};

export const getCustomerSummaryById = async (id) => {
  const response = await api.get(`${BASE_URL}/${id}/summary`);
  return response.data;
};

export const getCustomerById = async (id) => {
  const response = await api.get(`${BASE_URL}/${id}`);
  return response.data;
};

export const createCustomer = async (data) => {
  const response = await api.post(BASE_URL, data);
  return response.data;
};

export const updateCustomer = async (id, data) => {
  const response = await api.put(`${BASE_URL}/${id}`, data);
  return response.data;
};

export const updateCustomerStatus = async (id, status) => {
  const response = await api.patch(`${BASE_URL}/${id}/status`, { status });
  return response.data;
};

export const deleteCustomer = async (id) => {
  const response = await api.delete(`${BASE_URL}/${id}`);
  return response.data;
};

export default {
  getCustomers,
  getAllCustomers,
  getCustomersByCompanyId,
  getCustomerStats,
  getCustomerOutstandingList,
  checkCustomerCode,
  getCustomerByCode,
  getCustomerSummaryById,
  getCustomerById,
  createCustomer,
  updateCustomer,
  updateCustomerStatus,
  deleteCustomer,
};

