import { useQuery } from "@tanstack/react-query";
import { queryKeys } from "../../../query/queryKeys.js";
import * as branchService from "../services/branchLookupService.js";

export const useBranchesLookup = (companyId, options = {}) =>
  useQuery({
    queryKey: queryKeys.branches.byCompany(companyId),
    queryFn: () => branchService.getBranchesByCompany(companyId),
    enabled: Boolean(companyId) && options.enabled !== false,
    staleTime: 5 * 60 * 1000,
    retry: false,
    ...options,
  });

