import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "../../../query/queryKeys.js";
import * as customerService from "../services/customerService.js";

export const useCustomers = (params = {}, options = {}) =>
  useQuery({
    queryKey: queryKeys.customers.list(params),
    queryFn: () => customerService.getCustomers(params),
    placeholderData: (prev) => prev,
    enabled: options.enabled !== false,
    ...options,
  });

export const useAllCustomers = (params = {}, options = {}) =>
  useQuery({
    queryKey: queryKeys.customers.allList(params),
    queryFn: () => customerService.getAllCustomers(params),
    enabled: options.enabled !== false,
    ...options,
  });

export const useCustomersByCompany = (companyId, params = {}, options = {}) =>
  useQuery({
    queryKey: queryKeys.customers.byCompany(companyId, params),
    queryFn: () => customerService.getCustomersByCompanyId(companyId, params),
    enabled: Boolean(companyId) && options.enabled !== false,
    ...options,
  });

export const useCustomerStats = (params = {}, options = {}) =>
  useQuery({
    queryKey: queryKeys.customers.stats(params),
    queryFn: () => customerService.getCustomerStats(params),
    enabled: options.enabled !== false,
    ...options,
  });

export const useCustomer = (id, options = {}) =>
  useQuery({
    queryKey: queryKeys.customers.detail(id),
    queryFn: () => customerService.getCustomerById(id),
    enabled: Boolean(id) && options.enabled !== false,
    ...options,
  });

export const useCustomerSummary = (id, options = {}) =>
  useQuery({
    queryKey: queryKeys.customers.summary(id),
    queryFn: () => customerService.getCustomerSummaryById(id),
    enabled: Boolean(id) && options.enabled !== false,
    ...options,
  });

export const useCreateCustomer = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data) => customerService.createCustomer(data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.customers.all });
      qc.invalidateQueries({ queryKey: queryKeys.customerGroups.all });
    },
  });
};

export const useUpdateCustomer = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }) => customerService.updateCustomer(id, data),
    onSuccess: (_, variables) => {
      qc.invalidateQueries({ queryKey: queryKeys.customers.all });
      qc.invalidateQueries({ queryKey: queryKeys.customers.detail(variables.id) });
      qc.invalidateQueries({ queryKey: queryKeys.customers.summary(variables.id) });
    },
  });
};

export const useUpdateCustomerStatus = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, status }) => customerService.updateCustomerStatus(id, status),
    onSuccess: (_, variables) => {
      qc.invalidateQueries({ queryKey: queryKeys.customers.all });
      qc.invalidateQueries({ queryKey: queryKeys.customers.detail(variables.id) });
      qc.invalidateQueries({ queryKey: queryKeys.customers.summary(variables.id) });
    },
  });
};

export const useDeleteCustomer = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id) => customerService.deleteCustomer(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.customers.all });
      qc.invalidateQueries({ queryKey: queryKeys.customerGroups.all });
    },
  });
};

