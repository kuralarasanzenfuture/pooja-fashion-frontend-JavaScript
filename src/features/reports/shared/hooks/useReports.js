import { useQuery } from "@tanstack/react-query";
import { queryKeys } from "../../../../query/queryKeys.js";
import * as service from "../services/reportService.js";

export const useReportsCatalog = (options = {}) =>
  useQuery({
    queryKey: queryKeys.reports.catalog,
    queryFn: () => service.getReportsCatalog(),
    staleTime: 1000 * 60 * 10,
    enabled: options.enabled !== false,
    ...options,
  });

export const useReportData = (endpoint, params = {}, options = {}) =>
  useQuery({
    queryKey: queryKeys.reports.run(endpoint, params),
    queryFn: () => service.fetchReportByEndpoint(endpoint, params),
    placeholderData: (prev) => prev,
    staleTime: 1000 * 45,
    enabled: Boolean(endpoint) && options.enabled !== false,
    ...options,
  });
