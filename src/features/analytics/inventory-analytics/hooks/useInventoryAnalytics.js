import { useQuery } from "@tanstack/react-query";
import { queryKeys } from "../../../../query/queryKeys.js";
import {
  getInventoryAnalyticsApi,
  getInventoryHealthAgingApi,
  getInventoryTurnoverApi,
} from "../services/inventoryAnalyticsService.js";

export const useInventoryAnalyticsOverview = (params = {}, options = {}) =>
  useQuery({
    queryKey: queryKeys.analytics.inventory("overview", params),
    queryFn: () => getInventoryAnalyticsApi(params),
    placeholderData: (prev) => prev,
    staleTime: 1000 * 45,
    enabled: options.enabled !== false,
    ...options,
  });

export const useInventoryTurnover = (params = {}, options = {}) =>
  useQuery({
    queryKey: queryKeys.analytics.inventory("turnover", params),
    queryFn: () => getInventoryTurnoverApi(params),
    placeholderData: (prev) => prev,
    staleTime: 1000 * 45,
    enabled: options.enabled !== false,
    ...options,
  });

export const useInventoryHealthAging = (params = {}, options = {}) =>
  useQuery({
    queryKey: queryKeys.analytics.inventory("health-aging", params),
    queryFn: () => getInventoryHealthAgingApi(params),
    placeholderData: (prev) => prev,
    staleTime: 1000 * 45,
    enabled: options.enabled !== false,
    ...options,
  });
