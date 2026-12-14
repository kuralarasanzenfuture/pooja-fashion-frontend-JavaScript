import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "../../../query/queryKeys.js";
import * as service from "../services/purchaseOrderService.js";

export const usePurchaseOrders = (params = {}, options = {}) =>
  useQuery({
    queryKey: queryKeys.purchaseOrders.list(params),
    queryFn: () => service.getPurchaseOrders(params),
    placeholderData: (prev) => prev,
    enabled: options.enabled !== false,
    ...options,
  });

export const usePurchaseOrderStats = (params = {}, options = {}) =>
  useQuery({
    queryKey: queryKeys.purchaseOrders.stats(params),
    queryFn: () => service.getPurchaseOrderStats(params),
    enabled: options.enabled !== false,
    ...options,
  });

export const usePurchaseOrdersBySupplier = (supplierId, options = {}) =>
  useQuery({
    queryKey: queryKeys.purchaseOrders.bySupplier(supplierId),
    queryFn: () => service.getPurchaseOrdersBySupplier(supplierId),
    enabled: Boolean(supplierId) && options.enabled !== false,
    ...options,
  });

export const usePurchaseOrder = (id, options = {}) =>
  useQuery({
    queryKey: queryKeys.purchaseOrders.detail(id),
    queryFn: () => service.getPurchaseOrderById(id),
    enabled: Boolean(id) && options.enabled !== false,
    ...options,
  });

export const useCreatePurchaseOrder = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data) => service.createPurchaseOrder(data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.purchaseOrders.all });
      qc.invalidateQueries({ queryKey: queryKeys.purchaseDashboard.all });
    },
  });
};

export const useUpdatePurchaseOrder = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }) => service.updatePurchaseOrder(id, data),
    onSuccess: (_, variables) => {
      qc.invalidateQueries({ queryKey: queryKeys.purchaseOrders.all });
      qc.invalidateQueries({ queryKey: queryKeys.purchaseOrders.detail(variables.id) });
    },
  });
};

export const useSendPurchaseOrder = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id) => service.sendPurchaseOrder(id),
    onSuccess: (_, id) => {
      qc.invalidateQueries({ queryKey: queryKeys.purchaseOrders.all });
      qc.invalidateQueries({ queryKey: queryKeys.purchaseOrders.detail(id) });
    },
  });
};

export const useApprovePurchaseOrder = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id) => service.approvePurchaseOrder(id),
    onSuccess: (_, id) => {
      qc.invalidateQueries({ queryKey: queryKeys.purchaseOrders.all });
      qc.invalidateQueries({ queryKey: queryKeys.purchaseOrders.detail(id) });
    },
  });
};

export const useCancelPurchaseOrder = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id) => service.cancelPurchaseOrder(id),
    onSuccess: (_, id) => {
      qc.invalidateQueries({ queryKey: queryKeys.purchaseOrders.all });
      qc.invalidateQueries({ queryKey: queryKeys.purchaseOrders.detail(id) });
    },
  });
};

export const useDeletePurchaseOrder = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id) => service.deletePurchaseOrder(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.purchaseOrders.all });
      qc.invalidateQueries({ queryKey: queryKeys.purchaseDashboard.all });
    },
  });
};
