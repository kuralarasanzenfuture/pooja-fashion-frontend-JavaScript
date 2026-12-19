import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "../../../../query/queryKeys.js";
import * as departmentService from "../services/departmentService.js";

export const useDepartments = (params = {}, options = {}) =>
  useQuery({
    queryKey: queryKeys.departments.list(params),
    queryFn: () => departmentService.getDepartments(params),
    placeholderData: (prev) => prev,
    enabled: options.enabled !== false,
    ...options,
  });

export const useAllDepartments = (params = {}, options = {}) =>
  useQuery({
    queryKey: queryKeys.departments.allList(params),
    queryFn: () => departmentService.getAllDepartments(params),
    enabled: options.enabled !== false,
    ...options,
  });

export const useDepartmentStats = (params = {}, options = {}) =>
  useQuery({
    queryKey: queryKeys.departments.stats(params),
    queryFn: () => departmentService.getDepartmentStats(params),
    enabled: options.enabled !== false,
    ...options,
  });

export const useDepartment = (id, options = {}) =>
  useQuery({
    queryKey: queryKeys.departments.detail(id),
    queryFn: () => departmentService.getDepartmentById(id),
    enabled: Boolean(id) && options.enabled !== false,
    ...options,
  });

export const useCreateDepartment = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data) => departmentService.createDepartment(data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.departments.all });
    },
  });
};

export const useSeedDefaultDepartments = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data) => departmentService.seedDefaultDepartments(data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.departments.all });
    },
  });
};

export const useUpdateDepartment = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }) => departmentService.updateDepartment(id, data),
    onSuccess: (_, variables) => {
      qc.invalidateQueries({ queryKey: queryKeys.departments.all });
      qc.invalidateQueries({ queryKey: queryKeys.departments.detail(variables.id) });
      qc.invalidateQueries({ queryKey: queryKeys.employeeDesignations.all });
    },
  });
};

export const useUpdateDepartmentStatus = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, is_active }) => departmentService.updateDepartmentStatus(id, is_active),
    onSuccess: (_, variables) => {
      qc.invalidateQueries({ queryKey: queryKeys.departments.all });
      qc.invalidateQueries({ queryKey: queryKeys.departments.detail(variables.id) });
      qc.invalidateQueries({ queryKey: queryKeys.employeeDesignations.all });
    },
  });
};

export const useDeleteDepartment = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id) => departmentService.deleteDepartment(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.departments.all });
      qc.invalidateQueries({ queryKey: queryKeys.employeeDesignations.all });
    },
  });
};
