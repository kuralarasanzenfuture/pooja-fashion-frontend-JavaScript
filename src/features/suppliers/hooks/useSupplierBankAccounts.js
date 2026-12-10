import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "../../../query/queryKeys.js";
import * as bankService from "../services/supplierBankAccountService.js";

export const useSupplierBankAccountsBySupplier = (supplierId, options = {}) =>
  useQuery({
    queryKey: queryKeys.supplierBankAccounts.bySupplier(supplierId),
    queryFn: () => bankService.getSupplierBankAccountsBySupplierId(supplierId),
    enabled: Boolean(supplierId) && options.enabled !== false,
    ...options,
  });

export const useCreateSupplierBankAccount = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data) => bankService.createSupplierBankAccount(data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.supplierBankAccounts.all });
      qc.invalidateQueries({ queryKey: queryKeys.suppliers.all });
    },
  });
};

export const useUpdateSupplierBankAccount = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }) => bankService.updateSupplierBankAccount(id, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.supplierBankAccounts.all });
      qc.invalidateQueries({ queryKey: queryKeys.suppliers.all });
    },
  });
};

export const useSetPrimarySupplierBankAccount = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id) => bankService.setPrimarySupplierBankAccount(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.supplierBankAccounts.all });
      qc.invalidateQueries({ queryKey: queryKeys.suppliers.all });
    },
  });
};

export const useUpdateSupplierBankAccountStatus = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, is_active }) => bankService.updateSupplierBankAccountStatus(id, is_active),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.supplierBankAccounts.all });
      qc.invalidateQueries({ queryKey: queryKeys.suppliers.all });
    },
  });
};

export const useDeleteSupplierBankAccount = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id) => bankService.deleteSupplierBankAccount(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.supplierBankAccounts.all });
      qc.invalidateQueries({ queryKey: queryKeys.suppliers.all });
    },
  });
};

