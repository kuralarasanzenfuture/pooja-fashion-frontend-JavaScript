import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "../../../query/queryKeys.js";
import * as service from "../services/saleService.js";

const invalidateSalesGraph = (qc, id = null) => {
  qc.invalidateQueries({ queryKey: queryKeys.sales.all });
  qc.invalidateQueries({ queryKey: queryKeys.posSessions.all });
  qc.invalidateQueries({ queryKey: queryKeys.posRegisters.all });
  qc.invalidateQueries({ queryKey: queryKeys.stockBalances.all });
  qc.invalidateQueries({ queryKey: queryKeys.stockMovements.all });
  qc.invalidateQueries({ queryKey: queryKeys.customers.all });
  qc.invalidateQueries({ queryKey: queryKeys.customerTransactions.all });
  qc.invalidateQueries({ queryKey: queryKeys.dashboard.all });
  qc.invalidateQueries({ queryKey: queryKeys.salesReports.all });
  if (id) qc.invalidateQueries({ queryKey: queryKeys.sales.detail(id) });
};

export const usePosCatalogLookup = (params = {}, options = {}) =>
  useQuery({
    queryKey: queryKeys.sales.catalogLookup(params),
    queryFn: () => service.lookupPosCatalog(params),
    enabled: Boolean(params.q && String(params.q).trim().length > 0) && options.enabled !== false,
    staleTime: 1000 * 30,
    ...options,
  });

export const useSales = (params = {}, options = {}) =>
  useQuery({
    queryKey: queryKeys.sales.list(params),
    queryFn: () => service.getSales(params),
    placeholderData: (prev) => prev,
    enabled: options.enabled !== false,
    ...options,
  });

export const useHeldSales = (params = {}, options = {}) =>
  useQuery({
    queryKey: queryKeys.sales.held(params),
    queryFn: () => service.getHeldSales(params),
    placeholderData: (prev) => prev,
    enabled: options.enabled !== false,
    ...options,
  });

export const useSaleStats = (params = {}, options = {}) =>
  useQuery({
    queryKey: queryKeys.sales.stats(params),
    queryFn: () => service.getSaleStats(params),
    enabled: options.enabled !== false,
    ...options,
  });

export const useSale = (id, options = {}) =>
  useQuery({
    queryKey: queryKeys.sales.detail(id),
    queryFn: () => service.getSaleById(id),
    enabled: Boolean(id) && options.enabled !== false,
    ...options,
  });

export const useCreateSale = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data) => service.createSale(data),
    onSuccess: () => invalidateSalesGraph(qc),
  });
};

export const useUpdateSale = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }) => service.updateSale(id, data),
    onSuccess: (_, variables) => invalidateSalesGraph(qc, variables.id),
  });
};

export const useHoldSale = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id) => service.holdSale(id),
    onSuccess: (_, id) => invalidateSalesGraph(qc, id),
  });
};

export const useResumeHeldSale = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id) => service.resumeHeldSale(id),
    onSuccess: (_, id) => invalidateSalesGraph(qc, id),
  });
};

export const usePostSale = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }) => service.postSale(id, data),
    onSuccess: (_, variables) => invalidateSalesGraph(qc, variables.id),
  });
};

export const useAddSalePayments = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }) => service.addSalePayments(id, data),
    onSuccess: (_, variables) => invalidateSalesGraph(qc, variables.id),
  });
};

export const useCancelSale = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }) => service.cancelSale(id, data),
    onSuccess: (_, variables) => invalidateSalesGraph(qc, variables.id),
  });
};
