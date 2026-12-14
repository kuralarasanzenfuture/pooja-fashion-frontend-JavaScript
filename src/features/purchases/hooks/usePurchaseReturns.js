import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "../../../query/queryKeys.js";
import * as service from "../services/purchaseReturnService.js";

const invalidateReturnRelated = (qc, id = null) => {
  qc.invalidateQueries({ queryKey: queryKeys.purchaseReturns.all });
  qc.invalidateQueries({ queryKey: queryKeys.purchaseInvoices.all });
  qc.invalidateQueries({ queryKey: queryKeys.purchaseDashboard.all });
  qc.invalidateQueries({ queryKey: queryKeys.supplierTransactions.all });
  qc.invalidateQueries({ queryKey: queryKeys.suppliers.all });
  qc.invalidateQueries({ queryKey: queryKeys.stock.all });
  if (id) qc.invalidateQueries({ queryKey: queryKeys.purchaseReturns.detail(id) });
};

export const usePurchaseReturns = (params = {}, options = {}) =>
  useQuery({
    queryKey: queryKeys.purchaseReturns.list(params),
    queryFn: () => service.getPurchaseReturns(params),
    placeholderData: (prev) => prev,
    enabled: options.enabled !== false,
    ...options,
  });

export const usePurchaseReturnsByInvoice = (invoiceId, options = {}) =>
  useQuery({
    queryKey: queryKeys.purchaseReturns.byInvoice(invoiceId),
    queryFn: () => service.getPurchaseReturnsByInvoice(invoiceId),
    enabled: Boolean(invoiceId) && options.enabled !== false,
    ...options,
  });

export const usePurchaseReturn = (id, options = {}) =>
  useQuery({
    queryKey: queryKeys.purchaseReturns.detail(id),
    queryFn: () => service.getPurchaseReturnById(id),
    enabled: Boolean(id) && options.enabled !== false,
    ...options,
  });

export const useCreatePurchaseReturn = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data) => service.createPurchaseReturn(data),
    onSuccess: () => invalidateReturnRelated(qc),
  });
};

export const useUpdatePurchaseReturn = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }) => service.updatePurchaseReturn(id, data),
    onSuccess: (_, variables) => invalidateReturnRelated(qc, variables.id),
  });
};

export const usePostPurchaseReturn = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }) => service.postPurchaseReturn(id, data),
    onSuccess: (_, variables) => invalidateReturnRelated(qc, variables.id),
  });
};

export const useCancelPurchaseReturn = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id) => service.cancelPurchaseReturn(id),
    onSuccess: (_, id) => invalidateReturnRelated(qc, id),
  });
};

export const useDeletePurchaseReturn = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id) => service.deletePurchaseReturn(id),
    onSuccess: () => invalidateReturnRelated(qc),
  });
};
