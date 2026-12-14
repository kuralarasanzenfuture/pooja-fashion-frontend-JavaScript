import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "../../../query/queryKeys.js";
import * as service from "../services/salesExchangeService.js";

const invalidateExchangesGraph = (qc, id = null) => {
  qc.invalidateQueries({ queryKey: queryKeys.salesExchanges.all });
  qc.invalidateQueries({ queryKey: queryKeys.salesReturns.all });
  qc.invalidateQueries({ queryKey: queryKeys.sales.all });
  qc.invalidateQueries({ queryKey: queryKeys.posSessions.all });
  qc.invalidateQueries({ queryKey: queryKeys.stockBalances.all });
  qc.invalidateQueries({ queryKey: queryKeys.stockMovements.all });
  qc.invalidateQueries({ queryKey: queryKeys.customers.all });
  qc.invalidateQueries({ queryKey: queryKeys.customerTransactions.all });
  if (id) qc.invalidateQueries({ queryKey: queryKeys.salesExchanges.detail(id) });
};

export const useSalesExchanges = (params = {}, options = {}) =>
  useQuery({
    queryKey: queryKeys.salesExchanges.list(params),
    queryFn: () => service.getSalesExchanges(params),
    placeholderData: (prev) => prev,
    enabled: options.enabled !== false,
    ...options,
  });

export const useSalesExchangeStats = (params = {}, options = {}) =>
  useQuery({
    queryKey: queryKeys.salesExchanges.stats(params),
    queryFn: () => service.getSalesExchangeStats(params),
    enabled: options.enabled !== false,
    ...options,
  });

export const useSalesExchange = (id, options = {}) =>
  useQuery({
    queryKey: queryKeys.salesExchanges.detail(id),
    queryFn: () => service.getSalesExchangeById(id),
    enabled: Boolean(id) && options.enabled !== false,
    ...options,
  });

export const useCreateSalesExchange = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data) => service.createSalesExchange(data),
    onSuccess: () => invalidateExchangesGraph(qc),
  });
};

export const usePostSalesExchange = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }) => service.postSalesExchange(id, data),
    onSuccess: (_, variables) => invalidateExchangesGraph(qc, variables.id),
  });
};

export const useCancelSalesExchange = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id) => service.cancelSalesExchange(id),
    onSuccess: (_, id) => invalidateExchangesGraph(qc, id),
  });
};
