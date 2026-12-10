import api from "../../../config/api.js";

const BASE_URL = "/stock-reservations";

export const getStockReservations = async (params = {}) => {
  const response = await api.get(BASE_URL, { params });
  return response.data;
};

export const getStockReservationById = async (id) => {
  const response = await api.get(`${BASE_URL}/${id}`);
  return response.data;
};

export const createStockReservation = async (data) => {
  const response = await api.post(BASE_URL, data);
  return response.data;
};

export const releaseStockReservation = async (id) => {
  const response = await api.post(`${BASE_URL}/${id}/release`);
  return response.data;
};

export const convertStockReservation = async (id, data = { deduct_stock: true, unit_cost: 0 }) => {
  const response = await api.post(`${BASE_URL}/${id}/convert`, data);
  return response.data;
};

export const expireStockReservation = async (id) => {
  const response = await api.post(`${BASE_URL}/${id}/expire`);
  return response.data;
};

export const cancelStockReservation = async (id) => {
  const response = await api.post(`${BASE_URL}/${id}/cancel`);
  return response.data;
};
