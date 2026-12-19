import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "../../../../query/queryKeys.js";
import * as designationService from "../services/employeeDesignationService.js";

export const useDesignations = (params = {}, options = {}) =>
  useQuery({
    queryKey: queryKeys.employeeDesignations.list(params),
    queryFn: () => designationService.getDesignations(params),
    placeholderData: (prev) => prev,
    enabled: options.enabled !== false,
    ...options,
  });

export const useAllDesignations = (params = {}, options = {}) =>
  useQuery({
    queryKey: queryKeys.employeeDesignations.allList(params),
    queryFn: () => designationService.getAllDesignations(params),
    enabled: options.enabled !== false,
    ...options,
  });

export const useDesignationsByDepartment = (departmentId, options = {}) =>
  useQuery({
    queryKey: queryKeys.employeeDesignations.byDepartment(departmentId),
    queryFn: () => designationService.getDesignationsByDepartment(departmentId),
    enabled: Boolean(departmentId) && options.enabled !== false,
    ...options,
  });

export const useDesignationStats = (params = {}, options = {}) =>
  useQuery({
    queryKey: queryKeys.employeeDesignations.stats(params),
    queryFn: () => designationService.getDesignationStats(params),
    enabled: options.enabled !== false,
    ...options,
  });

export const useDesignation = (id, options = {}) =>
  useQuery({
    queryKey: queryKeys.employeeDesignations.detail(id),
    queryFn: () => designationService.getDesignationById(id),
    enabled: Boolean(id) && options.enabled !== false,
    ...options,
  });

export const useCreateDesignation = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data) => designationService.createDesignation(data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.employeeDesignations.all });
      qc.invalidateQueries({ queryKey: queryKeys.departments.all });
    },
  });
};

export const useSeedDefaultDesignations = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data) => designationService.seedDefaultDesignations(data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.employeeDesignations.all });
      qc.invalidateQueries({ queryKey: queryKeys.departments.all });
    },
  });
};

export const useUpdateDesignation = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }) => designationService.updateDesignation(id, data),
    onSuccess: (_, variables) => {
      qc.invalidateQueries({ queryKey: queryKeys.employeeDesignations.all });
      qc.invalidateQueries({ queryKey: queryKeys.employeeDesignations.detail(variables.id) });
      qc.invalidateQueries({ queryKey: queryKeys.departments.all });
    },
  });
};

export const useUpdateDesignationStatus = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, is_active }) => designationService.updateDesignationStatus(id, is_active),
    onSuccess: (_, variables) => {
      qc.invalidateQueries({ queryKey: queryKeys.employeeDesignations.all });
      qc.invalidateQueries({ queryKey: queryKeys.employeeDesignations.detail(variables.id) });
    },
  });
};

export const useDeleteDesignation = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id) => designationService.deleteDesignation(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.employeeDesignations.all });
      qc.invalidateQueries({ queryKey: queryKeys.departments.all });
    },
  });
};
