import api from "../../../config/api.js";

const BASE_URL = "/customer-addresses";

export const getCustomerAddresses = async (params = {}) => {
  const response = await api.get(BASE_URL, { params });
  return response.data;
};

export const getCustomerAddressesByCustomerId = async (customerId, params = {}) => {
  const response = await api.get(`${BASE_URL}/customer/${customerId}`, { params });
  return response.data;
};

export const getCustomerAddressById = async (id) => {
  const response = await api.get(`${BASE_URL}/${id}`);
  return response.data;
};

export const createCustomerAddress = async (data) => {
  const response = await api.post(BASE_URL, data);
  return response.data;
};

export const updateCustomerAddress = async (id, data) => {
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

export const updateCustomerAddressStatus = async (id, isActive) => {
  const response = await api.patch(`${BASE_URL}/${id}/status`, {
    is_active: Boolean(isActive),
  });
  return response.data;
};

export const deleteCustomerAddress = async (id) => {
  const response = await api.delete(`${BASE_URL}/${id}`);
  return response.data;
};

export default {
  getCustomerAddresses,
  getCustomerAddressesByCustomerId,
  getCustomerAddressById,
  createCustomerAddress,
  updateCustomerAddress,
  setDefaultBillingAddress,
  setDefaultShippingAddress,
  updateCustomerAddressStatus,
  deleteCustomerAddress,
};

