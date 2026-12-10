import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "../../../query/queryKeys.js";
import * as groupService from "../services/supplierGroupService.js";

export const useSupplierGroups = (params = {}, options = {}) =>
  useQuery({
    queryKey: queryKeys.supplierGroups.list(params),
    queryFn: () => groupService.getSupplierGroups(params),
    placeholderData: (prev) => prev,
    enabled: options.enabled !== false,
    ...options,
  });

export const useAllSupplierGroups = (params = {}, options = {}) =>
  useQuery({
    queryKey: queryKeys.supplierGroups.allList(params),
    queryFn: () => groupService.getAllSupplierGroups(params),
    enabled: options.enabled !== false,
    ...options,
  });

export const useSupplierGroupStats = (params = {}, options = {}) =>
  useQuery({
    queryKey: queryKeys.supplierGroups.stats(params),
    queryFn: () => groupService.getSupplierGroupStats(params),
    enabled: options.enabled !== false,
    ...options,
  });

export const useCreateSupplierGroup = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data) => groupService.createSupplierGroup(data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.supplierGroups.all });
    },
  });
};

export const useUpdateSupplierGroup = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }) => groupService.updateSupplierGroup(id, data),
    onSuccess: (_, variables) => {
      qc.invalidateQueries({ queryKey: queryKeys.supplierGroups.all });
      qc.invalidateQueries({ queryKey: queryKeys.supplierGroups.detail(variables.id) });
      qc.invalidateQueries({ queryKey: queryKeys.suppliers.all });
    },
  });
};

export const useUpdateSupplierGroupStatus = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, is_active }) => groupService.updateSupplierGroupStatus(id, is_active),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.supplierGroups.all });
    },
  });
};

export const useSeedDefaultSupplierGroups = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data = {}) => groupService.seedDefaultSupplierGroups(data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.supplierGroups.all });
    },
  });
};

export const useDeleteSupplierGroup = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id) => groupService.deleteSupplierGroup(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.supplierGroups.all });
    },
  });
};

