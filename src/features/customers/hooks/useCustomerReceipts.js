import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "../../../query/queryKeys.js";
import * as receiptService from "../services/customerReceiptService.js";
import * as allocService from "../services/customerReceiptAllocationService.js";

export const useCustomerReceipts = (params = {}, options = {}) =>
  useQuery({
    queryKey: queryKeys.customerReceipts.list(params),
    queryFn: () => receiptService.getCustomerReceipts(params),
    placeholderData: (prev) => prev,
    enabled: options.enabled !== false,
    ...options,
  });

export const useCustomerReceiptStats = (params = {}, options = {}) =>
  useQuery({
    queryKey: queryKeys.customerReceipts.stats(params),
    queryFn: () => receiptService.getCustomerReceiptStats(params),
    enabled: options.enabled !== false,
    ...options,
  });

export const useCustomerReceiptsByCustomer = (customerId, params = {}, options = {}) =>
  useQuery({
    queryKey: queryKeys.customerReceipts.byCustomer(customerId, params),
    queryFn: () => receiptService.getCustomerReceiptsByCustomerId(customerId, params),
    enabled: Boolean(customerId) && options.enabled !== false,
    ...options,
  });

export const useCustomerReceipt = (id, options = {}) =>
  useQuery({
    queryKey: queryKeys.customerReceipts.detail(id),
    queryFn: () => receiptService.getCustomerReceiptById(id),
    enabled: Boolean(id) && options.enabled !== false,
    ...options,
  });

export const useCreateCustomerReceipt = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data) => receiptService.createCustomerReceipt(data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.customerReceipts.all });
      qc.invalidateQueries({ queryKey: queryKeys.customerTransactions.all });
      qc.invalidateQueries({ queryKey: queryKeys.customers.all });
      qc.invalidateQueries({ queryKey: queryKeys.customerReceiptAllocations.all });
    },
  });
};

export const usePostCustomerReceipt = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }) => receiptService.postCustomerReceipt(id, data),
    onSuccess: (_, variables) => {
      qc.invalidateQueries({ queryKey: queryKeys.customerReceipts.all });
      qc.invalidateQueries({ queryKey: queryKeys.customerReceipts.detail(variables.id) });
      qc.invalidateQueries({ queryKey: queryKeys.customerTransactions.all });
      qc.invalidateQueries({ queryKey: queryKeys.customers.all });
      qc.invalidateQueries({ queryKey: queryKeys.customerReceiptAllocations.all });
    },
  });
};

export const useCancelCustomerReceipt = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }) => receiptService.cancelCustomerReceipt(id, data),
    onSuccess: (_, variables) => {
      qc.invalidateQueries({ queryKey: queryKeys.customerReceipts.all });
      qc.invalidateQueries({ queryKey: queryKeys.customerReceipts.detail(variables.id) });
      qc.invalidateQueries({ queryKey: queryKeys.customerTransactions.all });
      qc.invalidateQueries({ queryKey: queryKeys.customers.all });
      qc.invalidateQueries({ queryKey: queryKeys.customerReceiptAllocations.all });
    },
  });
};

export const useDeleteCustomerReceipt = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id) => receiptService.deleteCustomerReceipt(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.customerReceipts.all });
    },
  });
};

export const useAllocationsByReceipt = (receiptId, options = {}) =>
  useQuery({
    queryKey: queryKeys.customerReceiptAllocations.byReceipt(receiptId),
    queryFn: () => allocService.getAllocationsByReceiptId(receiptId),
    enabled: Boolean(receiptId) && options.enabled !== false,
    ...options,
  });

export const useCreateReceiptAllocation = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data) => allocService.createReceiptAllocation(data),
    onSuccess: (_, variables) => {
      qc.invalidateQueries({ queryKey: queryKeys.customerReceiptAllocations.all });
      qc.invalidateQueries({ queryKey: queryKeys.customerReceipts.all });
      if (variables?.receipt_id) {
        qc.invalidateQueries({ queryKey: queryKeys.customerReceipts.detail(variables.receipt_id) });
      }
    },
  });
};

export const useBulkAllocateReceipt = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data) => allocService.bulkAllocateReceipt(data),
    onSuccess: (_, variables) => {
      qc.invalidateQueries({ queryKey: queryKeys.customerReceiptAllocations.all });
      qc.invalidateQueries({ queryKey: queryKeys.customerReceipts.all });
      if (variables?.receipt_id) {
        qc.invalidateQueries({ queryKey: queryKeys.customerReceipts.detail(variables.receipt_id) });
      }
    },
  });
};

export const useDeleteReceiptAllocation = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id) => allocService.deleteReceiptAllocation(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.customerReceiptAllocations.all });
      qc.invalidateQueries({ queryKey: queryKeys.customerReceipts.all });
    },
  });
};

