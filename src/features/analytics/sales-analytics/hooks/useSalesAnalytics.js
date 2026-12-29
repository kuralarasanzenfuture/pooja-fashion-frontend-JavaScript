import { useQuery } from "@tanstack/react-query";
import { queryKeys } from "../../../../query/queryKeys.js";
import {
  getSalesAnalyticsApi,
  getSalesChannelsApi,
  getSalesPeakHoursApi,
  getSalesTrendsApi,
} from "../services/salesAnalyticsService.js";

export const useSalesAnalyticsOverview = (params = {}, options = {}) =>
  useQuery({
    queryKey: queryKeys.analytics.sales("overview", params),
    queryFn: () => getSalesAnalyticsApi(params),
    placeholderData: (prev) => prev,
    staleTime: 1000 * 45,
    enabled: options.enabled !== false,
    ...options,
  });

export const useSalesTrends = (params = {}, options = {}) =>
  useQuery({
    queryKey: queryKeys.analytics.sales("trends", params),
    queryFn: () => getSalesTrendsApi(params),
    placeholderData: (prev) => prev,
    staleTime: 1000 * 45,
    enabled: options.enabled !== false,
    ...options,
  });

export const useSalesPeakHours = (params = {}, options = {}) =>
  useQuery({
    queryKey: queryKeys.analytics.sales("peak-hours", params),
    queryFn: () => getSalesPeakHoursApi(params),
    placeholderData: (prev) => prev,
    staleTime: 1000 * 45,
    enabled: options.enabled !== false,
    ...options,
  });

export const useSalesChannels = (params = {}, options = {}) =>
  useQuery({
    queryKey: queryKeys.analytics.sales("channels", params),
    queryFn: () => getSalesChannelsApi(params),
    placeholderData: (prev) => prev,
    staleTime: 1000 * 45,
    enabled: options.enabled !== false,
    ...options,
  });
