import api from "../../../config/api.js";

const BASE_URL = "/sales-returns";

export const getSalesReturns = async (params = {}) => {
  const response = await api.get(BASE_URL, { params });
  return response.data;
};

export const getSalesReturnStats = async (params = {}) => {
  const response = await api.get(`${BASE_URL}/stats`, { params });
  return response.data;
};

export const getSalesReturnsBySaleId = async (saleId) => {
  const response = await api.get(`${BASE_URL}/sale/${saleId}`);
  return response.data;
};

export const getSalesReturnById = async (id) => {
  const response = await api.get(`${BASE_URL}/${id}`);
  return response.data;
};

export const createSalesReturn = async (data) => {
  const response = await api.post(BASE_URL, data);
  return response.data;
};

export const updateSalesReturn = async (id, data) => {
  const response = await api.put(`${BASE_URL}/${id}`, data);
  return response.data;
};

export const postSalesReturn = async (id, data = {}) => {
  const response = await api.post(`${BASE_URL}/${id}/post`, data);
  return response.data;
};

export const addSalesReturnRefunds = async (id, data) => {
  const response = await api.post(`${BASE_URL}/${id}/refunds`, data);
  return response.data;
};

export const cancelSalesReturn = async (id) => {
  const response = await api.post(`${BASE_URL}/${id}/cancel`);
  return response.data;
};
