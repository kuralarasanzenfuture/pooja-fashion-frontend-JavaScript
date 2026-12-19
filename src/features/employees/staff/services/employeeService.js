import api from "../../../../config/api.js";

const BASE_URL = "/employees";
const ARRAY_KEYS = new Set(["branch_assignments", "emergency_contacts", "bank_accounts"]);

function buildEmployeeFormData(payload = {}, photoFile = null) {
  const fd = new FormData();

  if (payload.company_id !== undefined && payload.company_id !== null && payload.company_id !== "") {
    fd.append("company_id", String(payload.company_id));
  }
  if (payload.employee_code) {
    fd.append("employee_code", String(payload.employee_code));
  }
  if (payload.first_name) {
    fd.append("first_name", String(payload.first_name));
  }

  Object.entries(payload).forEach(([key, value]) => {
    if (key === "company_id" || key === "employee_code" || key === "first_name") return;
    if (value === undefined || value === null || value === "") return;

    if (ARRAY_KEYS.has(key)) {
      if (Array.isArray(value) && value.length > 0) {
        fd.append(key, JSON.stringify(value));
      }
      return;
    }

    if (typeof value === "boolean") {
      fd.append(key, value ? "true" : "false");
      return;
    }

    fd.append(key, String(value));
  });

  if (photoFile) {
    fd.append("photo", photoFile);
  }

  return fd;
}

export const getEmployees = async (params = {}) => {
  const response = await api.get(BASE_URL, { params });
  return response.data;
};

export const getAllEmployees = async (params = {}) => {
  const response = await api.get(`${BASE_URL}/all`, { params });
  return response.data;
};

export const getEmployeeStats = async (params = {}) => {
  const response = await api.get(`${BASE_URL}/stats`, { params });
  return response.data;
};

export const checkEmployeeCode = async (params = {}) => {
  const response = await api.get(`${BASE_URL}/check-code`, { params });
  return response.data;
};

export const getEmployeeByCode = async (companyId, employeeCode) => {
  const response = await api.get(
    `${BASE_URL}/code/${encodeURIComponent(companyId)}/${encodeURIComponent(employeeCode)}`
  );
  return response.data;
};

export const getEmployeeById = async (id) => {
  const response = await api.get(`${BASE_URL}/${id}`);
  return response.data;
};

export const getEmployeeSummary = async (id, params = {}) => {
  const response = await api.get(`${BASE_URL}/${id}/summary`, { params });
  return response.data;
};

export const createEmployee = async (data = {}, photoFile = null) => {
  if (photoFile instanceof File) {
    const fd = buildEmployeeFormData(data, photoFile);
    const response = await api.post(BASE_URL, fd, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    return response.data;
  }

  const response = await api.post(BASE_URL, data);
  return response.data;
};

export const updateEmployee = async (id, data = {}) => {
  const response = await api.put(`${BASE_URL}/${id}`, data);
  return response.data;
};

export const uploadEmployeePhoto = async (id, photoFile, companyId = null) => {
  const fd = new FormData();
  if (companyId) fd.append("company_id", String(companyId));
  fd.append("photo", photoFile);

  const response = await api.post(`${BASE_URL}/${id}/photo`, fd, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return response.data;
};

export const deleteEmployeePhoto = async (id) => {
  const response = await api.delete(`${BASE_URL}/${id}/photo`);
  return response.data;
};

export const updateEmployeeStatus = async (id, payload = {}) => {
  const response = await api.patch(`${BASE_URL}/${id}/status`, payload);
  return response.data;
};

export const deleteEmployee = async (id) => {
  const response = await api.delete(`${BASE_URL}/${id}`);
  return response.data;
};

export default {
  getEmployees,
  getAllEmployees,
  getEmployeeStats,
  checkEmployeeCode,
  getEmployeeByCode,
  getEmployeeById,
  getEmployeeSummary,
  createEmployee,
  updateEmployee,
  uploadEmployeePhoto,
  deleteEmployeePhoto,
  updateEmployeeStatus,
  deleteEmployee,
};
