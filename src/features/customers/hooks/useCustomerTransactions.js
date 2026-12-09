import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "../../../query/queryKeys.js";
import * as txService from "../services/customerTransactionService.js";

export const useCustomerTransactions = (params = {}, options = {}) =>
  useQuery({
    queryKey: queryKeys.customerTransactions.list(params),
    queryFn: () => txService.getCustomerTransactions(params),
    placeholderData: (prev) => prev,
    enabled: options.enabled !== false,
    ...options,
  });

export const useCustomerOutstandingReport = (params = {}, options = {}) =>
  useQuery({
    queryKey: queryKeys.customerTransactions.outstanding(params),
    queryFn: () => txService.getCustomerOutstandingReport(params),
    placeholderData: (prev) => prev,
    enabled: options.enabled !== false,
    ...options,
  });

export const useCustomerBalance = (customerId, params = {}, options = {}) =>
  useQuery({
    queryKey: queryKeys.customerTransactions.balance(customerId, params),
    queryFn: () => txService.getCustomerBalance(customerId, params),
    enabled: Boolean(customerId) && options.enabled !== false,
    ...options,
  });

export const useCustomerStatement = (customerId, params = {}, options = {}) =>
  useQuery({
    queryKey: queryKeys.customerTransactions.statement(customerId, params),
    queryFn: () => txService.getCustomerStatement(customerId, params),
    enabled: Boolean(customerId) && options.enabled !== false,
    ...options,
  });

export const useCreateCustomerTransaction = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data) => txService.createCustomerTransaction(data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.customerTransactions.all });
      qc.invalidateQueries({ queryKey: queryKeys.customers.all });
    },
  });
};

export const useReverseCustomerTransaction = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }) => txService.reverseCustomerTransaction(id, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.customerTransactions.all });
      qc.invalidateQueries({ queryKey: queryKeys.customers.all });
    },
  });
};

