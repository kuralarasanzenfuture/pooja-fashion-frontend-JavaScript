import { useQuery } from "@tanstack/react-query";
import { queryKeys } from "../../../../query/queryKeys.js";
import * as service from "../services/attendanceReportService.js";

export const useAttendanceReportSummary = (params = {}, options = {}) =>
  useQuery({
    queryKey: queryKeys.attendanceReports.summary(params),
    queryFn: () => service.getAttendanceReportSummary(params),
    placeholderData: (prev) => prev,
    staleTime: 1000 * 60,
    enabled: options.enabled !== false,
    ...options,
  });

export const useEmployeeSummaryReport = (params = {}, options = {}) =>
  useQuery({
    queryKey: queryKeys.attendanceReports.employeeSummary(params),
    queryFn: () => service.getEmployeeSummaryReport(params),
    placeholderData: (prev) => prev,
    staleTime: 1000 * 60,
    enabled: options.enabled !== false,
    ...options,
  });

export const useDailyRegisterReport = (params = {}, options = {}) =>
  useQuery({
    queryKey: queryKeys.attendanceReports.dailyRegister(params),
    queryFn: () => service.getDailyRegisterReport(params),
    placeholderData: (prev) => prev,
    staleTime: 1000 * 60,
    enabled: options.enabled !== false,
    ...options,
  });

export const useLateOvertimeReport = (params = {}, options = {}) =>
  useQuery({
    queryKey: queryKeys.attendanceReports.lateOvertime(params),
    queryFn: () => service.getLateOvertimeReport(params),
    placeholderData: (prev) => prev,
    staleTime: 1000 * 60,
    enabled: options.enabled !== false,
    ...options,
  });

export const useDepartmentBranchReport = (params = {}, options = {}) =>
  useQuery({
    queryKey: queryKeys.attendanceReports.departmentSummary(params),
    queryFn: () => service.getDepartmentBranchReport(params),
    placeholderData: (prev) => prev,
    staleTime: 1000 * 60,
    enabled: options.enabled !== false,
    ...options,
  });

export const useMonthlyMusterSheet = (params = {}, options = {}) =>
  useQuery({
    queryKey: queryKeys.attendanceReports.monthlySheet(params),
    queryFn: () => service.getMonthlyMusterSheet(params),
    placeholderData: (prev) => prev,
    staleTime: 1000 * 60,
    enabled: options.enabled !== false,
    ...options,
  });

export const usePunchExceptionsReport = (params = {}, options = {}) =>
  useQuery({
    queryKey: queryKeys.attendanceReports.punchExceptions(params),
    queryFn: () => service.getPunchExceptionsReport(params),
    placeholderData: (prev) => prev,
    staleTime: 1000 * 60,
    enabled: options.enabled !== false,
    ...options,
  });
