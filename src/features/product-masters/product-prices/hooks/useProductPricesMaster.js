import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "../../../../query/queryKeys.js";
import productPriceService from "../services/productPriceService.js";

const invalidatePriceGraphs = (queryClient) => {
  queryClient.invalidateQueries({ queryKey: queryKeys.productPrices.all });
  queryClient.invalidateQueries({ queryKey: queryKeys.productVariants.all });
  queryClient.invalidateQueries({ queryKey: queryKeys.products.all });
};

export const useProductPricesList = (params = {}, options = {}) => {
  return useQuery({
    queryKey: queryKeys.productPrices.list(params),
    queryFn: () => productPriceService.getPrices(params),
    placeholderData: (previousData) => previousData,
    ...options,
  });
};

export const useResolveCurrentPrice = () => {
  return useMutation({
    mutationFn: (params) => productPriceService.getCurrentPrice(params),
  });
};

export const useCreatePriceMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: productPriceService.createPrice,
    onSuccess: () => invalidatePriceGraphs(queryClient),
  });
};

export const useUpdatePriceMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }) => productPriceService.updatePrice(id, data),
    onSuccess: () => invalidatePriceGraphs(queryClient),
  });
};

export const useTogglePriceStatusMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, is_active, reason }) =>
      productPriceService.updatePriceStatus(id, { is_active, reason }),
    onSuccess: () => invalidatePriceGraphs(queryClient),
  });
};

export const useDeletePriceMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id) => productPriceService.deletePrice(id),
    onSuccess: () => invalidatePriceGraphs(queryClient),
  });
};
