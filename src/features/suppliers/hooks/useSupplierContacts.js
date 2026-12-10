import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "../../../query/queryKeys.js";
import * as contactService from "../services/supplierContactService.js";

export const useSupplierContactsBySupplier = (supplierId, options = {}) =>
  useQuery({
    queryKey: queryKeys.supplierContacts.bySupplier(supplierId),
    queryFn: () => contactService.getSupplierContactsBySupplierId(supplierId),
    enabled: Boolean(supplierId) && options.enabled !== false,
    ...options,
  });

export const useCreateSupplierContact = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data) => contactService.createSupplierContact(data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.supplierContacts.all });
      qc.invalidateQueries({ queryKey: queryKeys.suppliers.all });
    },
  });
};

export const useUpdateSupplierContact = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }) => contactService.updateSupplierContact(id, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.supplierContacts.all });
      qc.invalidateQueries({ queryKey: queryKeys.suppliers.all });
    },
  });
};

export const useSetPrimarySupplierContact = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id) => contactService.setPrimarySupplierContact(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.supplierContacts.all });
      qc.invalidateQueries({ queryKey: queryKeys.suppliers.all });
    },
  });
};

export const useUpdateSupplierContactStatus = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, is_active }) => contactService.updateSupplierContactStatus(id, is_active),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.supplierContacts.all });
      qc.invalidateQueries({ queryKey: queryKeys.suppliers.all });
    },
  });
};

export const useDeleteSupplierContact = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id) => contactService.deleteSupplierContact(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.supplierContacts.all });
      qc.invalidateQueries({ queryKey: queryKeys.suppliers.all });
    },
  });
};

