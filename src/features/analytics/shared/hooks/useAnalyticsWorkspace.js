import { useMemo, useState } from "react";
import { useSelector } from "react-redux";
import { selectCurrentUser } from "../../../../redux/selectors/authSelectors.js";
import { useCompanies } from "../../../company/hooks/useCompanies.js";
import { useBranchesByCompany } from "../../../purchases/hooks/usePurchaseLookups.js";
import { buildCompanyFilterOptions, extractList } from "../utils/analyticsFormatters.js";

/**
 * Shared analytics filter state: multi-tenant Company/Branch isolation, lookback days & custom dates.
 */
export function useAnalyticsWorkspace({
  defaultDays = 30,
  supportsBranch = true,
  initialExtras = {},
} = {}) {
  const user = useSelector(selectCurrentUser);
  const roleCode = String(user?.roleCode || user?.role || "").toUpperCase();
  const userCompanyId = user?.companyId || user?.company_id || "";
  const canSelectCompany =
    (roleCode === "SUPERADMIN" || roleCode === "SUPER_ADMIN" || roleCode === "ADMIN") &&
    !userCompanyId;

  const [companyFilter, setCompanyFilter] = useState("");
  const [branchFilter, setBranchFilter] = useState("");
  const [days, setDays] = useState(defaultDays);
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [search, setSearch] = useState("");
  const [extras, setExtras] = useState(initialExtras);

  const activeCompanyScope = canSelectCompany
    ? companyFilter
      ? Number(companyFilter)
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
    enabled: Boolean(branchCompanyId) && Boolean(supportsBranch),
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

  const baseParams = useMemo(
    () => ({
      timezone: "Asia/Kolkata",
      ...(activeCompanyScope ? { company_id: activeCompanyScope } : {}),
      ...(supportsBranch && branchFilter ? { branch_id: Number(branchFilter) } : {}),
      ...(fromDate ? { from_date: fromDate } : { days }),
      ...(toDate ? { to_date: toDate } : {}),
      ...(search.trim() ? { search: search.trim() } : {}),
    }),
    [activeCompanyScope, supportsBranch, branchFilter, fromDate, toDate, days, search]
  );

  const updateExtra = (key, value) => {
    setExtras((prev) => ({ ...prev, [key]: value }));
  };

  const selectDaysPreset = (nextDays) => {
    setFromDate("");
    setToDate("");
    setDays(Number(nextDays || 30));
  };

  const applyDateRange = (range = {}) => {
    setFromDate(range.fromDate || "");
    setToDate(range.toDate || "");
  };

  const resetFilters = () => {
    setCompanyFilter("");
    setBranchFilter("");
    setFromDate("");
    setToDate("");
    setDays(defaultDays);
    setSearch("");
    setExtras(initialExtras);
  };

  const hasCustomFilters = Boolean(
    companyFilter || branchFilter || fromDate || toDate || search.trim()
  );

  return {
    canSelectCompany,
    branchCompanyId,
    companyFilter,
    setCompanyFilter: (val) => {
      setCompanyFilter(val);
      setBranchFilter("");
    },
    branchFilter,
    setBranchFilter,
    companyOptions,
    branchOptions,
    days,
    selectDaysPreset,
    fromDate,
    toDate,
    applyDateRange,
    search,
    setSearch,
    extras,
    updateExtra,
    baseParams,
    resetFilters,
    hasCustomFilters,
  };
}
