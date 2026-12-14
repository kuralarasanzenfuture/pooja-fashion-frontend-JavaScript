import { useQuery } from "@tanstack/react-query";
import { queryKeys } from "../../../query/queryKeys.js";
import * as service from "../services/purchaseDashboardService.js";

export const usePurchaseDashboardOverview = (params = {}, options = {}) =>
  useQuery({
    queryKey: queryKeys.purchaseDashboard.overview(params),
    queryFn: () => service.getPurchaseDashboardOverview(params),
    placeholderData: (prev) => prev,
    staleTime: 1000 * 60,
    enabled: options.enabled !== false,
    ...options,
  });

export const usePurchaseDashboardSummary = (params = {}, options = {}) =>
  useQuery({
    queryKey: queryKeys.purchaseDashboard.summary(params),
    queryFn: () => service.getPurchaseDashboardSummary(params),
    placeholderData: (prev) => prev,
    staleTime: 1000 * 60,
    enabled: options.enabled !== false,
    ...options,
  });

export const useOverduePurchaseInvoices = (params = {}, options = {}) =>
  useQuery({
    queryKey: queryKeys.purchaseDashboard.overdueInvoices(params),
    queryFn: () => service.getOverduePurchaseInvoices(params),
    placeholderData: (prev) => prev,
    staleTime: 1000 * 60,
    enabled: options.enabled !== false,
    ...options,
  });

export const useMostPurchasedProducts = (params = {}, options = {}) =>
  useQuery({
    queryKey: queryKeys.purchaseDashboard.topProducts(params),
    queryFn: () => service.getMostPurchasedProducts(params),
    placeholderData: (prev) => prev,
    staleTime: 1000 * 60,
    enabled: options.enabled !== false,
    ...options,
  });
