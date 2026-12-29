import { useQuery } from "@tanstack/react-query";
import { queryKeys } from "../../../query/queryKeys.js";
import * as service from "../services/salesReportService.js";

export const useSalesByProductReport = (params = {}, options = {}) =>
  useQuery({
    queryKey: queryKeys.salesReports.product(params),
    queryFn: () => service.getSalesByProductReport(params),
    placeholderData: (prev) => prev,
    staleTime: 1000 * 60,
    enabled: options.enabled !== false,
    ...options,
  });

export const useSalesByCategoryReport = (params = {}, options = {}) =>
  useQuery({
    queryKey: queryKeys.salesReports.category(params),
    queryFn: () => service.getSalesByCategoryReport(params),
    placeholderData: (prev) => prev,
    staleTime: 1000 * 60,
    enabled: options.enabled !== false,
    ...options,
  });

export const useSalesByBrandReport = (params = {}, options = {}) =>
  useQuery({
    queryKey: queryKeys.salesReports.brand(params),
    queryFn: () => service.getSalesByBrandReport(params),
    placeholderData: (prev) => prev,
    staleTime: 1000 * 60,
    enabled: options.enabled !== false,
    ...options,
  });

export const useSalesByEmployeeReport = (params = {}, options = {}) =>
  useQuery({
    queryKey: queryKeys.salesReports.employee(params),
    queryFn: () => service.getSalesByEmployeeReport(params),
    placeholderData: (prev) => prev,
    staleTime: 1000 * 60,
    enabled: options.enabled !== false,
    ...options,
  });

export const useMonthlySalesReport = (params = {}, options = {}) =>
  useQuery({
    queryKey: queryKeys.salesReports.monthly(params),
    queryFn: () => service.getMonthlySalesReport(params),
    placeholderData: (prev) => prev,
    staleTime: 1000 * 60,
    enabled: options.enabled !== false,
    ...options,
  });

export const useSalesByPaymentMethodReport = (params = {}, options = {}) =>
  useQuery({
    queryKey: queryKeys.salesReports.payment(params),
    queryFn: () => service.getSalesByPaymentMethodReport(params),
    placeholderData: (prev) => prev,
    staleTime: 1000 * 60,
    enabled: options.enabled !== false,
    ...options,
  });
