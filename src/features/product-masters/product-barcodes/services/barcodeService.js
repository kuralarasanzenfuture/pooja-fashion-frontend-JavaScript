import api from "../../../../config/api.js";

const BASE_URL = "/product-master/product-barcodes";

export const getBarcodes = async (params = {}) => {
  const response = await api.get(BASE_URL, { params });
  return response.data;
};

export const scanBarcode = async (companyId, barcode) => {
  const response = await api.get(
    `${BASE_URL}/scan/${encodeURIComponent(companyId)}/${encodeURIComponent(barcode)}`
  );
  return response.data;
};

export const autoGenerateBarcode = async (data) => {
  const response = await api.post(`${BASE_URL}/auto-generate`, data);
  return response.data;
};

export const createBarcode = async (data) => {
  const response = await api.post(BASE_URL, data);
  return response.data;
};

export const updateBarcode = async (id, data) => {
  const response = await api.put(`${BASE_URL}/${id}`, data);
  return response.data;
};

export const updateBarcodeStatus = async (id, is_active) => {
  const response = await api.patch(`${BASE_URL}/${id}/status`, { is_active });
  return response.data;
};

export const setPrimaryBarcode = async (id) => {
  const response = await api.post(`${BASE_URL}/${id}/set-primary`);
  return response.data;
};

export const deleteBarcode = async (id) => {
  const response = await api.delete(`${BASE_URL}/${id}`);
  return response.data;
};

export default {
  getBarcodes,
  scanBarcode,
  autoGenerateBarcode,
  createBarcode,
  updateBarcode,
  updateBarcodeStatus,
  setPrimaryBarcode,
  deleteBarcode,
};
