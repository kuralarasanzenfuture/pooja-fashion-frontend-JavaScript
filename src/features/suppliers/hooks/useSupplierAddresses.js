import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "../../../query/queryKeys.js";
import * as addressService from "../services/supplierAddressService.js";

export const useSupplierAddressesBySupplier = (supplierId, options = {}) =>
  useQuery({
    queryKey: queryKeys.supplierAddresses.bySupplier(supplierId),
    queryFn: () => addressService.getSupplierAddressesBySupplierId(supplierId),
    enabled: Boolean(supplierId) && options.enabled !== false,
    ...options,
  });

export const useCreateSupplierAddress = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data) => addressService.createSupplierAddress(data),
    onSuccess: (_, variables) => {
      qc.invalidateQueries({ queryKey: queryKeys.supplierAddresses.all });
      if (variables?.supplier_id) {
        qc.invalidateQueries({
          queryKey: queryKeys.suppliers.summary(String(variables.supplier_id)),
        });
      }
      qc.invalidateQueries({ queryKey: queryKeys.suppliers.all });
    },
  });
};

export const useUpdateSupplierAddress = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }) => addressService.updateSupplierAddress(id, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.supplierAddresses.all });
      qc.invalidateQueries({ queryKey: queryKeys.suppliers.all });
    },
  });
};

export const useSetDefaultSupplierBillingAddress = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id) => addressService.setDefaultBillingAddress(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.supplierAddresses.all });
      qc.invalidateQueries({ queryKey: queryKeys.suppliers.all });
    },
  });
};

export const useSetDefaultSupplierShippingAddress = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id) => addressService.setDefaultShippingAddress(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.supplierAddresses.all });
      qc.invalidateQueries({ queryKey: queryKeys.suppliers.all });
    },
  });
};

export const useUpdateSupplierAddressStatus = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, is_active }) => addressService.updateSupplierAddressStatus(id, is_active),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.supplierAddresses.all });
      qc.invalidateQueries({ queryKey: queryKeys.suppliers.all });
    },
  });
};

export const useDeleteSupplierAddress = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id) => addressService.deleteSupplierAddress(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.supplierAddresses.all });
      qc.invalidateQueries({ queryKey: queryKeys.suppliers.all });
    },
  });
};

