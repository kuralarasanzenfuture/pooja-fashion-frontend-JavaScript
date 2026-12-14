import api from "../../../config/api.js";

const BASE_URL = "/pos-registers";

export const getPosRegisters = async (params = {}) => {
  const response = await api.get(BASE_URL, { params });
  return response.data;
};

export const getAllPosRegisters = async (params = {}) => {
  const response = await api.get(`${BASE_URL}/all`, { params });
  return response.data;
};

export const getPosRegisterStats = async (params = {}) => {
  const response = await api.get(`${BASE_URL}/stats`, { params });
  return response.data;
};

export const getPosRegisterById = async (id) => {
  const response = await api.get(`${BASE_URL}/${id}`);
  return response.data;
};

export const createPosRegister = async (data) => {
  const response = await api.post(BASE_URL, data);
  return response.data;
};

export const updatePosRegister = async (id, data) => {
  const response = await api.put(`${BASE_URL}/${id}`, data);
  return response.data;
};

export const updatePosRegisterStatus = async (id, is_active) => {
  const response = await api.patch(`${BASE_URL}/${id}/status`, { is_active });
  return response.data;
};

export const setDefaultPosRegister = async (id) => {
  const response = await api.patch(`${BASE_URL}/${id}/default`);
  return response.data;
};

export const deletePosRegister = async (id) => {
  const response = await api.delete(`${BASE_URL}/${id}`);
  return response.data;
};
