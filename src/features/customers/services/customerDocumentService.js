import api from "../../../config/api.js";

const BASE_URL = "/customer-documents";

export const getCustomerDocuments = async (params = {}) => {
  const response = await api.get(BASE_URL, { params });
  return response.data;
};

export const getCustomerDocumentsByCustomerId = async (customerId, params = {}) => {
  const response = await api.get(`${BASE_URL}/customer/${customerId}`, { params });
  return response.data;
};

export const getCustomerDocumentById = async (id) => {
  const response = await api.get(`${BASE_URL}/${id}`);
  return response.data;
};

/**
 * Create/upload customer document.
 * Supports multipart/form-data when `file` is supplied (identity fields appended first for multer),
 * or JSON storage metadata reference when referencing external URLs/keys.
 */
export const createCustomerDocument = async ({
  company_id,
  customer_id,
  document_type,
  document_number = "",
  remarks = "",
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
    fd.append("customer_id", String(customer_id));
    fd.append("document_type", String(document_type).toUpperCase());
    if (document_number && String(document_number).trim()) {
      fd.append("document_number", String(document_number).trim());
    }
    if (remarks && String(remarks).trim()) {
      fd.append("remarks", String(remarks).trim());
    }
    fd.append("file", file);

    const response = await api.post(BASE_URL, fd, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    return response.data;
  }

  const payload = {
    ...(company_id ? { company_id: Number(company_id) } : {}),
    customer_id: Number(customer_id),
    document_type: String(document_type).toUpperCase(),
    document_number: document_number && String(document_number).trim() ? String(document_number).trim() : null,
    file_name: String(file_name || "").trim(),
    file_key: String(file_key || file_url || file_name || "external-ref").trim(),
    file_url: file_url && String(file_url).trim() ? String(file_url).trim() : null,
    mime_type: mime_type && String(mime_type).trim() ? String(mime_type).trim() : null,
    file_size: file_size !== null && file_size !== "" ? Number(file_size) : null,
    remarks: remarks && String(remarks).trim() ? String(remarks).trim() : null,
  };

  const response = await api.post(BASE_URL, payload);
  return response.data;
};

export const updateCustomerDocument = async (id, data) => {
  const response = await api.put(`${BASE_URL}/${id}`, data);
  return response.data;
};

export const deleteCustomerDocument = async (id) => {
  const response = await api.delete(`${BASE_URL}/${id}`);
  return response.data;
};

export default {
  getCustomerDocuments,
  getCustomerDocumentsByCustomerId,
  getCustomerDocumentById,
  createCustomerDocument,
  updateCustomerDocument,
  deleteCustomerDocument,
};

