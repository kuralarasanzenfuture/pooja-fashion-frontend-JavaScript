import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "../../../query/queryKeys.js";
import * as supplierService from "../services/supplierService.js";

export const useSuppliers = (params = {}, options = {}) =>
  useQuery({
    queryKey: queryKeys.suppliers.list(params),
    queryFn: () => supplierService.getSuppliers(params),
    placeholderData: (prev) => prev,
    enabled: options.enabled !== false,
    ...options,
  });

export const useAllSuppliers = (params = {}, options = {}) =>
  useQuery({
    queryKey: queryKeys.suppliers.allList(params),
    queryFn: () => supplierService.getAllSuppliers(params),
    enabled: options.enabled !== false,
    ...options,
  });

export const useSuppliersByCompany = (companyId, params = {}, options = {}) =>
  useQuery({
    queryKey: queryKeys.suppliers.byCompany(companyId, params),
    queryFn: () => supplierService.getSuppliersByCompanyId(companyId, params),
    enabled: Boolean(companyId) && options.enabled !== false,
    ...options,
  });

export const useSupplierStats = (params = {}, options = {}) =>
  useQuery({
    queryKey: queryKeys.suppliers.stats(params),
    queryFn: () => supplierService.getSupplierStats(params),
    enabled: options.enabled !== false,
    ...options,
  });

export const useSupplier = (id, options = {}) =>
  useQuery({
    queryKey: queryKeys.suppliers.detail(id),
    queryFn: () => supplierService.getSupplierById(id),
    enabled: Boolean(id) && options.enabled !== false,
    ...options,
  });

export const useSupplierSummary = (id, options = {}) =>
  useQuery({
    queryKey: queryKeys.suppliers.summary(id),
    queryFn: () => supplierService.getSupplierSummaryById(id),
    enabled: Boolean(id) && options.enabled !== false,
    ...options,
  });

export const useCreateSupplier = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data) => supplierService.createSupplier(data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.suppliers.all });
      qc.invalidateQueries({ queryKey: queryKeys.supplierGroups.all });
      qc.invalidateQueries({ queryKey: queryKeys.supplierTransactions.all });
    },
  });
};

export const useUpdateSupplier = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }) => supplierService.updateSupplier(id, data),
    onSuccess: (_, variables) => {
      qc.invalidateQueries({ queryKey: queryKeys.suppliers.all });
      qc.invalidateQueries({ queryKey: queryKeys.suppliers.detail(variables.id) });
      qc.invalidateQueries({ queryKey: queryKeys.suppliers.summary(variables.id) });
    },
  });
};

export const useUpdateSupplierStatus = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, status }) => supplierService.updateSupplierStatus(id, status),
    onSuccess: (_, variables) => {
      qc.invalidateQueries({ queryKey: queryKeys.suppliers.all });
      qc.invalidateQueries({ queryKey: queryKeys.suppliers.detail(variables.id) });
      qc.invalidateQueries({ queryKey: queryKeys.suppliers.summary(variables.id) });
    },
  });
};

export const useDeleteSupplier = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id) => supplierService.deleteSupplier(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.suppliers.all });
      qc.invalidateQueries({ queryKey: queryKeys.supplierGroups.all });
    },
  });
};

