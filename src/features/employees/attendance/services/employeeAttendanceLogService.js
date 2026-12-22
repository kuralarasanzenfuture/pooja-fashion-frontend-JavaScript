import api from "../../../../config/api.js";

const BASE_URL = "/employee-attendance-logs";

export const getAttendanceLogs = async (params = {}) => {
  const response = await api.get(BASE_URL, { params });
  return response.data;
};

export const getAllAttendanceLogs = async (params = {}) => {
  const response = await api.get(`${BASE_URL}/all`, { params });
  return response.data;
};

export const getAttendanceLogStats = async (params = {}) => {
  const response = await api.get(`${BASE_URL}/stats`, { params });
  return response.data;
};

export const getAttendanceLogsByEmployee = async (employeeId, params = {}) => {
  const response = await api.get(`${BASE_URL}/employee/${employeeId}`, { params });
  return response.data;
};

export const getAttendanceLogById = async (id) => {
  const response = await api.get(`${BASE_URL}/${id}`);
  return response.data;
};

export const recordAttendanceLog = async (data) => {
  const response = await api.post(BASE_URL, data);
  return response.data;
};

export const punchAttendance = async (data) => {
  const response = await api.post(`${BASE_URL}/punch`, data);
  return response.data;
};

export const syncDevicePunchLogs = async (data) => {
  const response = await api.post(`${BASE_URL}/sync`, data);
  return response.data;
};

export const deleteAttendanceLog = async (id) => {
  const response = await api.delete(`${BASE_URL}/${id}`);
  return response.data;
};

export default {
  getAttendanceLogs,
  getAllAttendanceLogs,
  getAttendanceLogStats,
  getAttendanceLogsByEmployee,
  getAttendanceLogById,
  recordAttendanceLog,
  punchAttendance,
  syncDevicePunchLogs,
  deleteAttendanceLog,
};
