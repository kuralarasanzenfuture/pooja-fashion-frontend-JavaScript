import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "../../../query/queryKeys.js";
import * as service from "../services/paymentMethodService.js";

const invalidateMethods = (qc, id = null) => {
  qc.invalidateQueries({ queryKey: queryKeys.paymentMethods.all });
  if (id) qc.invalidateQueries({ queryKey: queryKeys.paymentMethods.detail(id) });
};

export const usePaymentMethods = (params = {}, options = {}) =>
  useQuery({
    queryKey: queryKeys.paymentMethods.list(params),
    queryFn: () => service.getPaymentMethods(params),
    placeholderData: (prev) => prev,
    enabled: options.enabled !== false,
    ...options,
  });

export const useAllPaymentMethods = (params = {}, options = {}) =>
  useQuery({
    queryKey: queryKeys.paymentMethods.allList(params),
    queryFn: () => service.getAllPaymentMethods(params),
    staleTime: 1000 * 60 * 5,
    enabled: options.enabled !== false,
    ...options,
  });

export const useSeedDefaultPaymentMethods = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data) => service.seedDefaultPaymentMethods(data),
    onSuccess: () => invalidateMethods(qc),
  });
};

export const useCreatePaymentMethod = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data) => service.createPaymentMethod(data),
    onSuccess: () => invalidateMethods(qc),
  });
};

export const useUpdatePaymentMethod = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }) => service.updatePaymentMethod(id, data),
    onSuccess: (_, variables) => invalidateMethods(qc, variables.id),
  });
};

export const useUpdatePaymentMethodStatus = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, is_active }) => service.updatePaymentMethodStatus(id, is_active),
    onSuccess: (_, variables) => invalidateMethods(qc, variables.id),
  });
};

export const useDeletePaymentMethod = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id) => service.deletePaymentMethod(id),
    onSuccess: () => invalidateMethods(qc),
  });
};
