import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "../../../query/queryKeys.js";
import * as service from "../services/purchaseInvoiceService.js";

const invalidateInvoiceRelated = (qc, id = null) => {
  qc.invalidateQueries({ queryKey: queryKeys.purchaseInvoices.all });
  qc.invalidateQueries({ queryKey: queryKeys.purchaseOrders.all });
  qc.invalidateQueries({ queryKey: queryKeys.purchaseDashboard.all });
  qc.invalidateQueries({ queryKey: queryKeys.supplierTransactions.all });
  qc.invalidateQueries({ queryKey: queryKeys.suppliers.all });
  if (id) qc.invalidateQueries({ queryKey: queryKeys.purchaseInvoices.detail(id) });
};

export const usePurchaseInvoices = (params = {}, options = {}) =>
  useQuery({
    queryKey: queryKeys.purchaseInvoices.list(params),
    queryFn: () => service.getPurchaseInvoices(params),
    placeholderData: (prev) => prev,
    enabled: options.enabled !== false,
    ...options,
  });

export const useUnpaidPurchaseInvoices = (params = {}, options = {}) =>
  useQuery({
    queryKey: queryKeys.purchaseInvoices.unpaid(params),
    queryFn: () => service.getUnpaidPurchaseInvoices(params),
    placeholderData: (prev) => prev,
    enabled: options.enabled !== false,
    ...options,
  });

export const usePurchaseInvoicesBySupplier = (supplierId, params = {}, options = {}) =>
  useQuery({
    queryKey: queryKeys.purchaseInvoices.bySupplier(supplierId, params),
    queryFn: () => service.getPurchaseInvoicesBySupplier(supplierId, params),
    enabled: Boolean(supplierId) && options.enabled !== false,
    ...options,
  });

export const usePurchaseInvoice = (id, options = {}) =>
  useQuery({
    queryKey: queryKeys.purchaseInvoices.detail(id),
    queryFn: () => service.getPurchaseInvoiceById(id),
    enabled: Boolean(id) && options.enabled !== false,
    ...options,
  });

export const useCreatePurchaseInvoice = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data) => service.createPurchaseInvoice(data),
    onSuccess: () => invalidateInvoiceRelated(qc),
  });
};

export const useUpdatePurchaseInvoice = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }) => service.updatePurchaseInvoice(id, data),
    onSuccess: (_, variables) => invalidateInvoiceRelated(qc, variables.id),
  });
};

export const usePostPurchaseInvoice = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id) => service.postPurchaseInvoice(id),
    onSuccess: (_, id) => invalidateInvoiceRelated(qc, id),
  });
};

export const useCancelPurchaseInvoice = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id) => service.cancelPurchaseInvoice(id),
    onSuccess: (_, id) => invalidateInvoiceRelated(qc, id),
  });
};

export const useDeletePurchaseInvoice = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id) => service.deletePurchaseInvoice(id),
    onSuccess: () => invalidateInvoiceRelated(qc),
  });
};
