import api from "../../../config/api.js";

const BASE_URL = "/customer-groups";

export const getCustomerGroups = async (params = {}) => {
  const response = await api.get(BASE_URL, { params });
  return response.data;
};

export const getAllCustomerGroups = async (params = {}) => {
  const response = await api.get(`${BASE_URL}/all`, { params });
  return response.data;
};

export const getCustomerGroupsByCompanyId = async (companyId, params = {}) => {
  const response = await api.get(`${BASE_URL}/company/${companyId}`, { params });
  return response.data;
};

export const getCustomerGroupStats = async (params = {}) => {
  const response = await api.get(`${BASE_URL}/stats`, { params });
  return response.data;
};

export const checkCustomerGroupCode = async (params = {}) => {
  const response = await api.get(`${BASE_URL}/check-code`, { params });
  return response.data;
};

export const getCustomerGroupById = async (id) => {
  const response = await api.get(`${BASE_URL}/${id}`);
  return response.data;
};

export const createCustomerGroup = async (data) => {
  const response = await api.post(BASE_URL, data);
  return response.data;
};

export const seedDefaultCustomerGroups = async (data = {}) => {
  const response = await api.post(`${BASE_URL}/seed-defaults`, data);
  return response.data;
};

export const updateCustomerGroup = async (id, data) => {
  const response = await api.put(`${BASE_URL}/${id}`, data);
  return response.data;
};

export const updateCustomerGroupStatus = async (id, isActive) => {
  const response = await api.patch(`${BASE_URL}/${id}/status`, {
    is_active: Boolean(isActive),
  });
  return response.data;
};

export const deleteCustomerGroup = async (id) => {
  const response = await api.delete(`${BASE_URL}/${id}`);
  return response.data;
};

export default {
  getCustomerGroups,
  getAllCustomerGroups,
  getCustomerGroupsByCompanyId,
  getCustomerGroupStats,
  checkCustomerGroupCode,
  getCustomerGroupById,
  createCustomerGroup,
  seedDefaultCustomerGroups,
  updateCustomerGroup,
  updateCustomerGroupStatus,
  deleteCustomerGroup,
};

