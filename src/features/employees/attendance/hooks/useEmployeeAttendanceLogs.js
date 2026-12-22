import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "../../../../query/queryKeys.js";
import * as logService from "../services/employeeAttendanceLogService.js";

export const useEmployeeAttendanceLogs = (params = {}, options = {}) =>
  useQuery({
    queryKey: queryKeys.employeeAttendanceLogs.list(params),
    queryFn: () => logService.getAttendanceLogs(params),
    placeholderData: (prev) => prev,
    enabled: options.enabled !== false,
    ...options,
  });

export const useAllEmployeeAttendanceLogs = (params = {}, options = {}) =>
  useQuery({
    queryKey: queryKeys.employeeAttendanceLogs.allList(params),
    queryFn: () => logService.getAllAttendanceLogs(params),
    enabled: options.enabled !== false,
    ...options,
  });

export const useEmployeeAttendanceLogStats = (params = {}, options = {}) =>
  useQuery({
    queryKey: queryKeys.employeeAttendanceLogs.stats(params),
    queryFn: () => logService.getAttendanceLogStats(params),
    enabled: options.enabled !== false,
    ...options,
  });

export const useAttendanceLogsByEmployee = (employeeId, params = {}, options = {}) =>
  useQuery({
    queryKey: queryKeys.employeeAttendanceLogs.byEmployee(employeeId, params),
    queryFn: () => logService.getAttendanceLogsByEmployee(employeeId, params),
    enabled: Boolean(employeeId) && options.enabled !== false,
    ...options,
  });

export const usePunchAttendance = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data) => logService.punchAttendance(data),
    onSuccess: (_, variables) => {
      qc.invalidateQueries({ queryKey: queryKeys.employeeAttendanceLogs.all });
      qc.invalidateQueries({ queryKey: queryKeys.employeeAttendance.all });
      qc.invalidateQueries({ queryKey: ["employees", "summary"] });
      if (variables?.employee_id) {
        qc.invalidateQueries({
          queryKey: ["employees", "summary", String(variables.employee_id)],
        });
      }
    },
  });
};

export const useSyncDevicePunchLogs = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data) => logService.syncDevicePunchLogs(data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.employeeAttendanceLogs.all });
      qc.invalidateQueries({ queryKey: queryKeys.employeeAttendance.all });
      qc.invalidateQueries({ queryKey: ["employees", "summary"] });
    },
  });
};

export const useDeleteAttendanceLog = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id) => logService.deleteAttendanceLog(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.employeeAttendanceLogs.all });
      qc.invalidateQueries({ queryKey: queryKeys.employeeAttendance.all });
      qc.invalidateQueries({ queryKey: ["employees", "summary"] });
    },
  });
};
