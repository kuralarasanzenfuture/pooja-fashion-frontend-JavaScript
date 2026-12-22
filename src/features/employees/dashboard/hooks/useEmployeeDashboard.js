import { useQuery } from "@tanstack/react-query";
import { queryKeys } from "../../../../query/queryKeys.js";
import * as service from "../services/employeeDashboardService.js";

export const useEmployeeDashboardOverview = (params = {}, options = {}) =>
  useQuery({
    queryKey: queryKeys.employeeDashboard.overview(params),
    queryFn: () => service.getEmployeeDashboardOverview(params),
    placeholderData: (prev) => prev,
    staleTime: 1000 * 60,
    enabled: options.enabled !== false,
    ...options,
  });

export const useEmployeeDashboardSummary = (params = {}, options = {}) =>
  useQuery({
    queryKey: queryKeys.employeeDashboard.summary(params),
    queryFn: () => service.getEmployeeDashboardSummary(params),
    placeholderData: (prev) => prev,
    staleTime: 1000 * 60,
    enabled: options.enabled !== false,
    ...options,
  });

export const useEmployeeAttendanceTrend = (params = {}, options = {}) =>
  useQuery({
    queryKey: queryKeys.employeeDashboard.attendanceTrend(params),
    queryFn: () => service.getEmployeeAttendanceTrend(params),
    placeholderData: (prev) => prev,
    staleTime: 1000 * 60,
    enabled: options.enabled !== false,
    ...options,
  });

export const useEmployeeDepartmentsBreakdown = (params = {}, options = {}) =>
  useQuery({
    queryKey: queryKeys.employeeDashboard.departmentsBreakdown(params),
    queryFn: () => service.getEmployeeDepartmentsBreakdown(params),
    placeholderData: (prev) => prev,
    staleTime: 1000 * 60,
    enabled: options.enabled !== false,
    ...options,
  });

export const useEmployeeBranchesBreakdown = (params = {}, options = {}) =>
  useQuery({
    queryKey: queryKeys.employeeDashboard.branchesBreakdown(params),
    queryFn: () => service.getEmployeeBranchesBreakdown(params),
    placeholderData: (prev) => prev,
    staleTime: 1000 * 60,
    enabled: options.enabled !== false,
    ...options,
  });

export const useEmployeeShiftsBreakdown = (params = {}, options = {}) =>
  useQuery({
    queryKey: queryKeys.employeeDashboard.shiftsBreakdown(params),
    queryFn: () => service.getEmployeeShiftsBreakdown(params),
    placeholderData: (prev) => prev,
    staleTime: 1000 * 60,
    enabled: options.enabled !== false,
    ...options,
  });

export const useEmployeeHrAlerts = (params = {}, options = {}) =>
  useQuery({
    queryKey: queryKeys.employeeDashboard.alerts(params),
    queryFn: () => service.getEmployeeHrAlerts(params),
    placeholderData: (prev) => prev,
    staleTime: 1000 * 60,
    enabled: options.enabled !== false,
    ...options,
  });
