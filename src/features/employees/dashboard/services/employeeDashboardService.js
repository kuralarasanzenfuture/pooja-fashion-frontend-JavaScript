import api from "../../../../config/api.js";

const BASE_URL = "/employee-dashboard";

export const getEmployeeDashboardOverview = async (params = {}) => {
  const response = await api.get(`${BASE_URL}/overview`, { params });
  return response.data;
};

export const getEmployeeDashboardSummary = async (params = {}) => {
  const response = await api.get(`${BASE_URL}/summary`, { params });
  return response.data;
};

export const getEmployeeAttendanceTrend = async (params = {}) => {
  const response = await api.get(`${BASE_URL}/charts/attendance-trend`, { params });
  return response.data;
};

export const getEmployeeDepartmentsBreakdown = async (params = {}) => {
  const response = await api.get(`${BASE_URL}/departments-breakdown`, { params });
  return response.data;
};

export const getEmployeeBranchesBreakdown = async (params = {}) => {
  const response = await api.get(`${BASE_URL}/branches-breakdown`, { params });
  return response.data;
};

export const getEmployeeShiftsBreakdown = async (params = {}) => {
  const response = await api.get(`${BASE_URL}/shifts-breakdown`, { params });
  return response.data;
};

export const getEmployeeHrAlerts = async (params = {}) => {
  const response = await api.get(`${BASE_URL}/alerts`, { params });
  return response.data;
};

export default {
  getEmployeeDashboardOverview,
  getEmployeeDashboardSummary,
  getEmployeeAttendanceTrend,
  getEmployeeDepartmentsBreakdown,
  getEmployeeBranchesBreakdown,
  getEmployeeShiftsBreakdown,
  getEmployeeHrAlerts,
};
