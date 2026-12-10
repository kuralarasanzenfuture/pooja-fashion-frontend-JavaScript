import { useQuery } from "@tanstack/react-query";
import { queryKeys } from "../../../query/queryKeys.js";
import * as service from "../services/purchaseLookupService.js";

export const useBranchesByCompany = (companyId, options = {}) =>
  useQuery({
    queryKey: queryKeys.branches.byCompany(companyId),
    queryFn: () => service.getBranchesByCompanyId(companyId),
    enabled: Boolean(companyId) && options.enabled !== false,
    staleTime: 1000 * 60 * 5,
    ...options,
  });

export const useAllStockLocations = (params = {}, options = {}) =>
  useQuery({
    queryKey: queryKeys.stockLocations.allList(params),
    queryFn: () => service.getAllStockLocations(params),
    enabled: options.enabled !== false,
    staleTime: 1000 * 60 * 5,
    ...options,
  });

export const useStockLocationsByBranch = (branchId, options = {}) =>
  useQuery({
    queryKey: queryKeys.stockLocations.byBranch(branchId),
    queryFn: () => service.getStockLocationsByBranch(branchId),
    enabled: Boolean(branchId) && options.enabled !== false,
    staleTime: 1000 * 60 * 5,
    ...options,
  });
