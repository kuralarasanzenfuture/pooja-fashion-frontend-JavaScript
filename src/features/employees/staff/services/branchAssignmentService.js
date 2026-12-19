import api from "../../../../config/api.js";

const BASE_URL = "/employee-branch-assignments";

export const getBranchAssignments = async (params = {}) => {
  const response = await api.get(BASE_URL, { params });
  return response.data;
};

export const getAllBranchAssignments = async (params = {}) => {
  const response = await api.get(`${BASE_URL}/all`, { params });
  return response.data;
};

export const getBranchAssignmentsByEmployee = async (employeeId) => {
  const response = await api.get(`${BASE_URL}/employee/${employeeId}`);
  return response.data;
};

export const createBranchAssignment = async (data) => {
  const response = await api.post(BASE_URL, data);
  return response.data;
};

export const updateBranchAssignment = async (id, data) => {
  const response = await api.put(`${BASE_URL}/${id}`, data);
  return response.data;
};

export const setPrimaryBranchAssignment = async (id) => {
  const response = await api.patch(`${BASE_URL}/${id}/primary`);
  return response.data;
};

export const updateBranchAssignmentStatus = async (id, payload = {}) => {
  const response = await api.patch(`${BASE_URL}/${id}/status`, payload);
  return response.data;
};

export const deleteBranchAssignment = async (id) => {
  const response = await api.delete(`${BASE_URL}/${id}`);
  return response.data;
};

export default {
  getBranchAssignments,
  getAllBranchAssignments,
  getBranchAssignmentsByEmployee,
  createBranchAssignment,
  updateBranchAssignment,
  setPrimaryBranchAssignment,
  updateBranchAssignmentStatus,
  deleteBranchAssignment,
};
