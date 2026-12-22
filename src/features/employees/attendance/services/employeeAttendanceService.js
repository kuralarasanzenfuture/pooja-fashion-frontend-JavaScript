import api from "../../../../config/api.js";

const BASE_URL = "/employee-attendance";

export const getAttendance = async (params = {}) => {
  const response = await api.get(BASE_URL, { params });
  return response.data;
};

export const getAllAttendance = async (params = {}) => {
  const response = await api.get(`${BASE_URL}/all`, { params });
  return response.data;
};

export const getAttendanceStats = async (params = {}) => {
  const response = await api.get(`${BASE_URL}/stats`, { params });
  return response.data;
};

export const getDailyAttendanceSummary = async (params = {}) => {
  const response = await api.get(`${BASE_URL}/daily`, { params });
  return response.data;
};

export const getDailyAttendanceQueues = async (params = {}) => {
  const response = await api.get(`${BASE_URL}/daily-queues`, { params });
  return response.data;
};

export const manualCheckIn = async (data) => {
  const response = await api.post(`${BASE_URL}/check-in`, {
    ...data,
    attendance_source: "manual",
  });
  return response.data;
};

export const manualCheckOut = async (data) => {
  const response = await api.post(`${BASE_URL}/check-out`, {
    ...data,
    attendance_source: "manual",
  });
  return response.data;
};

export const getAttendanceByEmployee = async (employeeId, params = {}) => {
  const response = await api.get(`${BASE_URL}/employee/${employeeId}`, {
    params,
  });
  return response.data;
};

export const getAttendanceById = async (id) => {
  const response = await api.get(`${BASE_URL}/${id}`);
  return response.data;
};

export const createAttendance = async (data) => {
  const response = await api.post(BASE_URL, data);
  return response.data;
};

export const bulkMarkAttendance = async (data) => {
  const response = await api.post(`${BASE_URL}/bulk`, data);
  return response.data;
};

export const markManualLeaveOrHoliday = async (data) => {
  const response = await api.post(`${BASE_URL}/manual-entry`, data);
  return response.data;
};

export const updateAttendance = async (id, data) => {
  const response = await api.put(`${BASE_URL}/${id}`, data);
  return response.data;
};

export const deleteAttendance = async (id) => {
  const response = await api.delete(`${BASE_URL}/${id}`);
  return response.data;
};

export default {
  getAttendance,
  getAllAttendance,
  getAttendanceStats,
  getDailyAttendanceSummary,
  getDailyAttendanceQueues,
  getAttendanceByEmployee,
  getAttendanceById,
  createAttendance,
  manualCheckIn,
  manualCheckOut,
  bulkMarkAttendance,
  markManualLeaveOrHoliday,
  updateAttendance,
  deleteAttendance,
};
