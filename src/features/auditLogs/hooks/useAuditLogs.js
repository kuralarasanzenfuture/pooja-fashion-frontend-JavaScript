import { useQuery } from "@tanstack/react-query";
import { queryKeys } from "../../../query/queryKeys.js";
import {
  getAuditLogs,
  getAuditLogById,
  getEntityAuditHistory,
} from "../services/auditLogService.js";

export const useAuditLogs = (params = {}, options = {}) =>
  useQuery({
    queryKey: queryKeys.auditLogs.list(params),
    queryFn: () => getAuditLogs(params),
    staleTime: 0,
    refetchOnMount: "always",
    refetchOnWindowFocus: true,
    placeholderData: (prev) => prev,
    ...options,
  });

export const useAuditLogDetail = (id, options = {}) =>
  useQuery({
    queryKey: queryKeys.auditLogs.detail(id),
    queryFn: () => getAuditLogById(id),
    enabled: Boolean(id) && options.enabled !== false,
    staleTime: 0,
    refetchOnMount: "always",
    ...options,
  });

export const useEntityAuditHistory = (entityType, entityId, params = {}, options = {}) =>
  useQuery({
    queryKey: queryKeys.auditLogs.entity(entityType, entityId, params),
    queryFn: () => getEntityAuditHistory(entityType, entityId, params),
    enabled: Boolean(entityType && entityId) && options.enabled !== false,
    staleTime: 0,
    refetchOnMount: "always",
    ...options,
  });
