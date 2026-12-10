import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "../../../query/queryKeys.js";
import * as docService from "../services/supplierDocumentService.js";

export const useSupplierDocumentsBySupplier = (supplierId, options = {}) =>
  useQuery({
    queryKey: queryKeys.supplierDocuments.bySupplier(supplierId),
    queryFn: () => docService.getSupplierDocumentsBySupplierId(supplierId),
    enabled: Boolean(supplierId) && options.enabled !== false,
    ...options,
  });

export const useCreateSupplierDocument = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data) => docService.createSupplierDocument(data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.supplierDocuments.all });
      qc.invalidateQueries({ queryKey: queryKeys.suppliers.all });
    },
  });
};

export const useUpdateSupplierDocument = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }) => docService.updateSupplierDocument(id, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.supplierDocuments.all });
      qc.invalidateQueries({ queryKey: queryKeys.suppliers.all });
    },
  });
};

export const useDeleteSupplierDocument = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id) => docService.deleteSupplierDocument(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.supplierDocuments.all });
      qc.invalidateQueries({ queryKey: queryKeys.suppliers.all });
    },
  });
};

