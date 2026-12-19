import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "../../../../query/queryKeys.js";
import * as employeeService from "../services/employeeService.js";

export const useEmployees = (params = {}, options = {}) =>
  useQuery({
    queryKey: queryKeys.employees.list(params),
    queryFn: () => employeeService.getEmployees(params),
    placeholderData: (prev) => prev,
    enabled: options.enabled !== false,
    ...options,
  });

export const useAllEmployees = (params = {}, options = {}) =>
  useQuery({
    queryKey: queryKeys.employees.allList(params),
    queryFn: () => employeeService.getAllEmployees(params),
    enabled: options.enabled !== false,
    ...options,
  });

export const useEmployeeStats = (params = {}, options = {}) =>
  useQuery({
    queryKey: queryKeys.employees.stats(params),
    queryFn: () => employeeService.getEmployeeStats(params),
    enabled: options.enabled !== false,
    ...options,
  });

export const useEmployee = (id, options = {}) =>
  useQuery({
    queryKey: queryKeys.employees.detail(id),
    queryFn: () => employeeService.getEmployeeById(id),
    enabled: Boolean(id) && options.enabled !== false,
    ...options,
  });

export const useEmployeeSummary = (id, params = {}, options = {}) =>
  useQuery({
    queryKey: queryKeys.employees.summary(
      id,
      params.reveal === true || params.reveal === "true" || params.include_sensitive === "true"
    ),
    queryFn: () => employeeService.getEmployeeSummary(id, params),
    enabled: Boolean(id) && options.enabled !== false,
    ...options,
  });

export const useCreateEmployee = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ data, photoFile = null }) => employeeService.createEmployee(data, photoFile),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.employees.all });
      qc.invalidateQueries({ queryKey: queryKeys.departments.all });
      qc.invalidateQueries({ queryKey: queryKeys.employeeDesignations.all });
    },
  });
};

export const useUpdateEmployee = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }) => employeeService.updateEmployee(id, data),
    onSuccess: (_, variables) => {
      qc.invalidateQueries({ queryKey: queryKeys.employees.all });
      qc.invalidateQueries({ queryKey: queryKeys.employees.detail(variables.id) });
      qc.invalidateQueries({ queryKey: ["employees", "summary", variables.id] });
      qc.invalidateQueries({ queryKey: queryKeys.departments.all });
      qc.invalidateQueries({ queryKey: queryKeys.employeeDesignations.all });
    },
  });
};

export const useUploadEmployeePhoto = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, photoFile, companyId = null }) =>
      employeeService.uploadEmployeePhoto(id, photoFile, companyId),
    onSuccess: (_, variables) => {
      qc.invalidateQueries({ queryKey: queryKeys.employees.all });
      qc.invalidateQueries({ queryKey: queryKeys.employees.detail(variables.id) });
      qc.invalidateQueries({ queryKey: ["employees", "summary", variables.id] });
    },
  });
};

export const useDeleteEmployeePhoto = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id) => employeeService.deleteEmployeePhoto(id),
    onSuccess: (_, id) => {
      qc.invalidateQueries({ queryKey: queryKeys.employees.all });
      qc.invalidateQueries({ queryKey: queryKeys.employees.detail(id) });
      qc.invalidateQueries({ queryKey: ["employees", "summary", id] });
    },
  });
};

export const useUpdateEmployeeStatus = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }) => employeeService.updateEmployeeStatus(id, data),
    onSuccess: (_, variables) => {
      qc.invalidateQueries({ queryKey: queryKeys.employees.all });
      qc.invalidateQueries({ queryKey: queryKeys.employees.detail(variables.id) });
      qc.invalidateQueries({ queryKey: ["employees", "summary", variables.id] });
    },
  });
};

export const useDeleteEmployee = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id) => employeeService.deleteEmployee(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.employees.all });
      qc.invalidateQueries({ queryKey: queryKeys.departments.all });
      qc.invalidateQueries({ queryKey: queryKeys.employeeDesignations.all });
    },
  });
};
