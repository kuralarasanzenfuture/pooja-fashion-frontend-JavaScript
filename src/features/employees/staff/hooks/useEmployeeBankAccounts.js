import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "../../../../query/queryKeys.js";
import * as service from "../services/employeeBankAccountService.js";

export const useEmployeeBankAccounts = (employeeId, params = {}, options = {}) =>
  useQuery({
    queryKey: queryKeys.employeeBankAccounts.byEmployee(
      employeeId,
      params.reveal === true || params.reveal === "true"
    ),
    queryFn: () => service.getEmployeeBankAccountsByEmployee(employeeId, params),
    enabled: Boolean(employeeId) && options.enabled !== false,
    ...options,
  });

export const useCreateEmployeeBankAccount = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data) => service.createEmployeeBankAccount(data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.employeeBankAccounts.all });
      qc.invalidateQueries({ queryKey: queryKeys.employees.all });
    },
  });
};

export const useUpdateEmployeeBankAccount = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }) => service.updateEmployeeBankAccount(id, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.employeeBankAccounts.all });
      qc.invalidateQueries({ queryKey: queryKeys.employees.all });
    },
  });
};

export const useSetPrimaryEmployeeBankAccount = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id) => service.setPrimaryEmployeeBankAccount(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.employeeBankAccounts.all });
      qc.invalidateQueries({ queryKey: queryKeys.employees.all });
    },
  });
};

export const useUpdateEmployeeBankAccountStatus = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, is_active }) => service.updateEmployeeBankAccountStatus(id, is_active),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.employeeBankAccounts.all });
      qc.invalidateQueries({ queryKey: queryKeys.employees.all });
    },
  });
};

export const useDeleteEmployeeBankAccount = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id) => service.deleteEmployeeBankAccount(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.employeeBankAccounts.all });
      qc.invalidateQueries({ queryKey: queryKeys.employees.all });
    },
  });
};
