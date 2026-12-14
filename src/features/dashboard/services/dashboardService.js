import api from "../../../config/api.js";

const BASE_URL = "/dashboard";

export const getDashboardOverview = async (params = {}) => {
  const response = await api.get(`${BASE_URL}/overview`, { params });
  return response.data;
};

export const getDashboardSummary = async (params = {}) => {
  const response = await api.get(`${BASE_URL}/summary`, { params });
  return response.data;
};

export const getDailySalesTrend = async (params = {}) => {
  const response = await api.get(`${BASE_URL}/charts/daily-sales-trend`, { params });
  return response.data;
};

export const getMonthlySalesComparison = async (params = {}) => {
  const response = await api.get(`${BASE_URL}/charts/monthly-sales-comparison`, { params });
  return response.data;
};

export const getSalesByPaymentMethod = async (params = {}) => {
  const response = await api.get(`${BASE_URL}/charts/sales-by-payment-method`, { params });
  return response.data;
};

export const getSalesByCategory = async (params = {}) => {
  const response = await api.get(`${BASE_URL}/charts/sales-by-category`, { params });
  return response.data;
};
