import api from "../../../config/api.js";

/**
 * Fetch paginated, filterable, multi-tenant audit logs
 */
export const getAuditLogs = async (params = {}) => {
  const response = await api.get("/audit-logs", { params });
  return response.data;
};

/**
 * Fetch single audit log entry with detailed field-level changes
 */
export const getAuditLogById = async (id) => {
  const response = await api.get(`/audit-logs/${id}`);
  return response.data;
};

/**
 * Fetch chronological change history for a specific entity
 */
export const getEntityAuditHistory = async (entityType, entityId, params = {}) => {
  const response = await api.get(
    `/audit-logs/entity/${encodeURIComponent(entityType)}/${entityId}`,
    { params }
  );
  return response.data;
};

export default {
  getAuditLogs,
  getAuditLogById,
  getEntityAuditHistory,
};
