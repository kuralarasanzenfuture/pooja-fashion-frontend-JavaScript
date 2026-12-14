import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "../../../query/queryKeys.js";
import * as service from "../services/salesReturnService.js";

const invalidateReturnsGraph = (qc, id = null) => {
  qc.invalidateQueries({ queryKey: queryKeys.salesReturns.all });
  qc.invalidateQueries({ queryKey: queryKeys.sales.all });
  qc.invalidateQueries({ queryKey: queryKeys.posSessions.all });
  qc.invalidateQueries({ queryKey: queryKeys.stockBalances.all });
  qc.invalidateQueries({ queryKey: queryKeys.stockMovements.all });
  qc.invalidateQueries({ queryKey: queryKeys.customers.all });
  qc.invalidateQueries({ queryKey: queryKeys.customerTransactions.all });
  if (id) qc.invalidateQueries({ queryKey: queryKeys.salesReturns.detail(id) });
};

export const useSalesReturns = (params = {}, options = {}) =>
  useQuery({
    queryKey: queryKeys.salesReturns.list(params),
    queryFn: () => service.getSalesReturns(params),
    placeholderData: (prev) => prev,
    enabled: options.enabled !== false,
    ...options,
  });

export const useSalesReturnStats = (params = {}, options = {}) =>
  useQuery({
    queryKey: queryKeys.salesReturns.stats(params),
    queryFn: () => service.getSalesReturnStats(params),
    enabled: options.enabled !== false,
    ...options,
  });

export const useSalesReturnsBySale = (saleId, options = {}) =>
  useQuery({
    queryKey: queryKeys.salesReturns.bySale(saleId),
    queryFn: () => service.getSalesReturnsBySaleId(saleId),
    enabled: Boolean(saleId) && options.enabled !== false,
    ...options,
  });

export const useSalesReturn = (id, options = {}) =>
  useQuery({
    queryKey: queryKeys.salesReturns.detail(id),
    queryFn: () => service.getSalesReturnById(id),
    enabled: Boolean(id) && options.enabled !== false,
    ...options,
  });

export const useCreateSalesReturn = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data) => service.createSalesReturn(data),
    onSuccess: () => invalidateReturnsGraph(qc),
  });
};

export const useUpdateSalesReturn = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }) => service.updateSalesReturn(id, data),
    onSuccess: (_, variables) => invalidateReturnsGraph(qc, variables.id),
  });
};

export const usePostSalesReturn = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }) => service.postSalesReturn(id, data),
    onSuccess: (_, variables) => invalidateReturnsGraph(qc, variables.id),
  });
};

export const useAddSalesReturnRefunds = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }) => service.addSalesReturnRefunds(id, data),
    onSuccess: (_, variables) => invalidateReturnsGraph(qc, variables.id),
  });
};

export const useCancelSalesReturn = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id) => service.cancelSalesReturn(id),
    onSuccess: (_, id) => invalidateReturnsGraph(qc, id),
  });
};
