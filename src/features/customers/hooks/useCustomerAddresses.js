import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "../../../query/queryKeys.js";
import * as addressService from "../services/customerAddressService.js";

export const useCustomerAddressesByCustomer = (customerId, options = {}) =>
  useQuery({
    queryKey: queryKeys.customerAddresses.byCustomer(customerId),
    queryFn: () => addressService.getCustomerAddressesByCustomerId(customerId),
    enabled: Boolean(customerId) && options.enabled !== false,
    ...options,
  });

export const useCreateCustomerAddress = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data) => addressService.createCustomerAddress(data),
    onSuccess: (_, variables) => {
      qc.invalidateQueries({ queryKey: queryKeys.customerAddresses.all });
      if (variables?.customer_id) {
        qc.invalidateQueries({ queryKey: queryKeys.customers.summary(variables.customer_id) });
      }
    },
  });
};

export const useUpdateCustomerAddress = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }) => addressService.updateCustomerAddress(id, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.customerAddresses.all });
      qc.invalidateQueries({ queryKey: queryKeys.customers.all });
    },
  });
};

export const useSetDefaultBillingAddress = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id) => addressService.setDefaultBillingAddress(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.customerAddresses.all });
      qc.invalidateQueries({ queryKey: queryKeys.customers.all });
    },
  });
};

export const useSetDefaultShippingAddress = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id) => addressService.setDefaultShippingAddress(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.customerAddresses.all });
      qc.invalidateQueries({ queryKey: queryKeys.customers.all });
    },
  });
};

export const useUpdateCustomerAddressStatus = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, is_active }) => addressService.updateCustomerAddressStatus(id, is_active),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.customerAddresses.all });
    },
  });
};

export const useDeleteCustomerAddress = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id }) => addressService.deleteCustomerAddress(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.customerAddresses.all });
      qc.invalidateQueries({ queryKey: queryKeys.customers.all });
    },
  });
};

