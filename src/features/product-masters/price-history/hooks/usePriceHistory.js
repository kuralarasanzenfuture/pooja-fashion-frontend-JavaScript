import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "../../../../query/queryKeys.js";
import priceHistoryService from "../services/priceHistoryService.js";

/**
 * Global audit trail query (GET /product-master/product-prices/history)
 */
export const useGlobalPriceHistory = (params = {}, options = {}) => {
  return useQuery({
    queryKey: queryKeys.productPrices.history(params),
    queryFn: () => priceHistoryService.getGlobalPriceHistory(params),
    placeholderData: (previousData) => previousData,
    ...options,
  });
};

/**
 * Specific product_price_id timeline query (GET /product-master/product-prices/:id/history)
 */
export const usePriceHistoryByPriceId = (priceId, params = {}, options = {}) => {
  return useQuery({
    queryKey: queryKeys.productPrices.historyByPrice(priceId, params),
    queryFn: () => priceHistoryService.getPriceHistoryByPriceId(priceId, params),
    enabled: Boolean(priceId) && options.enabled !== false,
    ...options,
  });
};

/**
 * Linked live product price record query (GET /product-master/product-prices/:id)
 */
export const useProductPriceRecord = (priceId, options = {}) => {
  return useQuery({
    queryKey: queryKeys.productPrices.detail(priceId),
    queryFn: () => priceHistoryService.getProductPriceById(priceId),
    enabled: Boolean(priceId) && options.enabled !== false,
    ...options,
  });
};

/**
 * Mutation: Revise an active price record (automatically logs a new audit history entry)
 */
export const useReviseProductPrice = (options = {}) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...data }) => priceHistoryService.reviseProductPrice(id, data),
    onSuccess: (data, variables) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.productPrices.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.productVariants.all });
      if (options.onSuccess) options.onSuccess(data, variables);
    },
    ...options,
  });
};
