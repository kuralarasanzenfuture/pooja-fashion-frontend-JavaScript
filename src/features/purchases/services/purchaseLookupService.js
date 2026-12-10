import api from "../../../config/api.js";

export const getBranches = async (params = {}) => {
  const response = await api.get("/branches", { params });
  return response.data;
};

export const getBranchesByCompanyId = async (companyId) => {
  const response = await api.get(`/branches/company/${companyId}`);
  return response.data;
};

export const getAllStockLocations = async (params = {}) => {
  const response = await api.get("/stock-locations/all", { params });
  return response.data;
};

export const getStockLocationsByBranch = async (branchId) => {
  const response = await api.get(`/stock-locations/branch/${branchId}`);
  return response.data;
};
