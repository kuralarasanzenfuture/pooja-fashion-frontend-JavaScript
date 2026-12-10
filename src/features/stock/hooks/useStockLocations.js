import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "../../../query/queryKeys.js";
import * as service from "../services/stockLocationService.js";

const invalidateLocations = (qc, id = null) => {
  qc.invalidateQueries({ queryKey: queryKeys.stockLocations.all });
  qc.invalidateQueries({ queryKey: queryKeys.stockBalances.all });
  if (id) qc.invalidateQueries({ queryKey: queryKeys.stockLocations.detail(id) });
};

export const useStockLocations = (params = {}, options = {}) =>
  useQuery({
    queryKey: queryKeys.stockLocations.list(params),
    queryFn: () => service.getStockLocations(params),
    placeholderData: (prev) => prev,
    enabled: options.enabled !== false,
    ...options,
  });

export const useAllStockLocations = (params = {}, options = {}) =>
  useQuery({
    queryKey: queryKeys.stockLocations.allList(params),
    queryFn: () => service.getAllStockLocations(params),
    staleTime: 1000 * 60 * 3,
    enabled: options.enabled !== false,
    ...options,
  });

export const useStockLocationStats = (params = {}, options = {}) =>
  useQuery({
    queryKey: queryKeys.stockLocations.stats(params),
    queryFn: () => service.getStockLocationStats(params),
    enabled: options.enabled !== false,
    ...options,
  });

export const useStockLocation = (id, options = {}) =>
  useQuery({
    queryKey: queryKeys.stockLocations.detail(id),
    queryFn: () => service.getStockLocationById(id),
    enabled: Boolean(id) && options.enabled !== false,
    ...options,
  });

export const useSeedDefaultStockLocations = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data) => service.seedDefaultStockLocations(data),
    onSuccess: () => invalidateLocations(qc),
  });
};

export const useCreateStockLocation = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data) => service.createStockLocation(data),
    onSuccess: () => invalidateLocations(qc),
  });
};

export const useUpdateStockLocation = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }) => service.updateStockLocation(id, data),
    onSuccess: (_, variables) => invalidateLocations(qc, variables.id),
  });
};

export const useSetDefaultStockLocation = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id) => service.setDefaultStockLocation(id),
    onSuccess: (_, id) => invalidateLocations(qc, id),
  });
};

export const useUpdateStockLocationStatus = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, is_active }) => service.updateStockLocationStatus(id, is_active),
    onSuccess: (_, variables) => invalidateLocations(qc, variables.id),
  });
};

export const useDeleteStockLocation = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id) => service.deleteStockLocation(id),
    onSuccess: () => invalidateLocations(qc),
  });
};
