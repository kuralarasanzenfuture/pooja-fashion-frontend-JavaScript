import api from "../../../../config/api.js";

const BASE_URL = "/employee-shifts";

export const getShifts = async (params = {}) => {
  const response = await api.get(BASE_URL, { params });
  return response.data;
};

export const getAllShifts = async (params = {}) => {
  const response = await api.get(`${BASE_URL}/all`, { params });
  return response.data;
};

export const getShiftStats = async (params = {}) => {
  const response = await api.get(`${BASE_URL}/stats`, { params });
  return response.data;
};

export const getShiftById = async (id) => {
  const response = await api.get(`${BASE_URL}/${id}`);
  return response.data;
};

export const createShift = async (data) => {
  const response = await api.post(BASE_URL, data);
  return response.data;
};

export const seedDefaultShifts = async (data = {}) => {
  const response = await api.post(`${BASE_URL}/seed-defaults`, data);
  return response.data;
};

export const updateShift = async (id, data) => {
  const response = await api.put(`${BASE_URL}/${id}`, data);
  return response.data;
};

export const updateShiftStatus = async (id, isActive) => {
  const response = await api.patch(`${BASE_URL}/${id}/status`, {
    is_active: Boolean(isActive),
  });
  return response.data;
};

export const deleteShift = async (id) => {
  const response = await api.delete(`${BASE_URL}/${id}`);
  return response.data;
};

export default {
  getShifts,
  getAllShifts,
  getShiftStats,
  getShiftById,
  createShift,
  seedDefaultShifts,
  updateShift,
  updateShiftStatus,
  deleteShift,
};
