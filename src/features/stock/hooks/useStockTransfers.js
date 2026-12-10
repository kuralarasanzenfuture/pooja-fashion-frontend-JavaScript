import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "../../../query/queryKeys.js";
import * as service from "../services/stockTransferService.js";

const invalidateTransferGraph = (qc, id = null) => {
  qc.invalidateQueries({ queryKey: queryKeys.stockTransfers.all });
  qc.invalidateQueries({ queryKey: queryKeys.stockBalances.all });
  qc.invalidateQueries({ queryKey: queryKeys.stockMovements.all });
  if (id) qc.invalidateQueries({ queryKey: queryKeys.stockTransfers.detail(id) });
};

export const useStockTransfers = (params = {}, options = {}) =>
  useQuery({
    queryKey: queryKeys.stockTransfers.list(params),
    queryFn: () => service.getStockTransfers(params),
    placeholderData: (prev) => prev,
    enabled: options.enabled !== false,
    ...options,
  });

export const useStockTransfer = (id, options = {}) =>
  useQuery({
    queryKey: queryKeys.stockTransfers.detail(id),
    queryFn: () => service.getStockTransferById(id),
    enabled: Boolean(id) && options.enabled !== false,
    ...options,
  });

export const useCreateStockTransfer = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data) => service.createStockTransfer(data),
    onSuccess: () => invalidateTransferGraph(qc),
  });
};

export const useUpdateStockTransfer = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }) => service.updateStockTransfer(id, data),
    onSuccess: (_, variables) => invalidateTransferGraph(qc, variables.id),
  });
};

export const useShipStockTransfer = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id) => service.shipStockTransfer(id),
    onSuccess: (_, id) => invalidateTransferGraph(qc, id),
  });
};

export const useReceiveStockTransfer = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }) => service.receiveStockTransfer(id, data),
    onSuccess: (_, variables) => invalidateTransferGraph(qc, variables.id),
  });
};

export const useCancelStockTransfer = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id) => service.cancelStockTransfer(id),
    onSuccess: (_, id) => invalidateTransferGraph(qc, id),
  });
};

export const useDeleteStockTransfer = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id) => service.deleteStockTransfer(id),
    onSuccess: () => invalidateTransferGraph(qc),
  });
};
