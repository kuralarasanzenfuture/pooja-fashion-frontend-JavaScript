import api from "../../../../config/api.js";

const BASE_URL = "/employee-shift-assignments";

export const getShiftAssignments = async (params = {}) => {
  const response = await api.get(BASE_URL, { params });
  return response.data;
};

export const getAllShiftAssignments = async (params = {}) => {
  const response = await api.get(`${BASE_URL}/all`, { params });
  return response.data;
};

export const getShiftAssignmentStats = async (params = {}) => {
  const response = await api.get(`${BASE_URL}/stats`, { params });
  return response.data;
};

export const getShiftAssignmentsByEmployee = async (employeeId) => {
  const response = await api.get(`${BASE_URL}/employee/${employeeId}`);
  return response.data;
};

export const getShiftAssignmentsByShift = async (shiftId) => {
  const response = await api.get(`${BASE_URL}/shift/${shiftId}`);
  return response.data;
};

export const getShiftAssignmentById = async (id) => {
  const response = await api.get(`${BASE_URL}/${id}`);
  return response.data;
};

export const createShiftAssignment = async (data) => {
  const response = await api.post(BASE_URL, data);
  return response.data;
};

export const updateShiftAssignment = async (id, data) => {
  const response = await api.put(`${BASE_URL}/${id}`, data);
  return response.data;
};

export const updateShiftAssignmentStatus = async (id, payload = {}) => {
  const response = await api.patch(`${BASE_URL}/${id}/status`, payload);
  return response.data;
};

export const deleteShiftAssignment = async (id) => {
  const response = await api.delete(`${BASE_URL}/${id}`);
  return response.data;
};

export default {
  getShiftAssignments,
  getAllShiftAssignments,
  getShiftAssignmentStats,
  getShiftAssignmentsByEmployee,
  getShiftAssignmentsByShift,
  getShiftAssignmentById,
  createShiftAssignment,
  updateShiftAssignment,
  updateShiftAssignmentStatus,
  deleteShiftAssignment,
};
