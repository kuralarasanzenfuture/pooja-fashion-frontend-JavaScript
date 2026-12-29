import { useQuery } from "@tanstack/react-query";
import { queryKeys } from "../../../../query/queryKeys.js";
import {
  getCustomerAnalyticsApi,
  getCustomerRetentionRiskApi,
  getCustomerSegmentsApi,
} from "../services/customerAnalyticsService.js";

export const useCustomerAnalyticsOverview = (params = {}, options = {}) =>
  useQuery({
    queryKey: queryKeys.analytics.customers("overview", params),
    queryFn: () => getCustomerAnalyticsApi(params),
    placeholderData: (prev) => prev,
    staleTime: 1000 * 45,
    enabled: options.enabled !== false,
    ...options,
  });

export const useCustomerSegments = (params = {}, options = {}) =>
  useQuery({
    queryKey: queryKeys.analytics.customers("segments", params),
    queryFn: () => getCustomerSegmentsApi(params),
    placeholderData: (prev) => prev,
    staleTime: 1000 * 45,
    enabled: options.enabled !== false,
    ...options,
  });

export const useCustomerRetentionRisk = (params = {}, options = {}) =>
  useQuery({
    queryKey: queryKeys.analytics.customers("retention-risk", params),
    queryFn: () => getCustomerRetentionRiskApi(params),
    placeholderData: (prev) => prev,
    staleTime: 1000 * 45,
    enabled: options.enabled !== false,
    ...options,
  });
