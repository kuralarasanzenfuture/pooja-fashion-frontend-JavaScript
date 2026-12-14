import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "../../../query/queryKeys.js";
import * as service from "../services/purchasePaymentAllocationService.js";

const invalidateAllocationRelated = (qc) => {
  qc.invalidateQueries({ queryKey: queryKeys.purchasePaymentAllocations.all });
  qc.invalidateQueries({ queryKey: queryKeys.purchasePayments.all });
  qc.invalidateQueries({ queryKey: queryKeys.purchaseInvoices.all });
  qc.invalidateQueries({ queryKey: queryKeys.purchaseDashboard.all });
  qc.invalidateQueries({ queryKey: queryKeys.supplierTransactions.all });
  qc.invalidateQueries({ queryKey: queryKeys.suppliers.all });
};

export const usePurchasePaymentAllocations = (params = {}, options = {}) =>
  useQuery({
    queryKey: queryKeys.purchasePaymentAllocations.list(params),
    queryFn: () => service.getPurchasePaymentAllocationsList(params),
    enabled: options.enabled !== false,
    ...options,
  });

export const useAllocationsByPayment = (paymentId, options = {}) =>
  useQuery({
    queryKey: queryKeys.purchasePaymentAllocations.byPayment(paymentId),
    queryFn: () => service.getAllocationsByPayment(paymentId),
    enabled: Boolean(paymentId) && options.enabled !== false,
    ...options,
  });

export const useAllocationsByInvoice = (invoiceId, options = {}) =>
  useQuery({
    queryKey: queryKeys.purchasePaymentAllocations.byInvoice(invoiceId),
    queryFn: () => service.getAllocationsByInvoice(invoiceId),
    enabled: Boolean(invoiceId) && options.enabled !== false,
    ...options,
  });

export const useCreateAllocation = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data) => service.createAllocation(data),
    onSuccess: () => invalidateAllocationRelated(qc),
  });
};

export const useBulkAllocatePayment = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data) => service.bulkAllocatePayment(data),
    onSuccess: () => invalidateAllocationRelated(qc),
  });
};

export const useDeleteAllocation = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id) => service.deleteAllocation(id),
    onSuccess: () => invalidateAllocationRelated(qc),
  });
};
