import api from "../../../config/api.js";

const BASE_URL = "/pos-sessions";

export const getPosSessions = async (params = {}) => {
  const response = await api.get(BASE_URL, { params });
  return response.data;
};

export const getOpenPosSessions = async (params = {}) => {
  const response = await api.get(`${BASE_URL}/open`, { params });
  return response.data;
};

export const getPosSessionStats = async (params = {}) => {
  const response = await api.get(`${BASE_URL}/stats`, { params });
  return response.data;
};

export const getActiveSessionForRegister = async (registerId) => {
  const response = await api.get(`${BASE_URL}/register/${registerId}/active`);
  return response.data;
};

export const getPosSessionSummary = async (id) => {
  const response = await api.get(`${BASE_URL}/${id}/summary`);
  return response.data;
};

export const getPosSessionById = async (id) => {
  const response = await api.get(`${BASE_URL}/${id}`);
  return response.data;
};

export const openPosSession = async (data) => {
  const response = await api.post(`${BASE_URL}/open`, data);
  return response.data;
};

export const closePosSession = async (id, data) => {
  const response = await api.post(`${BASE_URL}/${id}/close`, data);
  return response.data;
};

export const cancelPosSession = async (id, data = {}) => {
  const response = await api.post(`${BASE_URL}/${id}/cancel`, data);
  return response.data;
};
