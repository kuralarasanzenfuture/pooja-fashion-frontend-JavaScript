import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "../../../../query/queryKeys.js";
import * as shiftService from "../services/employeeShiftService.js";

export const useEmployeeShifts = (params = {}, options = {}) =>
  useQuery({
    queryKey: queryKeys.employeeShifts.list(params),
    queryFn: () => shiftService.getShifts(params),
    placeholderData: (prev) => prev,
    enabled: options.enabled !== false,
    ...options,
  });

export const useAllEmployeeShifts = (params = {}, options = {}) =>
  useQuery({
    queryKey: queryKeys.employeeShifts.allList(params),
    queryFn: () => shiftService.getAllShifts(params),
    enabled: options.enabled !== false,
    ...options,
  });

export const useEmployeeShiftStats = (params = {}, options = {}) =>
  useQuery({
    queryKey: queryKeys.employeeShifts.stats(params),
    queryFn: () => shiftService.getShiftStats(params),
    enabled: options.enabled !== false,
    ...options,
  });

export const useEmployeeShift = (id, options = {}) =>
  useQuery({
    queryKey: queryKeys.employeeShifts.detail(id),
    queryFn: () => shiftService.getShiftById(id),
    enabled: Boolean(id) && options.enabled !== false,
    ...options,
  });

export const useCreateEmployeeShift = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data) => shiftService.createShift(data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.employeeShifts.all });
    },
  });
};

export const useSeedDefaultShifts = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data) => shiftService.seedDefaultShifts(data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.employeeShifts.all });
    },
  });
};

export const useUpdateEmployeeShift = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }) => shiftService.updateShift(id, data),
    onSuccess: (_, variables) => {
      qc.invalidateQueries({ queryKey: queryKeys.employeeShifts.all });
      qc.invalidateQueries({ queryKey: queryKeys.employeeShifts.detail(variables.id) });
      qc.invalidateQueries({ queryKey: queryKeys.employeeShiftAssignments.all });
      qc.invalidateQueries({ queryKey: ["employees", "summary"] });
    },
  });
};

export const useUpdateEmployeeShiftStatus = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, is_active }) => shiftService.updateShiftStatus(id, is_active),
    onSuccess: (_, variables) => {
      qc.invalidateQueries({ queryKey: queryKeys.employeeShifts.all });
      qc.invalidateQueries({ queryKey: queryKeys.employeeShifts.detail(variables.id) });
      qc.invalidateQueries({ queryKey: queryKeys.employeeShiftAssignments.all });
    },
  });
};

export const useDeleteEmployeeShift = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id) => shiftService.deleteShift(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.employeeShifts.all });
      qc.invalidateQueries({ queryKey: queryKeys.employeeShiftAssignments.all });
    },
  });
};
