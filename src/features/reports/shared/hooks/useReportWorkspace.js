import { useMemo, useState } from "react";
import { useSelector } from "react-redux";
import { selectCurrentUser } from "../../../../redux/selectors/authSelectors.js";
import { useCompanies } from "../../../company/hooks/useCompanies.js";
import { useBranchesByCompany } from "../../../purchases/hooks/usePurchaseLookups.js";
import { useAllCustomers } from "../../../customers/hooks/useCustomers.js";
import { useAllSuppliers } from "../../../suppliers/hooks/useSuppliers.js";
import { useReportData } from "./useReports.js";
import {
  buildCompanyFilterOptions,
  extractEntity,
  extractList,
  extractMeta,
} from "../utils/reportFormatters.js";

/**
 * Shared state, multi-tenant scope, adaptive query params, and lookup loader for modular report pages.
 */
export function useReportWorkspace({
  endpoint,
  filterMeta = {},
  itemsKey = "items",
  defaultFilters = {},
} = {}) {
  const user = useSelector(selectCurrentUser);
  const roleCode = String(user?.roleCode || user?.role || "").toUpperCase();
  const userCompanyId = user?.companyId || user?.company_id || "";
  const canSelectCompany =
    (roleCode === "SUPERADMIN" || roleCode === "SUPER_ADMIN" || roleCode === "ADMIN") &&
    !userCompanyId;

  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(50);
  const [filters, setFilters] = useState({
    companyFilter: "",
    branchFilter: "",
    fromDate: "",
    toDate: "",
    search: "",
    year: new Date().getFullYear(),
    threshold: 10,
    deadDays: 90,
    days: 30,
    slowThreshold: 5,
    groupBy: "product",
    movementType: "",
    supplyType: "all",
    purchaseReturnStatus: "",
    settlementType: "",
    includeZero: false,
    includeZeroSales: true,
    selectedCustomerId: "",
    selectedSupplierId: "",
    ...defaultFilters,
  });

  const extraFilters = filterMeta?.extraFilters;
  const extraSet = useMemo(() => new Set(extraFilters || []), [extraFilters]);

  const activeCompanyScope = canSelectCompany
    ? filters.companyFilter
      ? Number(filters.companyFilter)
      : undefined
    : userCompanyId
    ? Number(userCompanyId)
    : undefined;

  const { data: companiesResp } = useCompanies(
    { limit: 100, status: "active" },
    { enabled: canSelectCompany }
  );
  const companyOptions = useMemo(() => buildCompanyFilterOptions(companiesResp), [companiesResp]);

  const branchCompanyId = activeCompanyScope || userCompanyId || "";
  const { data: branchResp } = useBranchesByCompany(branchCompanyId, {
    enabled: Boolean(branchCompanyId) && Boolean(filterMeta?.supportsBranch),
  });
  const branchOptions = useMemo(
    () => [
      { value: "", label: "All Branches" },
      ...extractList(branchResp, ["branches"]).map((b) => ({
        value: String(b.id),
        label: b.branch_name || b.branchName || b.name || `Branch #${b.id}`,
      })),
    ],
    [branchResp]
  );

  const { data: customersResp } = useAllCustomers(
    { ...(activeCompanyScope ? { company_id: activeCompanyScope } : {}) },
    { enabled: extraSet.has("customerSelect") }
  );
  const customerOptions = useMemo(
    () => [
      { value: "", label: "All Customers (Directory)" },
      ...extractList(customersResp, ["customers"]).map((c) => ({
        value: String(c.id),
        label: `${c.display_name || c.name} (${c.customer_code || `#${c.id}`})`,
      })),
    ],
    [customersResp]
  );

  const { data: suppliersResp } = useAllSuppliers(
    { ...(activeCompanyScope ? { company_id: activeCompanyScope } : {}) },
    { enabled: extraSet.has("supplierSelect") }
  );
  const supplierOptions = useMemo(
    () => [
      { value: "", label: "All Suppliers (Directory)" },
      ...extractList(suppliersResp, ["suppliers"]).map((s) => ({
        value: String(s.id),
        label: `${s.supplier_name || s.name} (${s.supplier_code || `#${s.id}`})`,
      })),
    ],
    [suppliersResp]
  );

  const handleChangeFilter = (key, val) => {
    setPage(1);
    if (key === "dateRange") {
      setFilters((p) => ({ ...p, fromDate: val.fromDate || "", toDate: val.toDate || "" }));
      return;
    }
    if (key === "companyFilter") {
      setFilters((p) => ({ ...p, companyFilter: val, branchFilter: "" }));
      return;
    }
    setFilters((p) => ({ ...p, [key]: val }));
  };

  const handleResetFilters = () => {
    setPage(1);
    setFilters((p) => ({
      ...p,
      companyFilter: "",
      branchFilter: "",
      fromDate: "",
      toDate: "",
      search: "",
      movementType: "",
      supplyType: "all",
      purchaseReturnStatus: "",
      settlementType: "",
      selectedCustomerId: "",
      selectedSupplierId: "",
    }));
  };

  const queryParams = useMemo(() => {
    const p = {
      timezone: "Asia/Kolkata",
      ...(activeCompanyScope ? { company_id: activeCompanyScope } : {}),
      ...(filterMeta?.supportsBranch && filters.branchFilter
        ? { branch_id: Number(filters.branchFilter) }
        : {}),
      ...(filterMeta?.supportsDateRange && filters.fromDate ? { from_date: filters.fromDate } : {}),
      ...(filterMeta?.supportsDateRange && filters.toDate ? { to_date: filters.toDate } : {}),
      ...(filterMeta?.supportsSearch && filters.search.trim()
        ? { search: filters.search.trim() }
        : {}),
      ...(filterMeta?.supportsPagination ? { page, limit } : {}),
    };
    if (extraSet.has("year")) p.year = filters.year;
    if (extraSet.has("threshold")) p.threshold = filters.threshold;
    if (extraSet.has("deadDays")) p.dead_days = filters.deadDays;
    if (extraSet.has("days")) p.days = filters.days;
    if (extraSet.has("slowThreshold")) p.slow_threshold = filters.slowThreshold;
    if (extraSet.has("includeZeroSales"))
      p.include_zero_sales = filters.includeZeroSales ? "true" : "false";
    if (extraSet.has("includeZero")) p.include_zero = filters.includeZero ? "true" : "false";
    if (extraSet.has("groupBy")) p.group_by = filters.groupBy;
    if (extraSet.has("movementType") && filters.movementType)
      p.movement_type = filters.movementType;
    if (extraSet.has("supplyType")) p.supply_type = filters.supplyType;
    if (extraSet.has("purchaseReturnStatus") && filters.purchaseReturnStatus)
      p.status = filters.purchaseReturnStatus;
    if (extraSet.has("settlementType") && filters.settlementType)
      p.settlement_type = filters.settlementType;
    if (extraSet.has("customerSelect") && filters.selectedCustomerId)
      p.customer_id = Number(filters.selectedCustomerId);
    if (extraSet.has("supplierSelect") && filters.selectedSupplierId)
      p.supplier_id = Number(filters.selectedSupplierId);
    return p;
  }, [activeCompanyScope, filterMeta, filters, page, limit, extraSet]);

  const {
    data: reportResp,
    isFetching,
    isError,
    error,
    refetch,
  } = useReportData(endpoint, queryParams);

  const payload = useMemo(() => extractEntity(reportResp) || {}, [reportResp]);
  const summary = useMemo(() => payload?.summary || {}, [payload]);
  const rows = useMemo(
    () => (Array.isArray(payload?.[itemsKey]) ? payload[itemsKey] : []),
    [payload, itemsKey]
  );
  const meta = useMemo(
    () => extractMeta(payload, page, limit, rows.length),
    [payload, page, limit, rows.length]
  );

  const hasFilters = Boolean(
    filters.companyFilter ||
      filters.branchFilter ||
      filters.fromDate ||
      filters.toDate ||
      filters.search ||
      filters.movementType ||
      filters.purchaseReturnStatus ||
      filters.settlementType ||
      filters.selectedCustomerId ||
      filters.selectedSupplierId ||
      (extraSet.has("supplyType") && filters.supplyType !== "all")
  );

  return {
    canSelectCompany,
    branchCompanyId,
    companyOptions,
    branchOptions,
    customerOptions,
    supplierOptions,
    filters,
    setFilters,
    page,
    setPage,
    limit,
    setLimit,
    handleChangeFilter,
    handleResetFilters,
    hasFilters,
    reportResp,
    payload,
    summary,
    rows,
    meta,
    isFetching,
    isError,
    error,
    refetch,
  };
}
