import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "../../../query/queryKeys.js";
import * as service from "../services/stockCountService.js";

const invalidateCountGraph = (qc, id = null) => {
  qc.invalidateQueries({ queryKey: queryKeys.stockCounts.all });
  qc.invalidateQueries({ queryKey: queryKeys.stockBalances.all });
  qc.invalidateQueries({ queryKey: queryKeys.stockMovements.all });
  if (id) qc.invalidateQueries({ queryKey: queryKeys.stockCounts.detail(id) });
};

export const useStockCounts = (params = {}, options = {}) =>
  useQuery({
    queryKey: queryKeys.stockCounts.list(params),
    queryFn: () => service.getStockCounts(params),
    placeholderData: (prev) => prev,
    enabled: options.enabled !== false,
    ...options,
  });

export const useStockCount = (id, options = {}) =>
  useQuery({
    queryKey: queryKeys.stockCounts.detail(id),
    queryFn: () => service.getStockCountById(id),
    enabled: Boolean(id) && options.enabled !== false,
    ...options,
  });

export const useCreateStockCount = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data) => service.createStockCount(data),
    onSuccess: () => invalidateCountGraph(qc),
  });
};

export const useUpdateStockCount = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }) => service.updateStockCount(id, data),
    onSuccess: (_, variables) => invalidateCountGraph(qc, variables.id),
  });
};

export const useStartStockCount = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id) => service.startStockCount(id),
    onSuccess: (_, id) => invalidateCountGraph(qc, id),
  });
};

export const useCompleteStockCount = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }) => service.completeStockCount(id, data),
    onSuccess: (_, variables) => invalidateCountGraph(qc, variables.id),
  });
};

export const usePostStockCount = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id) => service.postStockCount(id),
    onSuccess: (_, id) => invalidateCountGraph(qc, id),
  });
};

export const useCancelStockCount = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id) => service.cancelStockCount(id),
    onSuccess: (_, id) => invalidateCountGraph(qc, id),
  });
};

export const useDeleteStockCount = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id) => service.deleteStockCount(id),
    onSuccess: () => invalidateCountGraph(qc),
  });
};
