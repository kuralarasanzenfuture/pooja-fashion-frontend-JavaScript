import api from "../../../config/api.js";

const BASE_URL = "/supplier-bank-accounts";

export const getSupplierBankAccounts = async (params = {}) => {
  const response = await api.get(BASE_URL, { params });
  return response.data;
};

export const getSupplierBankAccountsBySupplierId = async (supplierId, params = {}) => {
  const response = await api.get(`${BASE_URL}/supplier/${supplierId}`, { params });
  return response.data;
};

export const getSupplierBankAccountById = async (id) => {
  const response = await api.get(`${BASE_URL}/${id}`);
  return response.data;
};

export const createSupplierBankAccount = async (data) => {
  const response = await api.post(BASE_URL, data);
  return response.data;
};

export const updateSupplierBankAccount = async (id, data) => {
  const response = await api.put(`${BASE_URL}/${id}`, data);
  return response.data;
};

export const setPrimarySupplierBankAccount = async (id) => {
  const response = await api.patch(`${BASE_URL}/${id}/set-primary`);
  return response.data;
};

export const updateSupplierBankAccountStatus = async (id, is_active) => {
  const response = await api.patch(`${BASE_URL}/${id}/status`, { is_active });
  return response.data;
};

export const deleteSupplierBankAccount = async (id) => {
  const response = await api.delete(`${BASE_URL}/${id}`);
  return response.data;
};

export default {
  getSupplierBankAccounts,
  getSupplierBankAccountsBySupplierId,
  getSupplierBankAccountById,
  createSupplierBankAccount,
  updateSupplierBankAccount,
  setPrimarySupplierBankAccount,
  updateSupplierBankAccountStatus,
  deleteSupplierBankAccount,
};

