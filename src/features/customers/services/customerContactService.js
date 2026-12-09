import api from "../../../config/api.js";

const BASE_URL = "/customer-contacts";

export const getCustomerContacts = async (params = {}) => {
  const response = await api.get(BASE_URL, { params });
  return response.data;
};

export const getCustomerContactsByCustomerId = async (customerId, params = {}) => {
  const response = await api.get(`${BASE_URL}/customer/${customerId}`, { params });
  return response.data;
};

export const getCustomerContactById = async (id) => {
  const response = await api.get(`${BASE_URL}/${id}`);
  return response.data;
};

export const createCustomerContact = async (data) => {
  const response = await api.post(BASE_URL, data);
  return response.data;
};

export const updateCustomerContact = async (id, data) => {
  const response = await api.put(`${BASE_URL}/${id}`, data);
  return response.data;
};

export const setPrimaryCustomerContact = async (id) => {
  const response = await api.patch(`${BASE_URL}/${id}/set-primary`);
  return response.data;
};

export const updateCustomerContactStatus = async (id, isActive) => {
  const response = await api.patch(`${BASE_URL}/${id}/status`, {
    is_active: Boolean(isActive),
  });
  return response.data;
};

export const deleteCustomerContact = async (id) => {
  const response = await api.delete(`${BASE_URL}/${id}`);
  return response.data;
};

export default {
  getCustomerContacts,
  getCustomerContactsByCustomerId,
  getCustomerContactById,
  createCustomerContact,
  updateCustomerContact,
  setPrimaryCustomerContact,
  updateCustomerContactStatus,
  deleteCustomerContact,
};

