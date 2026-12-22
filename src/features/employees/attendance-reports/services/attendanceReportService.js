import api from "../../../../config/api.js";

const BASE_URL = "/attendance-reports";

export const getAttendanceReportSummary = async (params = {}) => {
  const response = await api.get(`${BASE_URL}/summary`, { params });
  return response.data;
};

export const getEmployeeSummaryReport = async (params = {}) => {
  const response = await api.get(`${BASE_URL}/employee-summary`, { params });
  return response.data;
};

export const getDailyRegisterReport = async (params = {}) => {
  const response = await api.get(`${BASE_URL}/daily-register`, { params });
  return response.data;
};

export const getLateOvertimeReport = async (params = {}) => {
  const response = await api.get(`${BASE_URL}/late-overtime`, { params });
  return response.data;
};

export const getDepartmentBranchReport = async (params = {}) => {
  const response = await api.get(`${BASE_URL}/department-summary`, { params });
  return response.data;
};

export const getMonthlyMusterSheet = async (params = {}) => {
  const response = await api.get(`${BASE_URL}/monthly-sheet`, { params });
  return response.data;
};

export const getPunchExceptionsReport = async (params = {}) => {
  const response = await api.get(`${BASE_URL}/punch-exceptions`, { params });
  return response.data;
};

export default {
  getAttendanceReportSummary,
  getEmployeeSummaryReport,
  getDailyRegisterReport,
  getLateOvertimeReport,
  getDepartmentBranchReport,
  getMonthlyMusterSheet,
  getPunchExceptionsReport,
};
