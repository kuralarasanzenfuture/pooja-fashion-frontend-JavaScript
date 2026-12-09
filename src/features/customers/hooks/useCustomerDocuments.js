import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "../../../query/queryKeys.js";
import * as docService from "../services/customerDocumentService.js";

export const useCustomerDocumentsByCustomer = (customerId, options = {}) =>
  useQuery({
    queryKey: queryKeys.customerDocuments.byCustomer(customerId),
    queryFn: () => docService.getCustomerDocumentsByCustomerId(customerId),
    enabled: Boolean(customerId) && options.enabled !== false,
    ...options,
  });

export const useCreateCustomerDocument = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload) => docService.createCustomerDocument(payload),
    onSuccess: (_, variables) => {
      qc.invalidateQueries({ queryKey: queryKeys.customerDocuments.all });
      if (variables?.customer_id) {
        qc.invalidateQueries({ queryKey: queryKeys.customers.summary(variables.customer_id) });
      }
    },
  });
};

export const useUpdateCustomerDocument = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }) => docService.updateCustomerDocument(id, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.customerDocuments.all });
      qc.invalidateQueries({ queryKey: queryKeys.customers.all });
    },
  });
};

export const useDeleteCustomerDocument = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id }) => docService.deleteCustomerDocument(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.customerDocuments.all });
      qc.invalidateQueries({ queryKey: queryKeys.customers.all });
    },
  });
};

