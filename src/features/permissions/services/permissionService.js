import api from "../../../config/api.js";

/**
 * Permissions & Access Control API Service
 * Maps 1:1 to backend /api/modules, /api/module-actions, /api/role-permissions,
 * /api/user-permissions, and /api/permissions routes.
 */

// ==========================================
// 1. System Modules (/modules)
// ==========================================
export const getModules = async (params = {}) => {
  const response = await api.get("/modules", { params });
  return response.data;
};

export const getAllModules = async (params = {}) => {
  const response = await api.get("/modules/all", { params });
  return response.data;
};

export const getModuleTree = async (params = {}) => {
  const response = await api.get("/modules/tree", { params });
  return response.data;
};

export const getModuleStats = async () => {
  const response = await api.get("/modules/stats");
  return response.data;
};

export const checkModuleCode = async (params = {}) => {
  const response = await api.get("/modules/check-code", { params });
  return response.data;
};

export const seedDefaultModules = async () => {
  const response = await api.post("/modules/seed-defaults");
  return response.data;
};

export const getModuleById = async (id) => {
  const response = await api.get(`/modules/${id}`);
  return response.data;
};

export const createModule = async (data) => {
  const response = await api.post("/modules", data);
  return response.data;
};

export const updateModule = async (id, data) => {
  const response = await api.put(`/modules/${id}`, data);
  return response.data;
};

export const updateModuleStatus = async (id, isActive) => {
  const response = await api.patch(`/modules/${id}/status`, { is_active: Boolean(isActive) });
  return response.data;
};

export const deleteModule = async (id) => {
  const response = await api.delete(`/modules/${id}`);
  return response.data;
};

// ==========================================
// 2. Module Actions (/module-actions)
// ==========================================
export const getModuleActions = async (params = {}) => {
  const response = await api.get("/module-actions", { params });
  return response.data;
};

export const getAllModuleActions = async (params = {}) => {
  const response = await api.get("/module-actions/all", { params });
  return response.data;
};

export const getModuleActionsTree = async (params = {}) => {
  const response = await api.get("/module-actions/tree", { params });
  return response.data;
};

export const getModuleActionsFlat = async (params = {}) => {
  const response = await api.get("/module-actions/flat", { params });
  return response.data;
};

export const getModuleActionStats = async () => {
  const response = await api.get("/module-actions/stats");
  return response.data;
};

export const getModuleActionsByModule = async (moduleId) => {
  const response = await api.get(`/module-actions/module/${moduleId}`);
  return response.data;
};

export const getModuleActionById = async (id) => {
  const response = await api.get(`/module-actions/${id}`);
  return response.data;
};

export const createModuleAction = async (data) => {
  const response = await api.post("/module-actions", data);
  return response.data;
};

export const bulkUpsertModuleActions = async (data) => {
  const response = await api.post("/module-actions/bulk", data);
  return response.data;
};

export const updateModuleAction = async (id, data) => {
  const response = await api.put(`/module-actions/${id}`, data);
  return response.data;
};

export const updateModuleActionStatus = async (id, isActive) => {
  const response = await api.patch(`/module-actions/${id}/status`, {
    is_active: Boolean(isActive),
  });
  return response.data;
};

export const deleteModuleAction = async (id) => {
  const response = await api.delete(`/module-actions/${id}`);
  return response.data;
};

// ==========================================
// 3. Role Permissions (/role-permissions)
// ==========================================
export const getRolePermissionStats = async (params = {}) => {
  const response = await api.get("/role-permissions/stats", { params });
  return response.data;
};

export const getRolePermissionsTree = async (roleId, params = {}) => {
  const response = await api.get(`/role-permissions/role/${roleId}/tree`, { params });
  return response.data;
};

export const getRolePermissions = async (roleId, params = {}) => {
  const response = await api.get(`/role-permissions/role/${roleId}`, { params });
  return response.data;
};

export const bulkUpsertRolePermissions = async (data) => {
  const response = await api.post("/role-permissions/bulk", data);
  return response.data;
};

export const copyRolePermissions = async (data) => {
  const response = await api.post("/role-permissions/copy", data);
  return response.data;
};

export const applyRolePreset = async (roleId, presetCode) => {
  const response = await api.post(`/role-permissions/role/${roleId}/apply-preset`, {
    preset_code: presetCode || undefined,
  });
  return response.data;
};

export const setSingleRolePermission = async (roleId, actionId, isAllowed) => {
  const response = await api.put(`/role-permissions/role/${roleId}/action/${actionId}`, {
    is_allowed: Boolean(isAllowed),
  });
  return response.data;
};

export const deleteSingleRolePermission = async (roleId, actionId) => {
  const response = await api.delete(`/role-permissions/role/${roleId}/action/${actionId}`);
  return response.data;
};

// ==========================================
// 4. User Permissions & Self Access
// ==========================================
export const getMyPermissions = async (params = {}) => {
  const response = await api.get("/permissions/me", { params });
  return response.data;
};

export const getMyPermissionsTree = async (params = {}) => {
  const response = await api.get("/permissions/me/tree", { params });
  return response.data;
};

export const getUserPermissionStats = async (params = {}) => {
  const response = await api.get("/user-permissions/stats", { params });
  return response.data;
};

export const getUserPermissionsTree = async (userId, params = {}) => {
  const response = await api.get(`/user-permissions/user/${userId}/tree`, { params });
  return response.data;
};

export const getUserPermissions = async (userId, params = {}) => {
  const response = await api.get(`/user-permissions/user/${userId}`, { params });
  return response.data;
};

export const bulkUpsertUserPermissions = async (data) => {
  const response = await api.post("/user-permissions/bulk", data);
  return response.data;
};

export const setSingleUserPermission = async (userId, actionId, data) => {
  const response = await api.put(`/user-permissions/user/${userId}/action/${actionId}`, data);
  return response.data;
};

export const deleteSingleUserPermission = async (userId, actionId, params = {}) => {
  const response = await api.delete(`/user-permissions/user/${userId}/action/${actionId}`, {
    params,
  });
  return response.data;
};

export const resetUserPermissionOverrides = async (userId, params = {}) => {
  const response = await api.delete(`/user-permissions/user/${userId}/overrides`, {
    params,
  });
  return response.data;
};
