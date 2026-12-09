import api from "../../../config/api.js";

export const getBranchesByCompany = async (companyId) => {
  if (!companyId) return { data: [] };
  const response = await api.get(`/branches/company/${companyId}`);
  return response.data;
};

export const getBranches = async (params = {}) => {
  const response = await api.get("/branches", { params });
  return response.data;
};

export default {
  getBranchesByCompany,
  getBranches,
};

