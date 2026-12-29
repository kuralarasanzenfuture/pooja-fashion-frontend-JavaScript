import { useQuery } from "@tanstack/react-query";
import { queryKeys } from "../../../../query/queryKeys.js";
import {
  getProfitAnalyticsApi,
  getProfitMarginsApi,
  getProfitTrendsBranchesApi,
} from "../services/profitAnalyticsService.js";

export const useProfitAnalyticsOverview = (params = {}, options = {}) =>
  useQuery({
    queryKey: queryKeys.analytics.profit("overview", params),
    queryFn: () => getProfitAnalyticsApi(params),
    placeholderData: (prev) => prev,
    staleTime: 1000 * 45,
    enabled: options.enabled !== false,
    ...options,
  });

export const useProfitMargins = (params = {}, options = {}) =>
  useQuery({
    queryKey: queryKeys.analytics.profit("margins", params),
    queryFn: () => getProfitMarginsApi(params),
    placeholderData: (prev) => prev,
    staleTime: 1000 * 45,
    enabled: options.enabled !== false,
    ...options,
  });

export const useProfitTrendsBranches = (params = {}, options = {}) =>
  useQuery({
    queryKey: queryKeys.analytics.profit("trends-branches", params),
    queryFn: () => getProfitTrendsBranchesApi(params),
    placeholderData: (prev) => prev,
    staleTime: 1000 * 45,
    enabled: options.enabled !== false,
    ...options,
  });
