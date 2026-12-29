import { useQuery } from "@tanstack/react-query";
import { queryKeys } from "../../../../query/queryKeys.js";
import {
  getAnalyticsCatalogApi,
  getAnalyticsOverviewApi,
} from "../services/overviewService.js";

export const useAnalyticsCatalog = (options = {}) =>
  useQuery({
    queryKey: queryKeys.analytics.catalog,
    queryFn: () => getAnalyticsCatalogApi(),
    staleTime: 1000 * 60 * 10,
    enabled: options.enabled !== false,
    ...options,
  });

export const useExecutiveOverview = (params = {}, options = {}) =>
  useQuery({
    queryKey: queryKeys.analytics.overview(params),
    queryFn: () => getAnalyticsOverviewApi(params),
    placeholderData: (prev) => prev,
    staleTime: 1000 * 45,
    enabled: options.enabled !== false,
    ...options,
  });
