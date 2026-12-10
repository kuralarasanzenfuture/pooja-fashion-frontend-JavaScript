import api from "../../../config/api.js";

const BASE_URL = "/suppliers";

export const getSuppliers = async (params = {}) => {
  const response = await api.get(BASE_URL, { params });
  return response.data;
};

export const getAllSuppliers = async (params = {}) => {
  const response = await api.get(`${BASE_URL}/all`, { params });
  return response.data;
};

export const getSuppliersByCompanyId = async (companyId, params = {}) => {
  const response = await api.get(`${BASE_URL}/company/${companyId}`, { params });
  return response.data;
};

export const getSupplierStats = async (params = {}) => {
  const response = await api.get(`${BASE_URL}/stats`, { params });
  return response.data;
};

export const getSupplierOutstandingList = async (params = {}) => {
  const response = await api.get(`${BASE_URL}/outstanding`, { params });
  return response.data;
};

export const checkSupplierCode = async (params = {}) => {
  const response = await api.get(`${BASE_URL}/check-code`, { params });
  return response.data;
};

export const getSupplierByCode = async (supplierCode, params = {}) => {
  const response = await api.get(`${BASE_URL}/code/${encodeURIComponent(supplierCode)}`, { params });
  return response.data;
};

export const getSupplierSummaryById = async (id) => {
  const response = await api.get(`${BASE_URL}/${id}/summary`);
  return response.data;
};

export const getSupplierById = async (id) => {
  const response = await api.get(`${BASE_URL}/${id}`);
  return response.data;
};

export const createSupplier = async (data) => {
  const response = await api.post(BASE_URL, data);
  return response.data;
};

export const updateSupplier = async (id, data) => {
  const response = await api.put(`${BASE_URL}/${id}`, data);
  return response.data;
};

export const updateSupplierStatus = async (id, status) => {
  const response = await api.patch(`${BASE_URL}/${id}/status`, { status });
  return response.data;
};

export const deleteSupplier = async (id) => {
  const response = await api.delete(`${BASE_URL}/${id}`);
  return response.data;
};

export default {
  getSuppliers,
  getAllSuppliers,
  getSuppliersByCompanyId,
  getSupplierStats,
  getSupplierOutstandingList,
  checkSupplierCode,
  getSupplierByCode,
  getSupplierSummaryById,
  getSupplierById,
  createSupplier,
  updateSupplier,
  updateSupplierStatus,
  deleteSupplier,
};

