import api from "../../../../config/api.js";

const BASE_URL = "/employee-salary-history";

export const getSalaryHistory = async (params = {}) => {
  const response = await api.get(BASE_URL, { params });
  return response.data;
};

export const getAllSalaryHistory = async (params = {}) => {
  const response = await api.get(`${BASE_URL}/all`, { params });
  return response.data;
};

export const getSalaryStats = async (params = {}) => {
  const response = await api.get(`${BASE_URL}/stats`, { params });
  return response.data;
};

export const getSalaryHistoryByEmployee = async (employeeId) => {
  const response = await api.get(`${BASE_URL}/employee/${employeeId}`);
  return response.data;
};

export const getCurrentSalaryByEmployee = async (employeeId) => {
  const response = await api.get(`${BASE_URL}/employee/${employeeId}/current`);
  return response.data;
};

export const getSalaryHistoryById = async (id) => {
  const response = await api.get(`${BASE_URL}/${id}`);
  return response.data;
};

export const createSalaryHistory = async (data) => {
  const response = await api.post(BASE_URL, data);
  return response.data;
};

export const updateSalaryHistory = async (id, data) => {
  const response = await api.put(`${BASE_URL}/${id}`, data);
  return response.data;
};

export const deleteSalaryHistory = async (id) => {
  const response = await api.delete(`${BASE_URL}/${id}`);
  return response.data;
};

export default {
  getSalaryHistory,
  getAllSalaryHistory,
  getSalaryStats,
  getSalaryHistoryByEmployee,
  getCurrentSalaryByEmployee,
  getSalaryHistoryById,
  createSalaryHistory,
  updateSalaryHistory,
  deleteSalaryHistory,
};
