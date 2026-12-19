import api from "../../../../config/api.js";

const BASE_URL = "/employee-emergency-contacts";

export const getEmergencyContacts = async (params = {}) => {
  const response = await api.get(BASE_URL, { params });
  return response.data;
};

export const getEmergencyContactsByEmployee = async (employeeId) => {
  const response = await api.get(`${BASE_URL}/employee/${employeeId}`);
  return response.data;
};

export const createEmergencyContact = async (data) => {
  const response = await api.post(BASE_URL, data);
  return response.data;
};

export const updateEmergencyContact = async (id, data) => {
  const response = await api.put(`${BASE_URL}/${id}`, data);
  return response.data;
};

export const setPrimaryEmergencyContact = async (id) => {
  const response = await api.patch(`${BASE_URL}/${id}/primary`);
  return response.data;
};

export const deleteEmergencyContact = async (id) => {
  const response = await api.delete(`${BASE_URL}/${id}`);
  return response.data;
};

export default {
  getEmergencyContacts,
  getEmergencyContactsByEmployee,
  createEmergencyContact,
  updateEmergencyContact,
  setPrimaryEmergencyContact,
  deleteEmergencyContact,
};
