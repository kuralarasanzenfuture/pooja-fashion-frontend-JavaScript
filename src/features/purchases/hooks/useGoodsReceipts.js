import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "../../../query/queryKeys.js";
import * as service from "../services/goodsReceiptService.js";

const invalidateGrnRelated = (qc, id = null) => {
  qc.invalidateQueries({ queryKey: queryKeys.goodsReceipts.all });
  qc.invalidateQueries({ queryKey: queryKeys.purchaseOrders.all });
  qc.invalidateQueries({ queryKey: queryKeys.purchaseDashboard.all });
  qc.invalidateQueries({ queryKey: queryKeys.stock.all });
  if (id) qc.invalidateQueries({ queryKey: queryKeys.goodsReceipts.detail(id) });
};

export const useGoodsReceipts = (params = {}, options = {}) =>
  useQuery({
    queryKey: queryKeys.goodsReceipts.list(params),
    queryFn: () => service.getGoodsReceipts(params),
    placeholderData: (prev) => prev,
    enabled: options.enabled !== false,
    ...options,
  });

export const useGoodsReceiptsByPO = (purchaseOrderId, options = {}) =>
  useQuery({
    queryKey: queryKeys.goodsReceipts.byPO(purchaseOrderId),
    queryFn: () => service.getGoodsReceiptsByPO(purchaseOrderId),
    enabled: Boolean(purchaseOrderId) && options.enabled !== false,
    ...options,
  });

export const useGoodsReceipt = (id, options = {}) =>
  useQuery({
    queryKey: queryKeys.goodsReceipts.detail(id),
    queryFn: () => service.getGoodsReceiptById(id),
    enabled: Boolean(id) && options.enabled !== false,
    ...options,
  });

export const useCreateGoodsReceipt = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data) => service.createGoodsReceipt(data),
    onSuccess: () => invalidateGrnRelated(qc),
  });
};

export const useUpdateGoodsReceipt = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }) => service.updateGoodsReceipt(id, data),
    onSuccess: (_, variables) => invalidateGrnRelated(qc, variables.id),
  });
};

export const usePostGoodsReceipt = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id) => service.postGoodsReceipt(id),
    onSuccess: (_, id) => invalidateGrnRelated(qc, id),
  });
};

export const useCancelGoodsReceipt = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id) => service.cancelGoodsReceipt(id),
    onSuccess: (_, id) => invalidateGrnRelated(qc, id),
  });
};

export const useDeleteGoodsReceipt = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id) => service.deleteGoodsReceipt(id),
    onSuccess: () => invalidateGrnRelated(qc),
  });
};
