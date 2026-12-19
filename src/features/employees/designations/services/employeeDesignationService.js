import api from "../../../../config/api.js";

const BASE_URL = "/employee-designations";

export const getDesignations = async (params = {}) => {
  const response = await api.get(BASE_URL, { params });
  return response.data;
};

export const getAllDesignations = async (params = {}) => {
  const response = await api.get(`${BASE_URL}/all`, { params });
  return response.data;
};

export const getDesignationsByDepartment = async (departmentId) => {
  const response = await api.get(`${BASE_URL}/department/${departmentId}`);
  return response.data;
};

export const getDesignationStats = async (params = {}) => {
  const response = await api.get(`${BASE_URL}/stats`, { params });
  return response.data;
};

export const getDesignationById = async (id) => {
  const response = await api.get(`${BASE_URL}/${id}`);
  return response.data;
};

export const createDesignation = async (data) => {
  const response = await api.post(BASE_URL, data);
  return response.data;
};

export const seedDefaultDesignations = async (data = {}) => {
  const response = await api.post(`${BASE_URL}/seed-defaults`, data);
  return response.data;
};

export const updateDesignation = async (id, data) => {
  const response = await api.put(`${BASE_URL}/${id}`, data);
  return response.data;
};

export const updateDesignationStatus = async (id, isActive) => {
  const response = await api.patch(`${BASE_URL}/${id}/status`, {
    is_active: Boolean(isActive),
  });
  return response.data;
};

export const deleteDesignation = async (id) => {
  const response = await api.delete(`${BASE_URL}/${id}`);
  return response.data;
};

export default {
  getDesignations,
  getAllDesignations,
  getDesignationsByDepartment,
  getDesignationStats,
  getDesignationById,
  createDesignation,
  seedDefaultDesignations,
  updateDesignation,
  updateDesignationStatus,
  deleteDesignation,
};
