import api from "../../../config/api.js";

const BASE_URL = "/purchase-dashboard";

export const getPurchaseDashboardOverview = async (params = {}) => {
  const response = await api.get(`${BASE_URL}/overview`, { params });
  return response.data;
};

export const getPurchaseDashboardSummary = async (params = {}) => {
  const response = await api.get(`${BASE_URL}/summary`, { params });
  return response.data;
};

export const getOverduePurchaseInvoices = async (params = {}) => {
  const response = await api.get(`${BASE_URL}/overdue-invoices`, { params });
  return response.data;
};

export const getMostPurchasedProducts = async (params = {}) => {
  const response = await api.get(`${BASE_URL}/top-products`, { params });
  return response.data;
};

export const getTopSuppliersByPurchaseValue = async (params = {}) => {
  const response = await api.get(`${BASE_URL}/suppliers/top`, { params });
  return response.data;
};

export const getSupplierOutstandingList = async (params = {}) => {
  const response = await api.get(`${BASE_URL}/suppliers/outstanding`, { params });
  return response.data;
};

export const getSupplierAdvancePayments = async (params = {}) => {
  const response = await api.get(`${BASE_URL}/suppliers/advances`, { params });
  return response.data;
};

export const getSupplierPaymentHistory = async (params = {}) => {
  const response = await api.get(`${BASE_URL}/suppliers/payments`, { params });
  return response.data;
};

export const getSupplierWiseReturns = async (params = {}) => {
  const response = await api.get(`${BASE_URL}/suppliers/returns`, { params });
  return response.data;
};
