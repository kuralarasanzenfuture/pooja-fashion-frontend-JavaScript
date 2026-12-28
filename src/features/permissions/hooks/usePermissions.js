import { useCallback, useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "../../../query/queryKeys.js";
import * as permissionService from "../services/permissionService.js";
import { extractEffectivePermissionsResponse } from "../utils/permissionHelper.js";

// ==========================================
// 1. System Modules Hooks
// ==========================================
export function useModules(params = {}, options = {}) {
  return useQuery({
    queryKey: queryKeys.modules.list(params),
    queryFn: () => permissionService.getModules(params),
    ...options,
  });
}

export function useAllModules(params = {}, options = {}) {
  return useQuery({
    queryKey: queryKeys.modules.allList(params),
    queryFn: () => permissionService.getAllModules(params),
    staleTime: 60 * 1000,
    ...options,
  });
}

export function useModuleTree(params = {}, options = {}) {
  return useQuery({
    queryKey: queryKeys.modules.tree(params),
    queryFn: () => permissionService.getModuleTree(params),
    staleTime: 30 * 1000,
    ...options,
  });
}

export function useModuleStats(options = {}) {
  return useQuery({
    queryKey: queryKeys.modules.stats,
    queryFn: () => permissionService.getModuleStats(),
    staleTime: 30 * 1000,
    ...options,
  });
}

export function useSeedDefaultModules() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => permissionService.seedDefaultModules(),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.modules.all });
      qc.invalidateQueries({ queryKey: queryKeys.moduleActions.all });
      qc.invalidateQueries({ queryKey: queryKeys.rolePermissions.all });
      qc.invalidateQueries({ queryKey: queryKeys.userPermissions.all });
      qc.invalidateQueries({ queryKey: ["permissions"] });
    },
  });
}

export function useCreateModule() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data) => permissionService.createModule(data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.modules.all });
      qc.invalidateQueries({ queryKey: queryKeys.rolePermissions.all });
      qc.invalidateQueries({ queryKey: queryKeys.userPermissions.all });
    },
  });
}

export function useUpdateModule() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }) => permissionService.updateModule(id, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.modules.all });
      qc.invalidateQueries({ queryKey: queryKeys.moduleActions.all });
      qc.invalidateQueries({ queryKey: queryKeys.rolePermissions.all });
      qc.invalidateQueries({ queryKey: queryKeys.userPermissions.all });
    },
  });
}

export function useUpdateModuleStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, isActive }) => permissionService.updateModuleStatus(id, isActive),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.modules.all });
      qc.invalidateQueries({ queryKey: queryKeys.rolePermissions.all });
      qc.invalidateQueries({ queryKey: queryKeys.userPermissions.all });
      qc.invalidateQueries({ queryKey: ["permissions"] });
    },
  });
}

export function useDeleteModule() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id) => permissionService.deleteModule(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.modules.all });
      qc.invalidateQueries({ queryKey: queryKeys.rolePermissions.all });
    },
  });
}

// ==========================================
// 2. Module Actions Hooks
// ==========================================
export function useModuleActions(params = {}, options = {}) {
  return useQuery({
    queryKey: queryKeys.moduleActions.list(params),
    queryFn: () => permissionService.getModuleActions(params),
    ...options,
  });
}

export function useModuleActionStats(options = {}) {
  return useQuery({
    queryKey: queryKeys.moduleActions.stats,
    queryFn: () => permissionService.getModuleActionStats(),
    staleTime: 30 * 1000,
    ...options,
  });
}

export function useModuleActionsByModule(moduleId, options = {}) {
  return useQuery({
    queryKey: queryKeys.moduleActions.byModule(moduleId),
    queryFn: () => permissionService.getModuleActionsByModule(moduleId),
    enabled: Boolean(moduleId) && (options.enabled ?? true),
    ...options,
  });
}

export function useCreateModuleAction() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data) => permissionService.createModuleAction(data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.moduleActions.all });
      qc.invalidateQueries({ queryKey: queryKeys.modules.all });
      qc.invalidateQueries({ queryKey: queryKeys.rolePermissions.all });
      qc.invalidateQueries({ queryKey: queryKeys.userPermissions.all });
    },
  });
}

export function useBulkUpsertModuleActions() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data) => permissionService.bulkUpsertModuleActions(data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.moduleActions.all });
      qc.invalidateQueries({ queryKey: queryKeys.modules.all });
      qc.invalidateQueries({ queryKey: queryKeys.rolePermissions.all });
      qc.invalidateQueries({ queryKey: queryKeys.userPermissions.all });
    },
  });
}

export function useUpdateModuleAction() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }) => permissionService.updateModuleAction(id, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.moduleActions.all });
      qc.invalidateQueries({ queryKey: queryKeys.modules.all });
      qc.invalidateQueries({ queryKey: queryKeys.rolePermissions.all });
      qc.invalidateQueries({ queryKey: queryKeys.userPermissions.all });
    },
  });
}

export function useUpdateModuleActionStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, isActive }) => permissionService.updateModuleActionStatus(id, isActive),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.moduleActions.all });
      qc.invalidateQueries({ queryKey: queryKeys.modules.all });
      qc.invalidateQueries({ queryKey: queryKeys.rolePermissions.all });
      qc.invalidateQueries({ queryKey: queryKeys.userPermissions.all });
      qc.invalidateQueries({ queryKey: ["permissions"] });
    },
  });
}

export function useDeleteModuleAction() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id) => permissionService.deleteModuleAction(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.moduleActions.all });
      qc.invalidateQueries({ queryKey: queryKeys.modules.all });
      qc.invalidateQueries({ queryKey: queryKeys.rolePermissions.all });
    },
  });
}

// ==========================================
// 3. Role Permissions Hooks
// ==========================================
export function useRolePermissionStats(params = {}, options = {}) {
  return useQuery({
    queryKey: queryKeys.rolePermissions.stats(params),
    queryFn: () => permissionService.getRolePermissionStats(params),
    staleTime: 30 * 1000,
    ...options,
  });
}

export function useRolePermissionsTree(roleId, params = {}, options = {}) {
  return useQuery({
    queryKey: queryKeys.rolePermissions.tree(roleId, params),
    queryFn: () => permissionService.getRolePermissionsTree(roleId, params),
    enabled: Boolean(roleId) && (options.enabled ?? true),
    ...options,
  });
}

export function useBulkUpsertRolePermissions() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data) => permissionService.bulkUpsertRolePermissions(data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.rolePermissions.all });
      qc.invalidateQueries({ queryKey: queryKeys.userPermissions.all });
      qc.invalidateQueries({ queryKey: ["permissions"] });
    },
  });
}

export function useSetSingleRolePermission() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ roleId, actionId, isAllowed }) =>
      permissionService.setSingleRolePermission(roleId, actionId, isAllowed),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.rolePermissions.all });
      qc.invalidateQueries({ queryKey: queryKeys.userPermissions.all });
      qc.invalidateQueries({ queryKey: ["permissions"] });
    },
  });
}

export function useCopyRolePermissions() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data) => permissionService.copyRolePermissions(data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.rolePermissions.all });
      qc.invalidateQueries({ queryKey: queryKeys.userPermissions.all });
      qc.invalidateQueries({ queryKey: ["permissions"] });
    },
  });
}

export function useApplyRolePreset() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ roleId, presetCode }) =>
      permissionService.applyRolePreset(roleId, presetCode),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.rolePermissions.all });
      qc.invalidateQueries({ queryKey: queryKeys.userPermissions.all });
      qc.invalidateQueries({ queryKey: ["permissions"] });
    },
  });
}

// ==========================================
// 4. User Permissions & Self Access Hooks
// ==========================================
export function useMyPermissions(params = {}, options = {}) {
  return useQuery({
    queryKey: queryKeys.permissions.me(params),
    queryFn: () => permissionService.getMyPermissions(params),
    staleTime: 60 * 1000,
    ...options,
  });
}

export function useMyPermissionsTree(params = {}, options = {}) {
  return useQuery({
    queryKey: queryKeys.permissions.myTree(params),
    queryFn: () => permissionService.getMyPermissionsTree(params),
    staleTime: 60 * 1000,
    ...options,
  });
}

export function useUserPermissionStats(params = {}, options = {}) {
  return useQuery({
    queryKey: queryKeys.userPermissions.stats(params),
    queryFn: () => permissionService.getUserPermissionStats(params),
    staleTime: 30 * 1000,
    ...options,
  });
}

export function useUserPermissionsTree(userId, params = {}, options = {}) {
  return useQuery({
    queryKey: queryKeys.userPermissions.tree(userId, params),
    queryFn: () => permissionService.getUserPermissionsTree(userId, params),
    enabled: Boolean(userId) && (options.enabled ?? true),
    ...options,
  });
}

export function useUserPermissionsFlat(userId, params = {}, options = {}) {
  return useQuery({
    queryKey: queryKeys.userPermissions.flat(userId, params),
    queryFn: () => permissionService.getUserPermissions(userId, params),
    enabled: Boolean(userId) && (options.enabled ?? true),
    ...options,
  });
}

export function useBulkUpsertUserPermissions() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data) => permissionService.bulkUpsertUserPermissions(data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.userPermissions.all });
      qc.invalidateQueries({ queryKey: ["permissions"] });
    },
  });
}

export function useSetSingleUserPermission() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ userId, actionId, data }) =>
      permissionService.setSingleUserPermission(userId, actionId, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.userPermissions.all });
      qc.invalidateQueries({ queryKey: ["permissions"] });
    },
  });
}

export function useResetUserPermissionOverrides() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ userId, params }) =>
      permissionService.resetUserPermissionOverrides(userId, params),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.userPermissions.all });
      qc.invalidateQueries({ queryKey: ["permissions"] });
    },
  });
}

/**
 * Convenience permission checker hook for any component in the app.
 */
export function usePermissionChecker(params = {}, options = {}) {
  const { data: resp, ...rest } = useMyPermissions(params, options);
  const payload = useMemo(() => extractEffectivePermissionsResponse(resp), [resp]);

  const isAdminBypass = Boolean(payload?.user?.is_admin_bypass);
  const permissionsMap = payload.permissions_map;
  const allowedCodes = useMemo(() => new Set(payload.allowed_codes || []), [payload.allowed_codes]);

  const can = useCallback(
    (moduleCode, actionCode = "VIEW") => {
      if (isAdminBypass) return true;
      const mod = String(moduleCode || "").toUpperCase();
      const act = String(actionCode || "").toUpperCase();
      return Boolean(permissionsMap?.[mod]?.[act] ?? allowedCodes.has(`${mod}:${act}`));
    },
    [isAdminBypass, permissionsMap, allowedCodes]
  );

  return {
    can,
    isAdminBypass,
    permissionsMap,
    allowedCodes,
    user: payload?.user || null,
    ...rest,
  };
}
