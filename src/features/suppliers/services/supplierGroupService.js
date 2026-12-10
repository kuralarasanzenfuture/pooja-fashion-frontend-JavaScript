import api from "../../../config/api.js";

const BASE_URL = "/supplier-groups";

export const getSupplierGroups = async (params = {}) => {
  const response = await api.get(BASE_URL, { params });
  return response.data;
};

export const getAllSupplierGroups = async (params = {}) => {
  const response = await api.get(`${BASE_URL}/all`, { params });
  return response.data;
};

export const getSupplierGroupStats = async (params = {}) => {
  const response = await api.get(`${BASE_URL}/stats`, { params });
  return response.data;
};

export const checkSupplierGroupCode = async (params = {}) => {
  const response = await api.get(`${BASE_URL}/check-code`, { params });
  return response.data;
};

export const getSupplierGroupsByCompany = async (companyId, params = {}) => {
  const response = await api.get(`${BASE_URL}/company/${companyId}`, { params });
  return response.data;
};

export const getSupplierGroupById = async (id) => {
  const response = await api.get(`${BASE_URL}/${id}`);
  return response.data;
};

export const seedDefaultSupplierGroups = async (data = {}) => {
  const response = await api.post(`${BASE_URL}/seed-defaults`, data);
  return response.data;
};

export const createSupplierGroup = async (data) => {
  const response = await api.post(BASE_URL, data);
  return response.data;
};

export const updateSupplierGroup = async (id, data) => {
  const response = await api.put(`${BASE_URL}/${id}`, data);
  return response.data;
};

export const updateSupplierGroupStatus = async (id, is_active) => {
  const response = await api.patch(`${BASE_URL}/${id}/status`, { is_active });
  return response.data;
};

export const deleteSupplierGroup = async (id) => {
  const response = await api.delete(`${BASE_URL}/${id}`);
  return response.data;
};

export default {
  getSupplierGroups,
  getAllSupplierGroups,
  getSupplierGroupStats,
  checkSupplierGroupCode,
  getSupplierGroupsByCompany,
  getSupplierGroupById,
  seedDefaultSupplierGroups,
  createSupplierGroup,
  updateSupplierGroup,
  updateSupplierGroupStatus,
  deleteSupplierGroup,
};

