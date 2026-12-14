import api from "../../../config/api.js";

const BASE_URL = "/sales";

export const lookupPosCatalog = async (params = {}) => {
  const response = await api.get(`${BASE_URL}/catalog/lookup`, { params });
  return response.data;
};

export const getSales = async (params = {}) => {
  const response = await api.get(BASE_URL, { params });
  return response.data;
};

export const getHeldSales = async (params = {}) => {
  const response = await api.get(`${BASE_URL}/held`, { params });
  return response.data;
};

export const getSaleStats = async (params = {}) => {
  const response = await api.get(`${BASE_URL}/stats`, { params });
  return response.data;
};

export const getSaleByNumber = async (numberValue, params = {}) => {
  const encoded = encodeURIComponent(String(numberValue).trim());
  const response = await api.get(`${BASE_URL}/lookup/${encoded}`, { params });
  return response.data;
};

export const getSaleById = async (id) => {
  const response = await api.get(`${BASE_URL}/${id}`);
  return response.data;
};

export const createSale = async (data) => {
  const response = await api.post(BASE_URL, data);
  return response.data;
};

export const updateSale = async (id, data) => {
  const response = await api.put(`${BASE_URL}/${id}`, data);
  return response.data;
};

export const holdSale = async (id) => {
  const response = await api.post(`${BASE_URL}/${id}/hold`);
  return response.data;
};

export const resumeHeldSale = async (id) => {
  const response = await api.post(`${BASE_URL}/${id}/resume`);
  return response.data;
};

export const postSale = async (id, data = {}) => {
  const response = await api.post(`${BASE_URL}/${id}/post`, data);
  return response.data;
};

export const addSalePayments = async (id, data) => {
  const response = await api.post(`${BASE_URL}/${id}/payments`, data);
  return response.data;
};

export const cancelSale = async (id, data = {}) => {
  const response = await api.post(`${BASE_URL}/${id}/cancel`, data);
  return response.data;
};
