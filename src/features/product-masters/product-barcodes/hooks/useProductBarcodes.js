import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "../../../../query/queryKeys.js";
import barcodeService from "../services/barcodeService.js";

const invalidateBarcodeGraphs = (queryClient) => {
  queryClient.invalidateQueries({ queryKey: queryKeys.productBarcodes.all });
  queryClient.invalidateQueries({ queryKey: queryKeys.productVariants.all });
  queryClient.invalidateQueries({ queryKey: queryKeys.products.all });
};

export const useProductBarcodesList = (params = {}, options = {}) => {
  return useQuery({
    queryKey: queryKeys.productBarcodes.list(params),
    queryFn: () => barcodeService.getBarcodes(params),
    placeholderData: (prev) => prev,
    ...options,
  });
};

export const useScanBarcodeMutation = () => {
  return useMutation({
    mutationFn: ({ companyId, barcode }) => barcodeService.scanBarcode(companyId, barcode),
  });
};

export const useAutoGenerateBarcodeMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: barcodeService.autoGenerateBarcode,
    onSuccess: () => invalidateBarcodeGraphs(queryClient),
  });
};

export const useCreateBarcodeMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: barcodeService.createBarcode,
    onSuccess: () => invalidateBarcodeGraphs(queryClient),
  });
};

export const useUpdateBarcodeMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }) => barcodeService.updateBarcode(id, data),
    onSuccess: () => invalidateBarcodeGraphs(queryClient),
  });
};

export const useToggleBarcodeStatusMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, is_active }) => barcodeService.updateBarcodeStatus(id, is_active),
    onSuccess: () => invalidateBarcodeGraphs(queryClient),
  });
};

export const useSetPrimaryBarcodeMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id) => barcodeService.setPrimaryBarcode(id),
    onSuccess: () => invalidateBarcodeGraphs(queryClient),
  });
};

export const useDeleteBarcodeMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id) => barcodeService.deleteBarcode(id),
    onSuccess: () => invalidateBarcodeGraphs(queryClient),
  });
};
