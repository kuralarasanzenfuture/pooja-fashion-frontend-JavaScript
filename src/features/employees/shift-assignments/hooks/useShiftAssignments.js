import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "../../../../query/queryKeys.js";
import * as assignmentService from "../services/shiftAssignmentService.js";

export const useShiftAssignments = (params = {}, options = {}) =>
  useQuery({
    queryKey: queryKeys.employeeShiftAssignments.list(params),
    queryFn: () => assignmentService.getShiftAssignments(params),
    placeholderData: (prev) => prev,
    enabled: options.enabled !== false,
    ...options,
  });

export const useAllShiftAssignments = (params = {}, options = {}) =>
  useQuery({
    queryKey: queryKeys.employeeShiftAssignments.allList(params),
    queryFn: () => assignmentService.getAllShiftAssignments(params),
    enabled: options.enabled !== false,
    ...options,
  });

export const useShiftAssignmentStats = (params = {}, options = {}) =>
  useQuery({
    queryKey: queryKeys.employeeShiftAssignments.stats(params),
    queryFn: () => assignmentService.getShiftAssignmentStats(params),
    enabled: options.enabled !== false,
    ...options,
  });

export const useShiftAssignmentsByEmployee = (employeeId, options = {}) =>
  useQuery({
    queryKey: queryKeys.employeeShiftAssignments.byEmployee(employeeId),
    queryFn: () => assignmentService.getShiftAssignmentsByEmployee(employeeId),
    enabled: Boolean(employeeId) && options.enabled !== false,
    ...options,
  });

export const useShiftAssignmentsByShift = (shiftId, options = {}) =>
  useQuery({
    queryKey: queryKeys.employeeShiftAssignments.byShift(shiftId),
    queryFn: () => assignmentService.getShiftAssignmentsByShift(shiftId),
    enabled: Boolean(shiftId) && options.enabled !== false,
    ...options,
  });

export const useShiftAssignment = (id, options = {}) =>
  useQuery({
    queryKey: queryKeys.employeeShiftAssignments.detail(id),
    queryFn: () => assignmentService.getShiftAssignmentById(id),
    enabled: Boolean(id) && options.enabled !== false,
    ...options,
  });

export const useCreateShiftAssignment = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data) => assignmentService.createShiftAssignment(data),
    onSuccess: (_, variables) => {
      qc.invalidateQueries({ queryKey: queryKeys.employeeShiftAssignments.all });
      qc.invalidateQueries({ queryKey: queryKeys.employeeShifts.all });
      qc.invalidateQueries({ queryKey: queryKeys.employees.all });
      if (variables?.employee_id) {
        qc.invalidateQueries({
          queryKey: ["employees", "summary", String(variables.employee_id)],
        });
      }
    },
  });
};

export const useUpdateShiftAssignment = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }) => assignmentService.updateShiftAssignment(id, data),
    onSuccess: (_, variables) => {
      qc.invalidateQueries({ queryKey: queryKeys.employeeShiftAssignments.all });
      qc.invalidateQueries({ queryKey: queryKeys.employeeShiftAssignments.detail(variables.id) });
      qc.invalidateQueries({ queryKey: queryKeys.employeeShifts.all });
      qc.invalidateQueries({ queryKey: queryKeys.employees.all });
      qc.invalidateQueries({ queryKey: ["employees", "summary"] });
    },
  });
};

export const useUpdateShiftAssignmentStatus = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }) => assignmentService.updateShiftAssignmentStatus(id, data),
    onSuccess: (_, variables) => {
      qc.invalidateQueries({ queryKey: queryKeys.employeeShiftAssignments.all });
      qc.invalidateQueries({ queryKey: queryKeys.employeeShiftAssignments.detail(variables.id) });
      qc.invalidateQueries({ queryKey: queryKeys.employeeShifts.all });
      qc.invalidateQueries({ queryKey: queryKeys.employees.all });
      qc.invalidateQueries({ queryKey: ["employees", "summary"] });
    },
  });
};

export const useDeleteShiftAssignment = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id) => assignmentService.deleteShiftAssignment(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.employeeShiftAssignments.all });
      qc.invalidateQueries({ queryKey: queryKeys.employeeShifts.all });
      qc.invalidateQueries({ queryKey: queryKeys.employees.all });
      qc.invalidateQueries({ queryKey: ["employees", "summary"] });
    },
  });
};
