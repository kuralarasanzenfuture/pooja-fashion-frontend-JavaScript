import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "../../../../query/queryKeys.js";
import productDiscountService from "../services/productDiscountService.js";

const invalidateProductDiscountGraphs = (queryClient) => {
  queryClient.invalidateQueries({ queryKey: queryKeys.productDiscounts.all });
  queryClient.invalidateQueries({ queryKey: queryKeys.discounts.all });
  queryClient.invalidateQueries({ queryKey: queryKeys.products.all });
  queryClient.invalidateQueries({ queryKey: queryKeys.productVariants.all });
};

export const useProductDiscounts = (params = {}, options = {}) => {
  return useQuery({
    queryKey: queryKeys.productDiscounts.list(params),
    queryFn: () => productDiscountService.getProductDiscounts(params),
    placeholderData: (previousData) => previousData,
    ...options,
  });
};

export const useAllProductDiscounts = (params = {}, options = {}) => {
  return useQuery({
    queryKey: queryKeys.productDiscounts.allList(params),
    queryFn: () => productDiscountService.getAllProductDiscounts(params),
    ...options,
  });
};

export const useProductDiscountStats = (params = {}, options = {}) => {
  return useQuery({
    queryKey: queryKeys.productDiscounts.stats(params),
    queryFn: () => productDiscountService.getProductDiscountStats(params),
    ...options,
  });
};

export const useProductDiscount = (id, options = {}) => {
  return useQuery({
    queryKey: queryKeys.productDiscounts.detail(id),
    queryFn: () => productDiscountService.getProductDiscountById(id),
    enabled: Boolean(id),
    ...options,
  });
};

export const useProductDiscountsByCompany = (companyId, params = {}, options = {}) => {
  return useQuery({
    queryKey: queryKeys.productDiscounts.byCompany(companyId, params),
    queryFn: () => productDiscountService.getProductDiscountsByCompanyId(companyId, params),
    enabled: Boolean(companyId),
    ...options,
  });
};

export const useProductDiscountsByProduct = (productId, params = {}, options = {}) => {
  return useQuery({
    queryKey: queryKeys.productDiscounts.byProduct(productId, params),
    queryFn: () => productDiscountService.getProductDiscountsByProductId(productId, params),
    enabled: Boolean(productId),
    ...options,
  });
};

export const useProductDiscountsByVariant = (variantId, params = {}, options = {}) => {
  return useQuery({
    queryKey: queryKeys.productDiscounts.byVariant(variantId, params),
    queryFn: () => productDiscountService.getProductDiscountsByVariantId(variantId, params),
    enabled: Boolean(variantId),
    ...options,
  });
};

export const useProductDiscountsByDiscount = (discountId, params = {}, options = {}) => {
  return useQuery({
    queryKey: queryKeys.productDiscounts.byDiscount(discountId, params),
    queryFn: () => productDiscountService.getProductDiscountsByDiscountId(discountId, params),
    enabled: Boolean(discountId),
    ...options,
  });
};

export const useResolveProductDiscount = () => {
  return useMutation({
    mutationFn: (params) => productDiscountService.resolveEffectiveDiscount(params),
  });
};

export const useCreateProductDiscount = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: productDiscountService.createProductDiscount,
    onSuccess: () => invalidateProductDiscountGraphs(queryClient),
  });
};

export const useUpdateProductDiscount = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }) => productDiscountService.updateProductDiscount(id, data),
    onSuccess: (_, vars) => {
      invalidateProductDiscountGraphs(queryClient);
      if (vars?.id) {
        queryClient.invalidateQueries({ queryKey: queryKeys.productDiscounts.detail(vars.id) });
      }
    },
  });
};

export const useToggleProductDiscountStatus = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, is_active }) =>
      productDiscountService.updateProductDiscountStatus(id, is_active),
    onSuccess: () => invalidateProductDiscountGraphs(queryClient),
  });
};

export const useSetPrimaryProductDiscount = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id) => productDiscountService.setPrimaryProductDiscount(id),
    onSuccess: () => invalidateProductDiscountGraphs(queryClient),
  });
};

export const useBulkAssignProductDiscount = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: productDiscountService.bulkAssignProductDiscount,
    onSuccess: () => invalidateProductDiscountGraphs(queryClient),
  });
};

export const useDeleteProductDiscount = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id) => productDiscountService.deleteProductDiscount(id),
    onSuccess: () => invalidateProductDiscountGraphs(queryClient),
  });
};

