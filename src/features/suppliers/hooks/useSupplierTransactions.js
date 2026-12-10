import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "../../../query/queryKeys.js";
import * as txService from "../services/supplierTransactionService.js";

export const useSupplierTransactions = (params = {}, options = {}) =>
  useQuery({
    queryKey: queryKeys.supplierTransactions.list(params),
    queryFn: () => txService.getSupplierTransactions(params),
    placeholderData: (prev) => prev,
    enabled: options.enabled !== false,
    ...options,
  });

export const useSupplierOutstandingReport = (params = {}, options = {}) =>
  useQuery({
    queryKey: queryKeys.supplierTransactions.outstanding(params),
    queryFn: () => txService.getSupplierOutstandingReport(params),
    placeholderData: (prev) => prev,
    enabled: options.enabled !== false,
    ...options,
  });

export const useSupplierBalance = (supplierId, params = {}, options = {}) =>
  useQuery({
    queryKey: queryKeys.supplierTransactions.balance(supplierId, params),
    queryFn: () => txService.getSupplierBalance(supplierId, params),
    enabled: Boolean(supplierId) && options.enabled !== false,
    ...options,
  });

export const useSupplierStatement = (supplierId, params = {}, options = {}) =>
  useQuery({
    queryKey: queryKeys.supplierTransactions.statement(supplierId, params),
    queryFn: () => txService.getSupplierStatement(supplierId, params),
    enabled: Boolean(supplierId) && options.enabled !== false,
    ...options,
  });

export const useCreateSupplierTransaction = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data) => txService.createSupplierTransaction(data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.supplierTransactions.all });
      qc.invalidateQueries({ queryKey: queryKeys.suppliers.all });
    },
  });
};

export const useRecordSupplierPayment = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data) => txService.recordSupplierPayment(data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.supplierTransactions.all });
      qc.invalidateQueries({ queryKey: queryKeys.suppliers.all });
    },
  });
};

export const useReverseSupplierTransaction = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }) => txService.reverseSupplierTransaction(id, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.supplierTransactions.all });
      qc.invalidateQueries({ queryKey: queryKeys.suppliers.all });
    },
  });
};

