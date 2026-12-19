import api from "../../../../config/api.js";

const BASE_URL = "/employee-bank-accounts";

export const getEmployeeBankAccounts = async (params = {}) => {
  const response = await api.get(BASE_URL, { params });
  return response.data;
};

export const getEmployeeBankAccountsByEmployee = async (employeeId, params = {}) => {
  const response = await api.get(`${BASE_URL}/employee/${employeeId}`, { params });
  return response.data;
};

export const createEmployeeBankAccount = async (data) => {
  const response = await api.post(BASE_URL, data);
  return response.data;
};

export const updateEmployeeBankAccount = async (id, data) => {
  const response = await api.put(`${BASE_URL}/${id}`, data);
  return response.data;
};

export const setPrimaryEmployeeBankAccount = async (id) => {
  const response = await api.patch(`${BASE_URL}/${id}/primary`);
  return response.data;
};

export const updateEmployeeBankAccountStatus = async (id, isActive) => {
  const response = await api.patch(`${BASE_URL}/${id}/status`, {
    is_active: Boolean(isActive),
  });
  return response.data;
};

export const deleteEmployeeBankAccount = async (id) => {
  const response = await api.delete(`${BASE_URL}/${id}`);
  return response.data;
};

export default {
  getEmployeeBankAccounts,
  getEmployeeBankAccountsByEmployee,
  createEmployeeBankAccount,
  updateEmployeeBankAccount,
  setPrimaryEmployeeBankAccount,
  updateEmployeeBankAccountStatus,
  deleteEmployeeBankAccount,
};
