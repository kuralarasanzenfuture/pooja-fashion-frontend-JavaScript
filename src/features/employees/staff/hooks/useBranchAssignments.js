import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "../../../../query/queryKeys.js";
import * as service from "../services/branchAssignmentService.js";

export const useEmployeeBranchAssignments = (employeeId, options = {}) =>
  useQuery({
    queryKey: queryKeys.employeeBranchAssignments.byEmployee(employeeId),
    queryFn: () => service.getBranchAssignmentsByEmployee(employeeId),
    enabled: Boolean(employeeId) && options.enabled !== false,
    ...options,
  });

export const useCreateBranchAssignment = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data) => service.createBranchAssignment(data),
    onSuccess: (_, variables) => {
      qc.invalidateQueries({ queryKey: queryKeys.employeeBranchAssignments.all });
      qc.invalidateQueries({ queryKey: queryKeys.employees.all });
      if (variables?.employee_id) {
        qc.invalidateQueries({
          queryKey: ["employees", "summary", String(variables.employee_id)],
        });
      }
    },
  });
};

export const useUpdateBranchAssignment = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }) => service.updateBranchAssignment(id, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.employeeBranchAssignments.all });
      qc.invalidateQueries({ queryKey: queryKeys.employees.all });
    },
  });
};

export const useSetPrimaryBranchAssignment = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id) => service.setPrimaryBranchAssignment(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.employeeBranchAssignments.all });
      qc.invalidateQueries({ queryKey: queryKeys.employees.all });
    },
  });
};

export const useUpdateBranchAssignmentStatus = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }) => service.updateBranchAssignmentStatus(id, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.employeeBranchAssignments.all });
      qc.invalidateQueries({ queryKey: queryKeys.employees.all });
    },
  });
};

export const useDeleteBranchAssignment = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id) => service.deleteBranchAssignment(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.employeeBranchAssignments.all });
      qc.invalidateQueries({ queryKey: queryKeys.employees.all });
    },
  });
};
