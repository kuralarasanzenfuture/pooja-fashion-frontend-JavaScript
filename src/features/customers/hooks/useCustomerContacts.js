import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "../../../query/queryKeys.js";
import * as contactService from "../services/customerContactService.js";

export const useCustomerContactsByCustomer = (customerId, options = {}) =>
  useQuery({
    queryKey: queryKeys.customerContacts.byCustomer(customerId),
    queryFn: () => contactService.getCustomerContactsByCustomerId(customerId),
    enabled: Boolean(customerId) && options.enabled !== false,
    ...options,
  });

export const useCreateCustomerContact = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data) => contactService.createCustomerContact(data),
    onSuccess: (_, variables) => {
      qc.invalidateQueries({ queryKey: queryKeys.customerContacts.all });
      if (variables?.customer_id) {
        qc.invalidateQueries({ queryKey: queryKeys.customers.summary(variables.customer_id) });
      }
    },
  });
};

export const useUpdateCustomerContact = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }) => contactService.updateCustomerContact(id, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.customerContacts.all });
      qc.invalidateQueries({ queryKey: queryKeys.customers.all });
    },
  });
};

export const useSetPrimaryCustomerContact = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id) => contactService.setPrimaryCustomerContact(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.customerContacts.all });
    },
  });
};

export const useUpdateCustomerContactStatus = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, is_active }) => contactService.updateCustomerContactStatus(id, is_active),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.customerContacts.all });
    },
  });
};

export const useDeleteCustomerContact = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id }) => contactService.deleteCustomerContact(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.customerContacts.all });
      qc.invalidateQueries({ queryKey: queryKeys.customers.all });
    },
  });
};

