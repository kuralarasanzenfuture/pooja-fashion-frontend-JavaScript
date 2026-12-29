import api from "../../../config/api.js";

const BASE_URL = "/reports/sales";

export const getDailySalesReport = async (params = {}) => {
  const response = await api.get(`${BASE_URL}/daily`, { params });
  return response.data;
};

export const getMonthlySalesReport = async (params = {}) => {
  const response = await api.get(`${BASE_URL}/monthly`, { params });
  return response.data;
};

export const getSalesByProductReport = async (params = {}) => {
  const response = await api.get(`${BASE_URL}/product`, { params });
  return response.data;
};

export const getSalesByCategoryReport = async (params = {}) => {
  const response = await api.get(`${BASE_URL}/category`, { params });
  return response.data;
};

export const getSalesByBrandReport = async (params = {}) => {
  const response = await api.get(`${BASE_URL}/brand`, { params });
  return response.data;
};

export const getSalesByEmployeeReport = async (params = {}) => {
  const response = await api.get(`${BASE_URL}/employee`, { params });
  return response.data;
};

export const getSalesByPaymentMethodReport = async (params = {}) => {
  const response = await api.get(`${BASE_URL}/payment`, { params });
  return response.data;
};
