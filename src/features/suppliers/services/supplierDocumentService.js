import api from "../../../config/api.js";

const BASE_URL = "/supplier-documents";

export const getSupplierDocuments = async (params = {}) => {
  const response = await api.get(BASE_URL, { params });
  return response.data;
};

export const getSupplierDocumentsBySupplierId = async (supplierId, params = {}) => {
  const response = await api.get(`${BASE_URL}/supplier/${supplierId}`, { params });
  return response.data;
};

export const getSupplierDocumentById = async (id) => {
  const response = await api.get(`${BASE_URL}/${id}`);
  return response.data;
};

/**
 * Upload supplier document file via multipart/form-data OR save JSON metadata reference.
 */
export const createSupplierDocument = async ({
  company_id,
  supplier_id,
  document_type,
  document_number = "",
  expiry_date = "",
  file = null,
  file_name = "",
  file_key = "",
  file_url = "",
  mime_type = "",
  file_size = null,
}) => {
  if (file) {
    const fd = new FormData();
    if (company_id) fd.append("company_id", String(company_id));
    fd.append("supplier_id", String(supplier_id));
    fd.append("document_type", String(document_type).toLowerCase());
    if (document_number && String(document_number).trim()) {
      fd.append("document_number", String(document_number).trim());
    }
    if (expiry_date && String(expiry_date).trim()) {
      fd.append("expiry_date", String(expiry_date).trim());
    }
    fd.append("file", file);

    const response = await api.post(BASE_URL, fd, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    return response.data;
  }

  const payload = {
    ...(company_id ? { company_id: Number(company_id) } : {}),
    supplier_id: Number(supplier_id),
    document_type: String(document_type).toLowerCase(),
    document_number:
      document_number && String(document_number).trim()
        ? String(document_number).trim()
        : null,
    expiry_date:
      expiry_date && String(expiry_date).trim() ? String(expiry_date).trim() : null,
    file_name: String(file_name || "").trim(),
    file_key: String(file_key || file_url || file_name || "external-ref").trim(),
    file_url: file_url && String(file_url).trim() ? String(file_url).trim() : null,
    mime_type: mime_type && String(mime_type).trim() ? String(mime_type).trim() : null,
    file_size: file_size !== null && file_size !== "" ? Number(file_size) : null,
  };

  const response = await api.post(BASE_URL, payload);
  return response.data;
};

export const updateSupplierDocument = async (id, data) => {
  const response = await api.put(`${BASE_URL}/${id}`, data);
  return response.data;
};

export const deleteSupplierDocument = async (id) => {
  const response = await api.delete(`${BASE_URL}/${id}`);
  return response.data;
};

export default {
  getSupplierDocuments,
  getSupplierDocumentsBySupplierId,
  getSupplierDocumentById,
  createSupplierDocument,
  updateSupplierDocument,
  deleteSupplierDocument,
};

