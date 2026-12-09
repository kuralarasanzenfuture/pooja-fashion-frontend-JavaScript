import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "../../../query/queryKeys.js";
import * as groupService from "../services/customerGroupService.js";

export const useCustomerGroups = (params = {}, options = {}) =>
  useQuery({
    queryKey: queryKeys.customerGroups.list(params),
    queryFn: () => groupService.getCustomerGroups(params),
    placeholderData: (prev) => prev,
    enabled: options.enabled !== false,
    ...options,
  });

export const useAllCustomerGroups = (params = {}, options = {}) =>
  useQuery({
    queryKey: queryKeys.customerGroups.allList(params),
    queryFn: () => groupService.getAllCustomerGroups(params),
    enabled: options.enabled !== false,
    ...options,
  });

export const useCustomerGroupsByCompany = (companyId, params = {}, options = {}) =>
  useQuery({
    queryKey: queryKeys.customerGroups.byCompany(companyId, params),
    queryFn: () => groupService.getCustomerGroupsByCompanyId(companyId, params),
    enabled: Boolean(companyId) && options.enabled !== false,
    ...options,
  });

export const useCustomerGroupStats = (params = {}, options = {}) =>
  useQuery({
    queryKey: queryKeys.customerGroups.stats(params),
    queryFn: () => groupService.getCustomerGroupStats(params),
    enabled: options.enabled !== false,
    ...options,
  });

export const useCustomerGroup = (id, options = {}) =>
  useQuery({
    queryKey: queryKeys.customerGroups.detail(id),
    queryFn: () => groupService.getCustomerGroupById(id),
    enabled: Boolean(id) && options.enabled !== false,
    ...options,
  });

export const useCreateCustomerGroup = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data) => groupService.createCustomerGroup(data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.customerGroups.all });
    },
  });
};

export const useSeedDefaultCustomerGroups = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data) => groupService.seedDefaultCustomerGroups(data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.customerGroups.all });
    },
  });
};

export const useUpdateCustomerGroup = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }) => groupService.updateCustomerGroup(id, data),
    onSuccess: (_, variables) => {
      qc.invalidateQueries({ queryKey: queryKeys.customerGroups.all });
      qc.invalidateQueries({ queryKey: queryKeys.customerGroups.detail(variables.id) });
      qc.invalidateQueries({ queryKey: queryKeys.customers.all });
    },
  });
};

export const useUpdateCustomerGroupStatus = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, is_active }) => groupService.updateCustomerGroupStatus(id, is_active),
    onSuccess: (_, variables) => {
      qc.invalidateQueries({ queryKey: queryKeys.customerGroups.all });
      qc.invalidateQueries({ queryKey: queryKeys.customerGroups.detail(variables.id) });
    },
  });
};

export const useDeleteCustomerGroup = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id) => groupService.deleteCustomerGroup(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.customerGroups.all });
    },
  });
};

