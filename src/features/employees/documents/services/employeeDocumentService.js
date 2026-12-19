import api from "../../../../config/api.js";

const BASE_URL = "/employee-documents";

export const getEmployeeDocumentTypes = async () => {
  const response = await api.get(`${BASE_URL}/types`);
  return response.data;
};

export const getEmployeeDocuments = async (params = {}) => {
  const response = await api.get(BASE_URL, { params });
  return response.data;
};

export const getAllEmployeeDocuments = async (params = {}) => {
  const response = await api.get(`${BASE_URL}/all`, { params });
  return response.data;
};

export const getEmployeeDocumentsByEmployee = async (employeeId, params = {}) => {
  const response = await api.get(`${BASE_URL}/employee/${employeeId}`, { params });
  return response.data;
};

export const getEmployeeDocumentById = async (id, params = {}) => {
  const response = await api.get(`${BASE_URL}/${id}`, { params });
  return response.data;
};

export const createEmployeeDocument = async ({
  company_id,
  employee_id,
  document_type,
  document_number = "",
  issue_date = "",
  expiry_date = "",
  remarks = "",
  file = null,
  file_name = "",
  file_key = "",
  file_url = "",
  mime_type = "",
  file_size_bytes = null,
}) => {
  if (file instanceof File) {
    const fd = new FormData();
    if (company_id) fd.append("company_id", String(company_id));
    fd.append("employee_id", String(employee_id));
    fd.append("document_type", String(document_type).trim().toLowerCase());
    if (document_number && String(document_number).trim()) {
      fd.append("document_number", String(document_number).trim());
    }
    if (issue_date && String(issue_date).trim()) {
      fd.append("issue_date", String(issue_date).trim());
    }
    if (expiry_date && String(expiry_date).trim()) {
      fd.append("expiry_date", String(expiry_date).trim());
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
    employee_id: Number(employee_id),
    document_type: String(document_type).trim().toLowerCase(),
    document_number: document_number && String(document_number).trim() ? String(document_number).trim() : null,
    file_name: String(file_name || "").trim(),
    file_key: String(file_key || file_url || file_name || "external-ref").trim(),
    file_url: file_url && String(file_url).trim() ? String(file_url).trim() : null,
    mime_type: mime_type && String(mime_type).trim() ? String(mime_type).trim() : null,
    file_size_bytes:
      file_size_bytes !== null && file_size_bytes !== undefined && file_size_bytes !== ""
        ? Number(file_size_bytes)
        : null,
    issue_date: issue_date && String(issue_date).trim() ? String(issue_date).trim() : null,
    expiry_date: expiry_date && String(expiry_date).trim() ? String(expiry_date).trim() : null,
    remarks: remarks && String(remarks).trim() ? String(remarks).trim() : null,
  };

  const response = await api.post(BASE_URL, payload);
  return response.data;
};

export const updateEmployeeDocument = async (id, data = {}, file = null) => {
  if (file instanceof File) {
    const fd = new FormData();
    if (data.company_id) fd.append("company_id", String(data.company_id));
    if (data.employee_id) fd.append("employee_id", String(data.employee_id));
    if (data.document_type) fd.append("document_type", String(data.document_type).trim().toLowerCase());
    if (data.document_number) fd.append("document_number", String(data.document_number).trim());
    if (data.issue_date) fd.append("issue_date", String(data.issue_date).trim());
    if (data.expiry_date) fd.append("expiry_date", String(data.expiry_date).trim());
    if (data.remarks) fd.append("remarks", String(data.remarks).trim());
    fd.append("file", file);

    const response = await api.put(`${BASE_URL}/${id}`, fd, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    return response.data;
  }

  const response = await api.put(`${BASE_URL}/${id}`, data);
  return response.data;
};

export const verifyEmployeeDocument = async (id, payload = {}) => {
  const response = await api.patch(`${BASE_URL}/${id}/verify`, payload);
  return response.data;
};

export const deleteEmployeeDocument = async (id) => {
  const response = await api.delete(`${BASE_URL}/${id}`);
  return response.data;
};

export default {
  getEmployeeDocumentTypes,
  getEmployeeDocuments,
  getAllEmployeeDocuments,
  getEmployeeDocumentsByEmployee,
  getEmployeeDocumentById,
  createEmployeeDocument,
  updateEmployeeDocument,
  verifyEmployeeDocument,
  deleteEmployeeDocument,
};
