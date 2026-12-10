import api from "../../../config/api.js";

const BASE_URL = "/stock-movements";

export const getStockMovements = async (params = {}) => {
  const response = await api.get(BASE_URL, { params });
  return response.data;
};

export const getVariantStockCard = async (variantId, params = {}) => {
  const response = await api.get(`${BASE_URL}/variant/${variantId}`, { params });
  return response.data;
};

export const getStockMovementById = async (id) => {
  const response = await api.get(`${BASE_URL}/${id}`);
  return response.data;
};

export const createStockMovement = async (data) => {
  const response = await api.post(BASE_URL, data);
  return response.data;
};
