import { useQuery } from "@tanstack/react-query";
import { queryKeys } from "../../../../query/queryKeys.js";
import {
  getProductAbcApi,
  getProductAnalyticsApi,
  getProductAttributesApi,
  getProductReturnsDiscountsApi,
} from "../services/productAnalyticsService.js";

export const useProductAnalyticsOverview = (params = {}, options = {}) =>
  useQuery({
    queryKey: queryKeys.analytics.products("overview", params),
    queryFn: () => getProductAnalyticsApi(params),
    placeholderData: (prev) => prev,
    staleTime: 1000 * 45,
    enabled: options.enabled !== false,
    ...options,
  });

export const useProductAbc = (params = {}, options = {}) =>
  useQuery({
    queryKey: queryKeys.analytics.products("abc", params),
    queryFn: () => getProductAbcApi(params),
    placeholderData: (prev) => prev,
    staleTime: 1000 * 45,
    enabled: options.enabled !== false,
    ...options,
  });

export const useProductAttributes = (params = {}, options = {}) =>
  useQuery({
    queryKey: queryKeys.analytics.products("attributes", params),
    queryFn: () => getProductAttributesApi(params),
    placeholderData: (prev) => prev,
    staleTime: 1000 * 45,
    enabled: options.enabled !== false,
    ...options,
  });

export const useProductReturnsDiscounts = (params = {}, options = {}) =>
  useQuery({
    queryKey: queryKeys.analytics.products("returns-discounts", params),
    queryFn: () => getProductReturnsDiscountsApi(params),
    placeholderData: (prev) => prev,
    staleTime: 1000 * 45,
    enabled: options.enabled !== false,
    ...options,
  });
