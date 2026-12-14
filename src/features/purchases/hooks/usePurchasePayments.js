import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "../../../query/queryKeys.js";
import * as service from "../services/purchasePaymentService.js";

const invalidatePaymentRelated = (qc, id = null) => {
  qc.invalidateQueries({ queryKey: queryKeys.purchasePayments.all });
  qc.invalidateQueries({ queryKey: queryKeys.purchasePaymentAllocations.all });
  qc.invalidateQueries({ queryKey: queryKeys.purchaseInvoices.all });
  qc.invalidateQueries({ queryKey: queryKeys.purchaseDashboard.all });
  qc.invalidateQueries({ queryKey: queryKeys.supplierTransactions.all });
  qc.invalidateQueries({ queryKey: queryKeys.suppliers.all });
  if (id) qc.invalidateQueries({ queryKey: queryKeys.purchasePayments.detail(id) });
};

export const usePurchasePayments = (params = {}, options = {}) =>
  useQuery({
    queryKey: queryKeys.purchasePayments.list(params),
    queryFn: () => service.getPurchasePayments(params),
    placeholderData: (prev) => prev,
    enabled: options.enabled !== false,
    ...options,
  });

export const usePurchasePaymentStats = (params = {}, options = {}) =>
  useQuery({
    queryKey: queryKeys.purchasePayments.stats(params),
    queryFn: () => service.getPurchasePaymentStats(params),
    enabled: options.enabled !== false,
    ...options,
  });

export const usePurchasePaymentsBySupplier = (supplierId, options = {}) =>
  useQuery({
    queryKey: queryKeys.purchasePayments.bySupplier(supplierId),
    queryFn: () => service.getPurchasePaymentsBySupplier(supplierId),
    enabled: Boolean(supplierId) && options.enabled !== false,
    ...options,
  });

export const usePurchasePayment = (id, options = {}) =>
  useQuery({
    queryKey: queryKeys.purchasePayments.detail(id),
    queryFn: () => service.getPurchasePaymentById(id),
    enabled: Boolean(id) && options.enabled !== false,
    ...options,
  });

export const useCreatePurchasePayment = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data) => service.createPurchasePayment(data),
    onSuccess: () => invalidatePaymentRelated(qc),
  });
};

export const usePostPurchasePayment = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }) => service.postPurchasePayment(id, data),
    onSuccess: (_, variables) => invalidatePaymentRelated(qc, variables.id),
  });
};

export const useCancelPurchasePayment = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id) => service.cancelPurchasePayment(id),
    onSuccess: (_, id) => invalidatePaymentRelated(qc, id),
  });
};

export const useDeletePurchasePayment = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id) => service.deletePurchasePayment(id),
    onSuccess: () => invalidatePaymentRelated(qc),
  });
};
