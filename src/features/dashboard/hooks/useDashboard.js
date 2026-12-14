import { useQuery } from "@tanstack/react-query";
import { queryKeys } from "../../../query/queryKeys.js";
import * as service from "../services/dashboardService.js";

export const useDashboardOverview = (params = {}, options = {}) =>
  useQuery({
    queryKey: queryKeys.dashboard.overview(params),
    queryFn: () => service.getDashboardOverview(params),
    placeholderData: (prev) => prev,
    staleTime: 1000 * 60,
    enabled: options.enabled !== false,
    ...options,
  });

export const useDashboardSummary = (params = {}, options = {}) =>
  useQuery({
    queryKey: queryKeys.dashboard.summary(params),
    queryFn: () => service.getDashboardSummary(params),
    placeholderData: (prev) => prev,
    staleTime: 1000 * 60,
    enabled: options.enabled !== false,
    ...options,
  });

export const useDailySalesTrend = (params = {}, options = {}) =>
  useQuery({
    queryKey: queryKeys.dashboard.dailyTrend(params),
    queryFn: () => service.getDailySalesTrend(params),
    placeholderData: (prev) => prev,
    staleTime: 1000 * 60,
    enabled: options.enabled !== false,
    ...options,
  });

export const useMonthlySalesComparison = (params = {}, options = {}) =>
  useQuery({
    queryKey: queryKeys.dashboard.monthlyComparison(params),
    queryFn: () => service.getMonthlySalesComparison(params),
    placeholderData: (prev) => prev,
    staleTime: 1000 * 60,
    enabled: options.enabled !== false,
    ...options,
  });

export const useSalesByPaymentMethod = (params = {}, options = {}) =>
  useQuery({
    queryKey: queryKeys.dashboard.paymentMethods(params),
    queryFn: () => service.getSalesByPaymentMethod(params),
    placeholderData: (prev) => prev,
    staleTime: 1000 * 60,
    enabled: options.enabled !== false,
    ...options,
  });

export const useSalesByCategory = (params = {}, options = {}) =>
  useQuery({
    queryKey: queryKeys.dashboard.categories(params),
    queryFn: () => service.getSalesByCategory(params),
    placeholderData: (prev) => prev,
    staleTime: 1000 * 60,
    enabled: options.enabled !== false,
    ...options,
  });
