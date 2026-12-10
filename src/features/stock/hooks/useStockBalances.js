import { useQuery } from "@tanstack/react-query";
import { queryKeys } from "../../../query/queryKeys.js";
import * as service from "../services/stockBalanceService.js";

export const useStockBalances = (params = {}, options = {}) =>
  useQuery({
    queryKey: queryKeys.stockBalances.list(params),
    queryFn: () => service.getStockBalances(params),
    placeholderData: (prev) => prev,
    enabled: options.enabled !== false,
    ...options,
  });

export const useStockBalanceSummary = (params = {}, options = {}) =>
  useQuery({
    queryKey: queryKeys.stockBalances.summary(params),
    queryFn: () => service.getStockBalanceSummary(params),
    enabled: options.enabled !== false,
    ...options,
  });

export const useLowStockBalances = (params = {}, options = {}) =>
  useQuery({
    queryKey: queryKeys.stockBalances.lowStock(params),
    queryFn: () => service.getLowStockBalances(params),
    placeholderData: (prev) => prev,
    enabled: options.enabled !== false,
    ...options,
  });

export const useStockBalancesByLocation = (locationId, options = {}) =>
  useQuery({
    queryKey: queryKeys.stockBalances.byLocation(locationId),
    queryFn: () => service.getStockBalancesByLocation(locationId),
    enabled: Boolean(locationId) && options.enabled !== false,
    ...options,
  });

export const useStockBalancesByVariant = (variantId, options = {}) =>
  useQuery({
    queryKey: queryKeys.stockBalances.byVariant(variantId),
    queryFn: () => service.getStockBalancesByVariant(variantId),
    enabled: Boolean(variantId) && options.enabled !== false,
    ...options,
  });
