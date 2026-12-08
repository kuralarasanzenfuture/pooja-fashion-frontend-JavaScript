import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "../../../../query/queryKeys.js";
import discountService from "../services/discountService.js";

/**
 * Fetch paginated & filtered discounts list
 */
export const useDiscounts = (params = {}, options = {}) => {
  return useQuery({
    queryKey: queryKeys.discounts.list(params),
    queryFn: () => discountService.getDiscounts(params),
    placeholderData: (previousData) => previousData,
    ...options,
  });
};

/**
 * Fetch all discounts unpaginated (for POS selectors / stacking simulator)
 */
export const useAllDiscounts = (params = {}, options = {}) => {
  return useQuery({
    queryKey: queryKeys.discounts.allList(params),
    queryFn: () => discountService.getAllDiscounts(params),
    ...options,
  });
};

/**
 * Fetch discount KPI & campaign lifecycle stats
 */
export const useDiscountStats = (params = {}, options = {}) => {
  return useQuery({
    queryKey: queryKeys.discounts.stats(params),
    queryFn: () => discountService.getDiscountStats(params),
    ...options,
  });
};

/**
 * Fetch single discount details by ID
 */
export const useDiscount = (id, options = {}) => {
  return useQuery({
    queryKey: queryKeys.discounts.detail(id),
    queryFn: () => discountService.getDiscountById(id),
    enabled: Boolean(id),
    ...options,
  });
};

/**
 * Fetch all discounts for a specific company
 */
export const useDiscountsByCompany = (companyId, params = {}, options = {}) => {
  return useQuery({
    queryKey: queryKeys.discounts.byCompany(companyId, params),
    queryFn: () => discountService.getDiscountsByCompanyId(companyId, params),
    enabled: Boolean(companyId),
    ...options,
  });
};

/**
 * Fetch discount by promo code
 */
export const useDiscountByCode = (discountCode, companyId = null, options = {}) => {
  return useQuery({
    queryKey: queryKeys.discounts.byCode(companyId, discountCode),
    queryFn: () => discountService.getDiscountByCode(discountCode, companyId),
    enabled: Boolean(discountCode),
    ...options,
  });
};

/**
 * Mutation: Create discount campaign
 */
export const useCreateDiscount = (options = {}) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data) => discountService.createDiscount(data),
    onSuccess: (data, variables) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.discounts.all });
      if (options.onSuccess) options.onSuccess(data, variables);
    },
    ...options,
  });
};

/**
 * Mutation: Update existing discount campaign
 */
export const useUpdateDiscount = (options = {}) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...data }) => discountService.updateDiscount(id, data),
    onSuccess: (data, variables) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.discounts.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.discounts.detail(variables.id) });
      if (options.onSuccess) options.onSuccess(data, variables);
    },
    ...options,
  });
};

/**
 * Mutation: Toggle discount active flag
 */
export const useUpdateDiscountStatus = (options = {}) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, is_active }) => discountService.updateDiscountStatus(id, is_active),
    onSuccess: (data, variables) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.discounts.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.discounts.detail(variables.id) });
      if (options.onSuccess) options.onSuccess(data, variables);
    },
    ...options,
  });
};

/**
 * Mutation: Delete discount campaign
 */
export const useDeleteDiscount = (options = {}) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id) => discountService.deleteDiscount(id),
    onSuccess: (data, variables) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.discounts.all });
      if (options.onSuccess) options.onSuccess(data, variables);
    },
    ...options,
  });
};

/**
 * Mutation: Seed standard apparel promotional discount campaigns
 */
export const useSeedDefaultDiscounts = (options = {}) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data) => discountService.seedDefaultDiscounts(data),
    onSuccess: (data, variables) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.discounts.all });
      if (options.onSuccess) options.onSuccess(data, variables);
    },
    ...options,
  });
};

/**
 * Mutation: Real-time single & stacked POS checkout discount calculator
 */
export const useCalculateDiscount = (options = {}) => {
  return useMutation({
    mutationFn: (data) => discountService.calculateDiscount(data),
    ...options,
  });
};

/**
 * Mutation: Lookup single discount by code cleanly on demand
 */
export const useLookupDiscountByCode = () => {
  return useMutation({
    mutationFn: ({ discountCode, companyId }) =>
      discountService.getDiscountByCode(discountCode, companyId),
  });
};

/**
 * Mutation: Check discount name uniqueness
 */
export const useCheckDiscountName = () => {
  return useMutation({
    mutationFn: (params) => discountService.checkDiscountNameExists(params),
  });
};

/**
 * Mutation: Check discount code uniqueness
 */
export const useCheckDiscountCode = () => {
  return useMutation({
    mutationFn: (params) => discountService.checkDiscountCodeExists(params),
  });
};
