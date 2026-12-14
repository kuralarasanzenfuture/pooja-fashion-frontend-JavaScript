import api from "../../../config/api.js";

const BASE_URL = "/sales-exchanges";

export const getSalesExchanges = async (params = {}) => {
  const response = await api.get(BASE_URL, { params });
  return response.data;
};

export const getSalesExchangeStats = async (params = {}) => {
  const response = await api.get(`${BASE_URL}/stats`, { params });
  return response.data;
};

export const getSalesExchangeById = async (id) => {
  const response = await api.get(`${BASE_URL}/${id}`);
  return response.data;
};

export const createSalesExchange = async (data) => {
  const response = await api.post(BASE_URL, data);
  return response.data;
};

export const postSalesExchange = async (id, data = {}) => {
  const response = await api.post(`${BASE_URL}/${id}/post`, data);
  return response.data;
};

export const cancelSalesExchange = async (id) => {
  const response = await api.post(`${BASE_URL}/${id}/cancel`);
  return response.data;
};
