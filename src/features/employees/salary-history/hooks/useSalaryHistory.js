import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "../../../../query/queryKeys.js";
import * as salaryService from "../services/salaryHistoryService.js";

export const useSalaryHistory = (params = {}, options = {}) =>
  useQuery({
    queryKey: queryKeys.employeeSalaryHistory.list(params),
    queryFn: () => salaryService.getSalaryHistory(params),
    placeholderData: (prev) => prev,
    enabled: options.enabled !== false,
    ...options,
  });

export const useAllSalaryHistory = (params = {}, options = {}) =>
  useQuery({
    queryKey: queryKeys.employeeSalaryHistory.allList(params),
    queryFn: () => salaryService.getAllSalaryHistory(params),
    enabled: options.enabled !== false,
    ...options,
  });

export const useSalaryStats = (params = {}, options = {}) =>
  useQuery({
    queryKey: queryKeys.employeeSalaryHistory.stats(params),
    queryFn: () => salaryService.getSalaryStats(params),
    enabled: options.enabled !== false,
    ...options,
  });

export const useSalaryHistoryByEmployee = (employeeId, options = {}) =>
  useQuery({
    queryKey: queryKeys.employeeSalaryHistory.byEmployee(employeeId),
    queryFn: () => salaryService.getSalaryHistoryByEmployee(employeeId),
    enabled: Boolean(employeeId) && options.enabled !== false,
    ...options,
  });

export const useCurrentEmployeeSalary = (employeeId, options = {}) =>
  useQuery({
    queryKey: queryKeys.employeeSalaryHistory.currentByEmployee(employeeId),
    queryFn: () => salaryService.getCurrentSalaryByEmployee(employeeId),
    enabled: Boolean(employeeId) && options.enabled !== false,
    ...options,
  });

export const useSalaryHistoryRecord = (id, options = {}) =>
  useQuery({
    queryKey: queryKeys.employeeSalaryHistory.detail(id),
    queryFn: () => salaryService.getSalaryHistoryById(id),
    enabled: Boolean(id) && options.enabled !== false,
    ...options,
  });

export const useCreateSalaryHistory = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data) => salaryService.createSalaryHistory(data),
    onSuccess: (_, variables) => {
      qc.invalidateQueries({ queryKey: queryKeys.employeeSalaryHistory.all });
      qc.invalidateQueries({ queryKey: queryKeys.employees.all });
      if (variables?.employee_id) {
        qc.invalidateQueries({
          queryKey: ["employees", "summary", String(variables.employee_id)],
        });
      }
    },
  });
};

export const useUpdateSalaryHistory = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }) => salaryService.updateSalaryHistory(id, data),
    onSuccess: (_, variables) => {
      qc.invalidateQueries({ queryKey: queryKeys.employeeSalaryHistory.all });
      qc.invalidateQueries({ queryKey: queryKeys.employeeSalaryHistory.detail(variables.id) });
      qc.invalidateQueries({ queryKey: queryKeys.employees.all });
      qc.invalidateQueries({ queryKey: ["employees", "summary"] });
    },
  });
};

export const useDeleteSalaryHistory = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id) => salaryService.deleteSalaryHistory(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.employeeSalaryHistory.all });
      qc.invalidateQueries({ queryKey: queryKeys.employees.all });
      qc.invalidateQueries({ queryKey: ["employees", "summary"] });
    },
  });
};
