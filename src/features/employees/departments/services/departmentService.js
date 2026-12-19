import api from "../../../../config/api.js";

const BASE_URL = "/departments";

export const getDepartments = async (params = {}) => {
  const response = await api.get(BASE_URL, { params });
  return response.data;
};

export const getAllDepartments = async (params = {}) => {
  const response = await api.get(`${BASE_URL}/all`, { params });
  return response.data;
};

export const getDepartmentStats = async (params = {}) => {
  const response = await api.get(`${BASE_URL}/stats`, { params });
  return response.data;
};

export const getDepartmentById = async (id) => {
  const response = await api.get(`${BASE_URL}/${id}`);
  return response.data;
};

export const createDepartment = async (data) => {
  const response = await api.post(BASE_URL, data);
  return response.data;
};

export const seedDefaultDepartments = async (data = {}) => {
  const response = await api.post(`${BASE_URL}/seed-defaults`, data);
  return response.data;
};

export const updateDepartment = async (id, data) => {
  const response = await api.put(`${BASE_URL}/${id}`, data);
  return response.data;
};

export const updateDepartmentStatus = async (id, isActive) => {
  const response = await api.patch(`${BASE_URL}/${id}/status`, {
    is_active: Boolean(isActive),
  });
  return response.data;
};

export const deleteDepartment = async (id) => {
  const response = await api.delete(`${BASE_URL}/${id}`);
  return response.data;
};

export default {
  getDepartments,
  getAllDepartments,
  getDepartmentStats,
  getDepartmentById,
  createDepartment,
  seedDefaultDepartments,
  updateDepartment,
  updateDepartmentStatus,
  deleteDepartment,
};
