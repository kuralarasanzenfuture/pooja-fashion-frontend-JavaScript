import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "../../../query/queryKeys.js";
import * as service from "../services/stockAdjustmentService.js";

const invalidateAdjustmentGraph = (qc, id = null) => {
  qc.invalidateQueries({ queryKey: queryKeys.stockAdjustments.all });
  qc.invalidateQueries({ queryKey: queryKeys.stockBalances.all });
  qc.invalidateQueries({ queryKey: queryKeys.stockMovements.all });
  if (id) qc.invalidateQueries({ queryKey: queryKeys.stockAdjustments.detail(id) });
};

export const useStockAdjustments = (params = {}, options = {}) =>
  useQuery({
    queryKey: queryKeys.stockAdjustments.list(params),
    queryFn: () => service.getStockAdjustments(params),
    placeholderData: (prev) => prev,
    enabled: options.enabled !== false,
    ...options,
  });

export const useStockAdjustment = (id, options = {}) =>
  useQuery({
    queryKey: queryKeys.stockAdjustments.detail(id),
    queryFn: () => service.getStockAdjustmentById(id),
    enabled: Boolean(id) && options.enabled !== false,
    ...options,
  });

export const useCreateStockAdjustment = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data) => service.createStockAdjustment(data),
    onSuccess: () => invalidateAdjustmentGraph(qc),
  });
};

export const useUpdateStockAdjustment = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }) => service.updateStockAdjustment(id, data),
    onSuccess: (_, variables) => invalidateAdjustmentGraph(qc, variables.id),
  });
};

export const usePostStockAdjustment = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id) => service.postStockAdjustment(id),
    onSuccess: (_, id) => invalidateAdjustmentGraph(qc, id),
  });
};

export const useCancelStockAdjustment = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id) => service.cancelStockAdjustment(id),
    onSuccess: (_, id) => invalidateAdjustmentGraph(qc, id),
  });
};

export const useDeleteStockAdjustment = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id) => service.deleteStockAdjustment(id),
    onSuccess: () => invalidateAdjustmentGraph(qc),
  });
};
