import api from "../../../../config/api.js";

const BASE_URL = "/product-master/product-barcodes";
const TPL_URL = "/barcode-templates";
const LBL_URL = "/label-templates";
const JOBS_URL = "/barcode-print-jobs";
const SETTINGS_URL = "/barcode-settings";
const PRINTERS_URL = "/barcode-printers";

// =========================================================================
// Product Barcodes & Generator Endpoints
// =========================================================================
export const getBarcodes = async (params = {}) => {
  const response = await api.get(BASE_URL, { params });
  return response.data;
};

export const getMissingVariants = async (params = {}) => {
  const response = await api.get(`${BASE_URL}/missing-variants`, { params });
  return response.data;
};

export const previewGeneratedBarcode = async (data) => {
  const response = await api.post(`${BASE_URL}/preview`, data);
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

// =========================================================================
// Barcode Symbology Templates (/barcode-templates)
// =========================================================================
export const getBarcodeTemplates = async (params = {}) => {
  const response = await api.get(TPL_URL, { params });
  return response.data;
};

export const getBarcodeTemplateById = async (id) => {
  const response = await api.get(`${TPL_URL}/${id}`);
  return response.data;
};

export const createBarcodeTemplate = async (data) => {
  const response = await api.post(TPL_URL, data);
  return response.data;
};

export const updateBarcodeTemplate = async (id, data) => {
  const response = await api.put(`${TPL_URL}/${id}`, data);
  return response.data;
};

export const setDefaultBarcodeTemplate = async (id) => {
  const response = await api.post(`${TPL_URL}/${id}/set-default`);
  return response.data;
};

export const updateBarcodeTemplateStatus = async (id, is_active) => {
  const response = await api.patch(`${TPL_URL}/${id}/status`, { is_active });
  return response.data;
};

export const seedBarcodeTemplates = async (data = {}) => {
  const response = await api.post(`${TPL_URL}/seed-defaults`, data);
  return response.data;
};

export const deleteBarcodeTemplate = async (id) => {
  const response = await api.delete(`${TPL_URL}/${id}`);
  return response.data;
};

// =========================================================================
// Label Layout Templates (/label-templates)
// =========================================================================
export const getLabelTemplates = async (params = {}) => {
  const response = await api.get(LBL_URL, { params });
  return response.data;
};

export const getLabelTemplateById = async (id) => {
  const response = await api.get(`${LBL_URL}/${id}`);
  return response.data;
};

export const createLabelTemplate = async (data) => {
  const response = await api.post(LBL_URL, data);
  return response.data;
};

export const updateLabelTemplate = async (id, data) => {
  const response = await api.put(`${LBL_URL}/${id}`, data);
  return response.data;
};

export const setDefaultLabelTemplate = async (id) => {
  const response = await api.post(`${LBL_URL}/${id}/set-default`);
  return response.data;
};

export const updateLabelTemplateStatus = async (id, is_active) => {
  const response = await api.patch(`${LBL_URL}/${id}/status`, { is_active });
  return response.data;
};

export const seedLabelTemplates = async (data = {}) => {
  const response = await api.post(`${LBL_URL}/seed-defaults`, data);
  return response.data;
};

export const deleteLabelTemplate = async (id) => {
  const response = await api.delete(`${LBL_URL}/${id}`);
  return response.data;
};

// =========================================================================
// Barcode Print Jobs / Print History (/barcode-print-jobs)
// =========================================================================
export const getPrintJobs = async (params = {}) => {
  const response = await api.get(JOBS_URL, { params });
  return response.data;
};

export const getPrintJobStats = async (params = {}) => {
  const response = await api.get(`${JOBS_URL}/stats`, { params });
  return response.data;
};

export const getPrintJobById = async (id) => {
  const response = await api.get(`${JOBS_URL}/${id}`);
  return response.data;
};

export const createPrintJob = async (data) => {
  const response = await api.post(JOBS_URL, data);
  return response.data;
};

export const reprintPrintJob = async (id) => {
  const response = await api.post(`${JOBS_URL}/${id}/reprint`);
  return response.data;
};

export const updatePrintJobStatus = async (id, statusOrPayload) => {
  const payload =
    typeof statusOrPayload === "string"
      ? { status: statusOrPayload }
      : statusOrPayload || {};
  const response = await api.patch(`${JOBS_URL}/${id}/status`, payload);
  return response.data;
};

export const deletePrintJob = async (id) => {
  const response = await api.delete(`${JOBS_URL}/${id}`);
  return response.data;
};

// =========================================================================
// Barcode Settings (/barcode-settings)
// =========================================================================
export const getBarcodeSettings = async (params = {}) => {
  const response = await api.get(SETTINGS_URL, { params });
  return response.data;
};

export const saveBarcodeSettings = async (data) => {
  const response = await api.put(SETTINGS_URL, data);
  return response.data;
};

export const resetBarcodeSettings = async (data = {}) => {
  const response = await api.post(`${SETTINGS_URL}/reset`, data);
  return response.data;
};

// =========================================================================
// Barcode Printers (/barcode-printers)
// =========================================================================
export const getBarcodePrinters = async (params = {}) => {
  const response = await api.get(PRINTERS_URL, { params });
  return response.data;
};

export const syncDiscoveredPrinters = async (data) => {
  const response = await api.post(`${PRINTERS_URL}/sync-discovered`, data);
  return response.data;
};

export const createBarcodePrinter = async (data) => {
  const response = await api.post(PRINTERS_URL, data);
  return response.data;
};

export const updateBarcodePrinter = async (id, data) => {
  const response = await api.put(`${PRINTERS_URL}/${id}`, data);
  return response.data;
};

export const setDefaultBarcodePrinter = async (id) => {
  const response = await api.post(`${PRINTERS_URL}/${id}/set-default`);
  return response.data;
};

export const updateBarcodePrinterStatus = async (id, data) => {
  const response = await api.patch(`${PRINTERS_URL}/${id}/status`, data);
  return response.data;
};

export const deleteBarcodePrinter = async (id) => {
  const response = await api.delete(`${PRINTERS_URL}/${id}`);
  return response.data;
};

export default {
  getBarcodes,
  getMissingVariants,
  previewGeneratedBarcode,
  scanBarcode,
  autoGenerateBarcode,
  createBarcode,
  updateBarcode,
  updateBarcodeStatus,
  setPrimaryBarcode,
  deleteBarcode,
  getBarcodeTemplates,
  getBarcodeTemplateById,
  createBarcodeTemplate,
  updateBarcodeTemplate,
  setDefaultBarcodeTemplate,
  updateBarcodeTemplateStatus,
  seedBarcodeTemplates,
  deleteBarcodeTemplate,
  getLabelTemplates,
  getLabelTemplateById,
  createLabelTemplate,
  updateLabelTemplate,
  setDefaultLabelTemplate,
  updateLabelTemplateStatus,
  seedLabelTemplates,
  deleteLabelTemplate,
  getPrintJobs,
  getPrintJobStats,
  getPrintJobById,
  createPrintJob,
  reprintPrintJob,
  updatePrintJobStatus,
  deletePrintJob,
  getBarcodeSettings,
  saveBarcodeSettings,
  resetBarcodeSettings,
  getBarcodePrinters,
  syncDiscoveredPrinters,
  createBarcodePrinter,
  updateBarcodePrinter,
  setDefaultBarcodePrinter,
  updateBarcodePrinterStatus,
  deleteBarcodePrinter,
};
