import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "../../../../query/queryKeys.js";
import barcodeService from "../services/barcodeService.js";

const invalidateBarcodeGraphs = (queryClient) => {
  queryClient.invalidateQueries({ queryKey: queryKeys.productBarcodes.all });
  queryClient.invalidateQueries({ queryKey: queryKeys.productVariants.all });
  queryClient.invalidateQueries({ queryKey: queryKeys.products.all });
};

// =========================================================================
// Product Barcodes & Generator Hooks
// =========================================================================
export const useProductBarcodesList = (params = {}, options = {}) => {
  return useQuery({
    queryKey: queryKeys.productBarcodes.list(params),
    queryFn: () => barcodeService.getBarcodes(params),
    placeholderData: (prev) => prev,
    ...options,
  });
};

export const useMissingBarcodeVariants = (params = {}, options = {}) => {
  return useQuery({
    queryKey: queryKeys.productBarcodes.missingVariants(params),
    queryFn: () => barcodeService.getMissingVariants(params),
    placeholderData: (prev) => prev,
    ...options,
  });
};

export const useScanBarcodeMutation = () => {
  return useMutation({
    mutationFn: ({ companyId, barcode }) => barcodeService.scanBarcode(companyId, barcode),
  });
};

export const usePreviewBarcodeMutation = () => {
  return useMutation({
    mutationFn: barcodeService.previewGeneratedBarcode,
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

// =========================================================================
// Barcode Symbology Templates Hooks
// =========================================================================
export const useBarcodeTemplatesList = (params = {}, options = {}) => {
  return useQuery({
    queryKey: queryKeys.barcodeTemplates.list(params),
    queryFn: () => barcodeService.getBarcodeTemplates(params),
    placeholderData: (prev) => prev,
    ...options,
  });
};

export const useCreateBarcodeTemplateMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: barcodeService.createBarcodeTemplate,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.barcodeTemplates.all }),
  });
};

export const useUpdateBarcodeTemplateMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }) => barcodeService.updateBarcodeTemplate(id, data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.barcodeTemplates.all }),
  });
};

export const useSetDefaultBarcodeTemplateMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: barcodeService.setDefaultBarcodeTemplate,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.barcodeTemplates.all }),
  });
};

export const useSeedBarcodeTemplatesMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: barcodeService.seedBarcodeTemplates,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.barcodeTemplates.all }),
  });
};

export const useDeleteBarcodeTemplateMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: barcodeService.deleteBarcodeTemplate,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.barcodeTemplates.all }),
  });
};

// =========================================================================
// Label Layout Templates Hooks
// =========================================================================
export const useLabelTemplatesList = (params = {}, options = {}) => {
  return useQuery({
    queryKey: queryKeys.labelTemplates.list(params),
    queryFn: () => barcodeService.getLabelTemplates(params),
    placeholderData: (prev) => prev,
    ...options,
  });
};

export const useCreateLabelTemplateMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: barcodeService.createLabelTemplate,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.labelTemplates.all }),
  });
};

export const useUpdateLabelTemplateMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }) => barcodeService.updateLabelTemplate(id, data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.labelTemplates.all }),
  });
};

export const useSetDefaultLabelTemplateMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: barcodeService.setDefaultLabelTemplate,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.labelTemplates.all }),
  });
};

export const useSeedLabelTemplatesMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: barcodeService.seedLabelTemplates,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.labelTemplates.all }),
  });
};

export const useDeleteLabelTemplateMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: barcodeService.deleteLabelTemplate,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.labelTemplates.all }),
  });
};

// =========================================================================
// Print History Hooks
// =========================================================================
export const usePrintJobsList = (params = {}, options = {}) => {
  return useQuery({
    queryKey: queryKeys.barcodePrintJobs.list(params),
    queryFn: () => barcodeService.getPrintJobs(params),
    placeholderData: (prev) => prev,
    ...options,
  });
};

export const usePrintJobStats = (params = {}, options = {}) => {
  return useQuery({
    queryKey: queryKeys.barcodePrintJobs.stats(params),
    queryFn: () => barcodeService.getPrintJobStats(params),
    ...options,
  });
};

export const usePrintJobDetail = (id, options = {}) => {
  return useQuery({
    queryKey: queryKeys.barcodePrintJobs.detail(id),
    queryFn: () => barcodeService.getPrintJobById(id),
    enabled: Boolean(id),
    ...options,
  });
};

export const useCreatePrintJobMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: barcodeService.createPrintJob,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.barcodePrintJobs.all }),
  });
};

export const useReprintPrintJobMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: barcodeService.reprintPrintJob,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.barcodePrintJobs.all }),
  });
};

export const useDeletePrintJobMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: barcodeService.deletePrintJob,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.barcodePrintJobs.all }),
  });
};

export const useUpdatePrintJobStatusMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...payload }) => barcodeService.updatePrintJobStatus(id, payload),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.barcodePrintJobs.all }),
  });
};

// =========================================================================
// Barcode Printers Hooks
// =========================================================================
export const useBarcodePrintersList = (params = {}, options = {}) => {
  return useQuery({
    queryKey: queryKeys.barcodePrinters.list(params),
    queryFn: () => barcodeService.getBarcodePrinters(params),
    ...options,
  });
};

export const useSyncBarcodePrintersMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: barcodeService.syncDiscoveredPrinters,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.barcodePrinters.all }),
  });
};

export const useSetDefaultBarcodePrinterMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: barcodeService.setDefaultBarcodePrinter,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.barcodePrinters.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.barcodeSettings.all });
    },
  });
};

export const useDeleteBarcodePrinterMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: barcodeService.deleteBarcodePrinter,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.barcodePrinters.all }),
  });
};

// =========================================================================
// Barcode Settings Hooks
// =========================================================================
export const useBarcodeSettings = (companyId, options = {}) => {
  return useQuery({
    queryKey: queryKeys.barcodeSettings.detail(companyId || "default"),
    queryFn: () => barcodeService.getBarcodeSettings(companyId ? { company_id: companyId } : {}),
    ...options,
  });
};

export const useSaveBarcodeSettingsMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: barcodeService.saveBarcodeSettings,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.barcodeSettings.all }),
  });
};

export const useResetBarcodeSettingsMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: barcodeService.resetBarcodeSettings,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.barcodeSettings.all }),
  });
};
