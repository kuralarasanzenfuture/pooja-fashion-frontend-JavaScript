import api from "../../../config/api.js";

const BASE_URL = "/supplier-contacts";

export const getSupplierContacts = async (params = {}) => {
  const response = await api.get(BASE_URL, { params });
  return response.data;
};

export const getSupplierContactsBySupplierId = async (supplierId, params = {}) => {
  const response = await api.get(`${BASE_URL}/supplier/${supplierId}`, { params });
  return response.data;
};

export const getSupplierContactById = async (id) => {
  const response = await api.get(`${BASE_URL}/${id}`);
  return response.data;
};

export const createSupplierContact = async (data) => {
  const response = await api.post(BASE_URL, data);
  return response.data;
};

export const updateSupplierContact = async (id, data) => {
  const response = await api.put(`${BASE_URL}/${id}`, data);
  return response.data;
};

export const setPrimarySupplierContact = async (id) => {
  const response = await api.patch(`${BASE_URL}/${id}/set-primary`);
  return response.data;
};

export const updateSupplierContactStatus = async (id, is_active) => {
  const response = await api.patch(`${BASE_URL}/${id}/status`, { is_active });
  return response.data;
};

export const deleteSupplierContact = async (id) => {
  const response = await api.delete(`${BASE_URL}/${id}`);
  return response.data;
};

export default {
  getSupplierContacts,
  getSupplierContactsBySupplierId,
  getSupplierContactById,
  createSupplierContact,
  updateSupplierContact,
  setPrimarySupplierContact,
  updateSupplierContactStatus,
  deleteSupplierContact,
};

