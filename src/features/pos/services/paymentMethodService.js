import api from "../../../config/api.js";

const BASE_URL = "/payment-methods";

export const getPaymentMethods = async (params = {}) => {
  const response = await api.get(BASE_URL, { params });
  return response.data;
};

export const getAllPaymentMethods = async (params = {}) => {
  const response = await api.get(`${BASE_URL}/all`, { params });
  return response.data;
};

export const getPaymentMethodById = async (id) => {
  const response = await api.get(`${BASE_URL}/${id}`);
  return response.data;
};

export const seedDefaultPaymentMethods = async (data = {}) => {
  const response = await api.post(`${BASE_URL}/seed-defaults`, data);
  return response.data;
};

export const createPaymentMethod = async (data) => {
  const response = await api.post(BASE_URL, data);
  return response.data;
};

export const updatePaymentMethod = async (id, data) => {
  const response = await api.put(`${BASE_URL}/${id}`, data);
  return response.data;
};

export const updatePaymentMethodStatus = async (id, is_active) => {
  const response = await api.patch(`${BASE_URL}/${id}/status`, { is_active });
  return response.data;
};

export const deletePaymentMethod = async (id) => {
  const response = await api.delete(`${BASE_URL}/${id}`);
  return response.data;
};
