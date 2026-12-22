import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "../../../../query/queryKeys.js";
import * as attendanceService from "../services/employeeAttendanceService.js";

export const useEmployeeAttendance = (params = {}, options = {}) =>
  useQuery({
    queryKey: queryKeys.employeeAttendance.list(params),
    queryFn: () => attendanceService.getAttendance(params),
    placeholderData: (prev) => prev,
    enabled: options.enabled !== false,
    ...options,
  });

export const useAllEmployeeAttendance = (params = {}, options = {}) =>
  useQuery({
    queryKey: queryKeys.employeeAttendance.allList(params),
    queryFn: () => attendanceService.getAllAttendance(params),
    enabled: options.enabled !== false,
    ...options,
  });

export const useEmployeeAttendanceStats = (params = {}, options = {}) =>
  useQuery({
    queryKey: queryKeys.employeeAttendance.stats(params),
    queryFn: () => attendanceService.getAttendanceStats(params),
    enabled: options.enabled !== false,
    ...options,
  });

export const useDailyAttendanceSummary = (params = {}, options = {}) =>
  useQuery({
    queryKey: queryKeys.employeeAttendance.daily(params),
    queryFn: () => attendanceService.getDailyAttendanceSummary(params),
    enabled: options.enabled !== false,
    ...options,
  });

export const useDailyAttendanceQueues = (params = {}, options = {}) =>
  useQuery({
    queryKey: queryKeys.employeeAttendance.dailyQueues(params),
    queryFn: () => attendanceService.getDailyAttendanceQueues(params),
    enabled: options.enabled !== false,
    ...options,
  });

export const useAttendanceByEmployee = (
  employeeId,
  params = {},
  options = {},
) =>
  useQuery({
    queryKey: queryKeys.employeeAttendance.byEmployee(employeeId, params),
    queryFn: () =>
      attendanceService.getAttendanceByEmployee(employeeId, params),
    enabled: Boolean(employeeId) && options.enabled !== false,
    ...options,
  });

export const useAttendanceRecord = (id, options = {}) =>
  useQuery({
    queryKey: queryKeys.employeeAttendance.detail(id),
    queryFn: () => attendanceService.getAttendanceById(id),
    enabled: Boolean(id) && options.enabled !== false,
    ...options,
  });

export const useCreateAttendance = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data) => attendanceService.createAttendance(data),
    onSuccess: (_, variables) => {
      qc.invalidateQueries({ queryKey: queryKeys.employeeAttendance.all });
      qc.invalidateQueries({ queryKey: queryKeys.employeeAttendanceLogs.all });
      qc.invalidateQueries({ queryKey: queryKeys.employees.all });
      if (variables?.employee_id) {
        qc.invalidateQueries({
          queryKey: ["employees", "summary", String(variables.employee_id)],
        });
      }
    },
  });
};

export const useBulkMarkAttendance = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data) => attendanceService.bulkMarkAttendance(data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.employeeAttendance.all });
      qc.invalidateQueries({ queryKey: queryKeys.employeeAttendanceLogs.all });
      qc.invalidateQueries({ queryKey: queryKeys.employees.all });
      qc.invalidateQueries({ queryKey: ["employees", "summary"] });
    },
  });
};

export const useManualLeaveOrHoliday = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data) => attendanceService.markManualLeaveOrHoliday(data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.employeeAttendance.all });
      qc.invalidateQueries({ queryKey: queryKeys.employeeAttendanceLogs.all });
      qc.invalidateQueries({ queryKey: queryKeys.employees.all });
      qc.invalidateQueries({ queryKey: ["employees", "summary"] });
    },
  });
};

export const useUpdateAttendance = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }) => attendanceService.updateAttendance(id, data),
    onSuccess: (_, variables) => {
      qc.invalidateQueries({ queryKey: queryKeys.employeeAttendance.all });
      qc.invalidateQueries({ queryKey: queryKeys.employeeAttendanceLogs.all });
      qc.invalidateQueries({
        queryKey: queryKeys.employeeAttendance.detail(variables.id),
      });
      qc.invalidateQueries({ queryKey: ["employees", "summary"] });
    },
  });
};

export const useDeleteAttendance = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id) => attendanceService.deleteAttendance(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.employeeAttendance.all });
      qc.invalidateQueries({ queryKey: queryKeys.employeeAttendanceLogs.all });
      qc.invalidateQueries({ queryKey: ["employees", "summary"] });
    },
  });
};

export const useManualCheckIn = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data) => attendanceService.manualCheckIn(data),
    onSuccess: (_, variables) => {
      qc.invalidateQueries({ queryKey: queryKeys.employeeAttendance.all });
      qc.invalidateQueries({ queryKey: queryKeys.employeeAttendanceLogs.all });
      qc.invalidateQueries({ queryKey: ["employees", "summary"] });
      if (variables?.employee_id) {
        qc.invalidateQueries({
          queryKey: ["employees", "summary", String(variables.employee_id)],
        });
      }
    },
  });
};

export const useManualCheckOut = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data) => attendanceService.manualCheckOut(data),
    onSuccess: (_, variables) => {
      qc.invalidateQueries({ queryKey: queryKeys.employeeAttendance.all });
      qc.invalidateQueries({ queryKey: queryKeys.employeeAttendanceLogs.all });
      qc.invalidateQueries({ queryKey: ["employees", "summary"] });
      if (variables?.employee_id) {
        qc.invalidateQueries({
          queryKey: ["employees", "summary", String(variables.employee_id)],
        });
      }
    },
  });
};
