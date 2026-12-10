import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "../../../query/queryKeys.js";
import * as service from "../services/stockReservationService.js";

const invalidateReservationGraph = (qc, id = null) => {
  qc.invalidateQueries({ queryKey: queryKeys.stockReservations.all });
  qc.invalidateQueries({ queryKey: queryKeys.stockBalances.all });
  qc.invalidateQueries({ queryKey: queryKeys.stockMovements.all });
  if (id) qc.invalidateQueries({ queryKey: queryKeys.stockReservations.detail(id) });
};

export const useStockReservations = (params = {}, options = {}) =>
  useQuery({
    queryKey: queryKeys.stockReservations.list(params),
    queryFn: () => service.getStockReservations(params),
    placeholderData: (prev) => prev,
    enabled: options.enabled !== false,
    ...options,
  });

export const useCreateStockReservation = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data) => service.createStockReservation(data),
    onSuccess: () => invalidateReservationGraph(qc),
  });
};

export const useReleaseStockReservation = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id) => service.releaseStockReservation(id),
    onSuccess: (_, id) => invalidateReservationGraph(qc, id),
  });
};

export const useConvertStockReservation = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }) => service.convertStockReservation(id, data),
    onSuccess: (_, variables) => invalidateReservationGraph(qc, variables.id),
  });
};

export const useExpireStockReservation = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id) => service.expireStockReservation(id),
    onSuccess: (_, id) => invalidateReservationGraph(qc, id),
  });
};

export const useCancelStockReservation = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id) => service.cancelStockReservation(id),
    onSuccess: (_, id) => invalidateReservationGraph(qc, id),
  });
};
