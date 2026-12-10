import api from "../../../config/api.js";

const BASE_URL = "/supplier-addresses";

export const getSupplierAddresses = async (params = {}) => {
  const response = await api.get(BASE_URL, { params });
  return response.data;
};

export const getSupplierAddressesBySupplierId = async (supplierId, params = {}) => {
  const response = await api.get(`${BASE_URL}/supplier/${supplierId}`, { params });
  return response.data;
};

export const getSupplierAddressById = async (id) => {
  const response = await api.get(`${BASE_URL}/${id}`);
  return response.data;
};

export const createSupplierAddress = async (data) => {
  const response = await api.post(BASE_URL, data);
  return response.data;
};

export const updateSupplierAddress = async (id, data) => {
  const response = await api.put(`${BASE_URL}/${id}`, data);
  return response.data;
};

export const setDefaultBillingAddress = async (id) => {
  const response = await api.patch(`${BASE_URL}/${id}/default-billing`);
  return response.data;
};

export const setDefaultShippingAddress = async (id) => {
  const response = await api.patch(`${BASE_URL}/${id}/default-shipping`);
  return response.data;
};

export const updateSupplierAddressStatus = async (id, is_active) => {
  const response = await api.patch(`${BASE_URL}/${id}/status`, { is_active });
  return response.data;
};

export const deleteSupplierAddress = async (id) => {
  const response = await api.delete(`${BASE_URL}/${id}`);
  return response.data;
};

export default {
  getSupplierAddresses,
  getSupplierAddressesBySupplierId,
  getSupplierAddressById,
  createSupplierAddress,
  updateSupplierAddress,
  setDefaultBillingAddress,
  setDefaultShippingAddress,
  updateSupplierAddressStatus,
  deleteSupplierAddress,
};

