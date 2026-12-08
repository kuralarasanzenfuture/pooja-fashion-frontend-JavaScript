import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "../../../../query/queryKeys.js";
import {
  getProducts,
  getProductById,
  getFullProductById,
  getProductByCode,
  createProduct,
  updateProduct,
  updateProductStatus,
  deleteProduct,
  getProductVariants,
  addProductVariant,
  getProductBarcodes,
  addProductBarcode,
  getProductImages,
  addProductImage,
  getProductPrices,
  addProductPrice,
  getProductTaxes,
  addProductTax,
} from "../services/productService.js";

/**
 * Hook to fetch paginated & filtered list of products
 * @param {Object} params
 * @param {Object} options
 */
export const useProducts = (params = {}, options = {}) => {
  return useQuery({
    queryKey: queryKeys.products.list(params),
    queryFn: () => getProducts(params),
    placeholderData: (previousData) => previousData,
    ...options,
  });
};

/**
 * Hook to fetch a single product by ID
 * @param {number|string} id
 * @param {Object} options
 */
export const useProduct = (id, options = {}) => {
  return useQuery({
    queryKey: queryKeys.products.detail(id),
    queryFn: () => getProductById(id, { full: options.full || false }),
    enabled: Boolean(id) && options.enabled !== false,
    ...options,
  });
};

/**
 * Hook to fetch complete composite product with all 6 tables populated
 * @param {number|string} id
 * @param {Object} options
 */
export const useFullProduct = (id, options = {}) => {
  return useQuery({
    queryKey: queryKeys.products.full(id),
    queryFn: () => getFullProductById(id),
    enabled: Boolean(id) && options.enabled !== false,
    ...options,
  });
};

/**
 * Hook to fetch product by company ID and product code
 * @param {number|string} companyId
 * @param {string} productCode
 * @param {Object} options
 */
export const useProductByCode = (companyId, productCode, options = {}) => {
  return useQuery({
    queryKey: queryKeys.products.byCode(companyId, productCode),
    queryFn: () => getProductByCode(companyId, productCode),
    enabled: Boolean(companyId) && Boolean(productCode) && options.enabled !== false,
    ...options,
  });
};

/**
 * Hook to create a new product
 * @param {Object} options
 */
export const useCreateProduct = (options = {}) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data) => createProduct(data),
    onSuccess: (data, variables, context) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.products.all });
      options.onSuccess?.(data, variables, context);
    },
    ...options,
  });
};

/**
 * Hook to update an existing product
 * @param {Object} options
 */
export const useUpdateProduct = (options = {}) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }) => updateProduct(id, data),
    onSuccess: (data, variables, context) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.products.all });
      if (variables?.id) {
        queryClient.invalidateQueries({ queryKey: queryKeys.products.detail(variables.id) });
        queryClient.invalidateQueries({ queryKey: queryKeys.products.full(variables.id) });
      }
      options.onSuccess?.(data, variables, context);
    },
    ...options,
  });
};

/**
 * Hook to toggle/update product status (with optimistic cache update)
 * @param {Object} options
 */
export const useUpdateProductStatus = (options = {}) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, isActive }) => updateProductStatus(id, isActive),
    onMutate: async ({ id, isActive }) => {
      await queryClient.cancelQueries({ queryKey: queryKeys.products.all });
      return { id, isActive };
    },
    onSuccess: (data, variables, context) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.products.all });
      if (variables?.id) {
        queryClient.invalidateQueries({ queryKey: queryKeys.products.detail(variables.id) });
        queryClient.invalidateQueries({ queryKey: queryKeys.products.full(variables.id) });
      }
      options.onSuccess?.(data, variables, context);
    },
    ...options,
  });
};

/**
 * Hook to delete a product
 * @param {Object} options
 */
export const useDeleteProduct = (options = {}) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id) => deleteProduct(id),
    onSuccess: (data, variables, context) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.products.all });
      options.onSuccess?.(data, variables, context);
    },
    ...options,
  });
};

/* -------------------------------------------------------------------------- */
/*                            SUB-RESOURCE HOOKS                              */
/* -------------------------------------------------------------------------- */

export const useProductVariants = (id, options = {}) => {
  return useQuery({
    queryKey: queryKeys.products.variants(id),
    queryFn: () => getProductVariants(id),
    enabled: Boolean(id) && options.enabled !== false,
    ...options,
  });
};

export const useAddProductVariant = (productId, options = {}) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (variantData) => addProductVariant(productId, variantData),
    onSuccess: (data, variables, context) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.products.variants(productId) });
      queryClient.invalidateQueries({ queryKey: queryKeys.products.full(productId) });
      queryClient.invalidateQueries({ queryKey: queryKeys.products.all });
      options.onSuccess?.(data, variables, context);
    },
    ...options,
  });
};

export const useProductBarcodes = (id, options = {}) => {
  return useQuery({
    queryKey: queryKeys.products.barcodes(id),
    queryFn: () => getProductBarcodes(id),
    enabled: Boolean(id) && options.enabled !== false,
    ...options,
  });
};

export const useAddProductBarcode = (productId, options = {}) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (barcodeData) => addProductBarcode(productId, barcodeData),
    onSuccess: (data, variables, context) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.products.barcodes(productId) });
      queryClient.invalidateQueries({ queryKey: queryKeys.products.full(productId) });
      options.onSuccess?.(data, variables, context);
    },
    ...options,
  });
};

export const useProductImages = (id, options = {}) => {
  return useQuery({
    queryKey: queryKeys.products.images(id),
    queryFn: () => getProductImages(id),
    enabled: Boolean(id) && options.enabled !== false,
    ...options,
  });
};

export const useAddProductImage = (productId, options = {}) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (imageData) => addProductImage(productId, imageData),
    onSuccess: (data, variables, context) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.products.images(productId) });
      queryClient.invalidateQueries({ queryKey: queryKeys.products.full(productId) });
      queryClient.invalidateQueries({ queryKey: queryKeys.products.all });
      options.onSuccess?.(data, variables, context);
    },
    ...options,
  });
};

export const useProductPrices = (id, options = {}) => {
  return useQuery({
    queryKey: queryKeys.products.prices(id),
    queryFn: () => getProductPrices(id),
    enabled: Boolean(id) && options.enabled !== false,
    ...options,
  });
};

export const useAddProductPrice = (productId, options = {}) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (priceData) => addProductPrice(productId, priceData),
    onSuccess: (data, variables, context) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.products.prices(productId) });
      queryClient.invalidateQueries({ queryKey: queryKeys.products.full(productId) });
      queryClient.invalidateQueries({ queryKey: queryKeys.products.all });
      options.onSuccess?.(data, variables, context);
    },
    ...options,
  });
};

export const useProductTaxes = (id, options = {}) => {
  return useQuery({
    queryKey: queryKeys.products.taxes(id),
    queryFn: () => getProductTaxes(id),
    enabled: Boolean(id) && options.enabled !== false,
    ...options,
  });
};

export const useAddProductTax = (productId, options = {}) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (taxData) => addProductTax(productId, taxData),
    onSuccess: (data, variables, context) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.products.taxes(productId) });
      queryClient.invalidateQueries({ queryKey: queryKeys.products.full(productId) });
      options.onSuccess?.(data, variables, context);
    },
    ...options,
  });
};

