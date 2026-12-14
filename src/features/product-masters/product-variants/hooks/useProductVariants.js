import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "../../../../query/queryKeys.js";
import * as variantService from "../services/variantService.js";

const invalidateAllVariantGraphs = (queryClient) => {
  queryClient.invalidateQueries({ queryKey: queryKeys.productVariants.all });
  queryClient.invalidateQueries({ queryKey: queryKeys.variantItems.all });
  queryClient.invalidateQueries({ queryKey: queryKeys.productBarcodes.all });
  queryClient.invalidateQueries({ queryKey: queryKeys.productPrices.all });
  queryClient.invalidateQueries({ queryKey: queryKeys.productImages.all });
  queryClient.invalidateQueries({ queryKey: queryKeys.productTaxes.all });
  queryClient.invalidateQueries({ queryKey: queryKeys.products.all });
};

// ============================================================================
// VARIANT QUERIES & MUTATIONS
// ============================================================================

export const useProductVariants = (params = {}, options = {}) => {
  return useQuery({
    queryKey: queryKeys.productVariants.list(params),
    queryFn: () => variantService.getVariants(params),
    placeholderData: (prev) => prev,
    ...options,
  });
};

export const useProductVariant = (id, options = {}) => {
  return useQuery({
    queryKey: queryKeys.productVariants.detail(id),
    queryFn: () => variantService.getVariantById(id),
    enabled: Boolean(id),
    ...options,
  });
};

export const useFullProductVariant = (id, options = {}) => {
  return useQuery({
    queryKey: queryKeys.productVariants.full(id),
    queryFn: () => variantService.getFullVariantById(id),
    enabled: Boolean(id),
    ...options,
  });
};

export const useCreateProductVariant = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: variantService.createVariant,
    onSuccess: () => invalidateAllVariantGraphs(queryClient),
  });
};

export const useUpdateProductVariant = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }) => variantService.updateVariant(id, data),
    onSuccess: (_, variables) => {
      invalidateAllVariantGraphs(queryClient);
      if (variables?.id) {
        queryClient.invalidateQueries({ queryKey: queryKeys.productVariants.full(variables.id) });
      }
    },
  });
};

export const useUpdateProductVariantStatus = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, is_active }) => variantService.updateVariantStatus(id, is_active),
    onSuccess: () => invalidateAllVariantGraphs(queryClient),
  });
};

export const useSetDefaultProductVariant = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id) => variantService.setDefaultVariant(id),
    onSuccess: () => invalidateAllVariantGraphs(queryClient),
  });
};

export const useDeleteProductVariant = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id) => variantService.deleteVariant(id),
    onSuccess: () => invalidateAllVariantGraphs(queryClient),
  });
};

// ============================================================================
// VARIANT ITEMS (SIZE / UNIT SKUs)
// ============================================================================

export const useVariantItems = (variantId, options = {}) => {
  return useQuery({
    queryKey: queryKeys.variantItems.byVariant(variantId),
    queryFn: () => variantService.getVariantItemsByVariant(variantId),
    enabled: Boolean(variantId),
    ...options,
  });
};

export const useCreateVariantItem = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: variantService.createVariantItem,
    onSuccess: () => invalidateAllVariantGraphs(queryClient),
  });
};

export const useUpdateVariantItem = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }) => variantService.updateVariantItem(id, data),
    onSuccess: () => invalidateAllVariantGraphs(queryClient),
  });
};

export const useUpdateVariantItemStatus = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, is_active }) => variantService.updateVariantItemStatus(id, is_active),
    onSuccess: () => invalidateAllVariantGraphs(queryClient),
  });
};

export const useDeleteVariantItem = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id) => variantService.deleteVariantItem(id),
    onSuccess: () => invalidateAllVariantGraphs(queryClient),
  });
};

// ============================================================================
// BARCODES
// ============================================================================

export const useVariantBarcodes = (variantId, options = {}) => {
  return useQuery({
    queryKey: queryKeys.productBarcodes.byVariant(variantId),
    queryFn: () => variantService.getBarcodesByVariant(variantId),
    enabled: Boolean(variantId),
    ...options,
  });
};

export const useAutoGenerateBarcode = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: variantService.autoGenerateBarcode,
    onSuccess: () => invalidateAllVariantGraphs(queryClient),
  });
};

export const useCreateBarcode = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: variantService.createBarcode,
    onSuccess: () => invalidateAllVariantGraphs(queryClient),
  });
};

export const useUpdateBarcode = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }) => variantService.updateBarcode(id, data),
    onSuccess: () => invalidateAllVariantGraphs(queryClient),
  });
};

export const useUpdateBarcodeStatus = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, is_active }) => variantService.updateBarcodeStatus(id, is_active),
    onSuccess: () => invalidateAllVariantGraphs(queryClient),
  });
};

export const useSetPrimaryBarcode = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id) => variantService.setPrimaryBarcode(id),
    onSuccess: () => invalidateAllVariantGraphs(queryClient),
  });
};

export const useDeleteBarcode = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id) => variantService.deleteBarcode(id),
    onSuccess: () => invalidateAllVariantGraphs(queryClient),
  });
};

export const useScanBarcodeLookup = () => {
  return useMutation({
    mutationFn: ({ companyId, barcode }) => variantService.scanBarcode(companyId, barcode),
  });
};

// ============================================================================
// PRICES & AUDIT HISTORY
// ============================================================================

export const useVariantPrices = (params = {}, options = {}) => {
  return useQuery({
    queryKey: queryKeys.productPrices.list(params),
    queryFn: () => variantService.getPrices(params),
    placeholderData: (prev) => prev,
    ...options,
  });
};

export const useVariantPriceHistory = (params = {}, options = {}) => {
  return useQuery({
    queryKey: queryKeys.productPrices.history(params),
    queryFn: () => variantService.getPriceHistory(params),
    placeholderData: (prev) => prev,
    ...options,
  });
};

export const useCreateProductPrice = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: variantService.createPrice,
    onSuccess: () => invalidateAllVariantGraphs(queryClient),
  });
};

export const useUpdateProductPrice = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }) => variantService.updatePrice(id, data),
    onSuccess: () => invalidateAllVariantGraphs(queryClient),
  });
};

export const useUpdateProductPriceStatus = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, is_active, reason }) =>
      variantService.updatePriceStatus(id, { is_active, reason }),
    onSuccess: () => invalidateAllVariantGraphs(queryClient),
  });
};

export const useDeleteProductPrice = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id) => variantService.deletePrice(id),
    onSuccess: () => invalidateAllVariantGraphs(queryClient),
  });
};

// ============================================================================
// VARIANT IMAGES & TAXES
// ============================================================================

export const useVariantImages = (variantId, options = {}) => {
  return useQuery({
    queryKey: queryKeys.productImages.list({ variant_id: variantId, limit: 100 }),
    queryFn: () => variantService.getVariantImages(variantId),
    enabled: Boolean(variantId) && options.enabled !== false,
    ...options,
  });
};

export const useUploadVariantImage = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: variantService.uploadVariantImage,
    onSuccess: () => invalidateAllVariantGraphs(queryClient),
  });
};

export const useUpdateVariantImage = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }) => variantService.updateVariantImage(id, data),
    onSuccess: () => invalidateAllVariantGraphs(queryClient),
  });
};

export const useSetPrimaryVariantImage = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id) => variantService.setPrimaryImage(id),
    onSuccess: () => invalidateAllVariantGraphs(queryClient),
  });
};

export const useDeleteVariantImage = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id) => variantService.deleteImage(id),
    onSuccess: () => invalidateAllVariantGraphs(queryClient),
  });
};

export const useCreateVariantTax = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: variantService.createProductTax,
    onSuccess: () => invalidateAllVariantGraphs(queryClient),
  });
};

export const useSetPrimaryVariantTax = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id) => variantService.setPrimaryProductTax(id),
    onSuccess: () => invalidateAllVariantGraphs(queryClient),
  });
};

export const useDeleteVariantTax = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id) => variantService.deleteProductTax(id),
    onSuccess: () => invalidateAllVariantGraphs(queryClient),
  });
};
