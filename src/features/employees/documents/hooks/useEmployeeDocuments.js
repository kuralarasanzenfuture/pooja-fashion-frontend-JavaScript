import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "../../../../query/queryKeys.js";
import * as docService from "../services/employeeDocumentService.js";

export const useEmployeeDocumentTypes = (options = {}) =>
  useQuery({
    queryKey: queryKeys.employeeDocuments.types,
    queryFn: () => docService.getEmployeeDocumentTypes(),
    staleTime: 30 * 60 * 1000,
    enabled: options.enabled !== false,
    ...options,
  });

export const useEmployeeDocuments = (params = {}, options = {}) =>
  useQuery({
    queryKey: queryKeys.employeeDocuments.list(params),
    queryFn: () => docService.getEmployeeDocuments(params),
    placeholderData: (prev) => prev,
    enabled: options.enabled !== false,
    ...options,
  });

export const useEmployeeDocumentsByEmployee = (employeeId, params = {}, options = {}) =>
  useQuery({
    queryKey: queryKeys.employeeDocuments.byEmployee(
      employeeId,
      params.reveal === true || params.reveal === "true"
    ),
    queryFn: () => docService.getEmployeeDocumentsByEmployee(employeeId, params),
    enabled: Boolean(employeeId) && options.enabled !== false,
    ...options,
  });

export const useCreateEmployeeDocument = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload) => docService.createEmployeeDocument(payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.employeeDocuments.all });
      qc.invalidateQueries({ queryKey: queryKeys.employees.all });
    },
  });
};

export const useUpdateEmployeeDocument = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data, file = null }) => docService.updateEmployeeDocument(id, data, file),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.employeeDocuments.all });
      qc.invalidateQueries({ queryKey: queryKeys.employees.all });
    },
  });
};

export const useVerifyEmployeeDocument = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }) => docService.verifyEmployeeDocument(id, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.employeeDocuments.all });
      qc.invalidateQueries({ queryKey: queryKeys.employees.all });
    },
  });
};

export const useDeleteEmployeeDocument = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id) => docService.deleteEmployeeDocument(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.employeeDocuments.all });
      qc.invalidateQueries({ queryKey: queryKeys.employees.all });
    },
  });
};
