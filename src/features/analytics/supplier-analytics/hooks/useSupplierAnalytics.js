import { useQuery } from "@tanstack/react-query";
import { queryKeys } from "../../../../query/queryKeys.js";
import {
  getSupplierAnalyticsApi,
  getSupplierPerformanceApi,
  getSupplierSpendPayablesApi,
} from "../services/supplierAnalyticsService.js";

export const useSupplierAnalyticsOverview = (params = {}, options = {}) =>
  useQuery({
    queryKey: queryKeys.analytics.suppliers("overview", params),
    queryFn: () => getSupplierAnalyticsApi(params),
    placeholderData: (prev) => prev,
    staleTime: 1000 * 45,
    enabled: options.enabled !== false,
    ...options,
  });

export const useSupplierPerformance = (params = {}, options = {}) =>
  useQuery({
    queryKey: queryKeys.analytics.suppliers("performance", params),
    queryFn: () => getSupplierPerformanceApi(params),
    placeholderData: (prev) => prev,
    staleTime: 1000 * 45,
    enabled: options.enabled !== false,
    ...options,
  });

export const useSupplierSpendPayables = (params = {}, options = {}) =>
  useQuery({
    queryKey: queryKeys.analytics.suppliers("spend-payables", params),
    queryFn: () => getSupplierSpendPayablesApi(params),
    placeholderData: (prev) => prev,
    staleTime: 1000 * 45,
    enabled: options.enabled !== false,
    ...options,
  });
