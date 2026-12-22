import { useMemo } from "react";
import { useCompanies } from "../../../company/hooks/useCompanies.js";
import { useBranchesLookup } from "../../../customers/hooks/useBranchesLookup.js";
import { useAllDepartments } from "../../departments/hooks/useDepartments.js";
import { useAllDesignations } from "../../designations/hooks/useDesignations.js";
import { useAllEmployeeShifts } from "../../shifts/hooks/useEmployeeShifts.js";
import { useAllEmployees } from "../../staff/hooks/useEmployees.js";
import { extractList } from "../utils/employeeHelper.js";

export function useEmployeeFilterLookups({
  canSelectCompany = false,
  companyFilter = "",
  userCompanyId = "",
  includeDesignations = false,
  includeShifts = false,
  includeEmployees = false,
} = {}) {
  const { data: companiesResp } = useCompanies(
    { limit: 100, status: "active" },
    { enabled: canSelectCompany }
  );
  const companies = useMemo(() => extractList(companiesResp, ["companies"]), [companiesResp]);

  const companyOptions = useMemo(
    () => [
      { value: "", label: "All Companies" },
      ...companies.map((c) => ({
        value: String(c.id),
        label: c.company_name || c.companyName || `Company #${c.id}`,
      })),
    ],
    [companies]
  );

  const activeCompanyScope = canSelectCompany
    ? companyFilter
      ? Number(companyFilter)
      : undefined
    : userCompanyId
    ? Number(userCompanyId)
    : undefined;

  const effectiveBranchCompanyId =
    activeCompanyScope || companies[0]?.id || userCompanyId || "";

  const { data: branchResp } = useBranchesLookup(effectiveBranchCompanyId, {
    enabled: Boolean(effectiveBranchCompanyId),
  });
  const branches = useMemo(() => extractList(branchResp, ["branches"]), [branchResp]);

  const branchOptions = useMemo(
    () => [
      { value: "", label: "All Branches" },
      ...branches.map((b) => ({
        value: String(b.id),
        label: b.branch_name || b.branchName || b.name || `Branch #${b.id}`,
        badge: b.branch_code || b.branchCode || undefined,
      })),
    ],
    [branches]
  );

  const scopeQuery = activeCompanyScope
    ? { company_id: activeCompanyScope, status: "active" }
    : { status: "active" };

  const { data: deptResp } = useAllDepartments(scopeQuery);
  const departments = useMemo(() => extractList(deptResp, ["departments"]), [deptResp]);
  const departmentOptions = useMemo(
    () => [
      { value: "", label: "All Departments" },
      ...departments.map((d) => ({
        value: String(d.id),
        label: d.department_name,
        badge: d.department_code || undefined,
      })),
    ],
    [departments]
  );

  const { data: desigResp } = useAllDesignations(scopeQuery, {
    enabled: Boolean(includeDesignations),
  });
  const designations = useMemo(
    () => extractList(desigResp, ["designations", "employee_designations"]),
    [desigResp]
  );
  const designationOptions = useMemo(
    () => [
      { value: "", label: "All Designations" },
      ...designations.map((d) => ({
        value: String(d.id),
        label: d.designation_name,
        badge: d.designation_code || undefined,
      })),
    ],
    [designations]
  );

  const { data: shiftResp } = useAllEmployeeShifts(
    activeCompanyScope ? { company_id: activeCompanyScope, is_active: true } : { is_active: true },
    { enabled: Boolean(includeShifts) }
  );
  const shifts = useMemo(() => extractList(shiftResp, ["shifts", "employee_shifts"]), [shiftResp]);
  const shiftOptions = useMemo(
    () => [
      { value: "", label: "All Shifts" },
      ...shifts.map((s) => ({
        value: String(s.id),
        label: s.shift_name,
        badge: s.shift_code || undefined,
      })),
    ],
    [shifts]
  );

  const { data: empResp } = useAllEmployees(
    activeCompanyScope ? { company_id: activeCompanyScope } : {},
    { enabled: Boolean(includeEmployees) }
  );
  const employees = useMemo(() => extractList(empResp, ["employees"]), [empResp]);
  const employeeOptions = useMemo(
    () => [
      { value: "", label: "All Staff" },
      ...employees.map((e) => ({
        value: String(e.id),
        label:
          e.full_name ||
          [e.first_name, e.middle_name, e.last_name].filter(Boolean).join(" ") ||
          e.employee_code,
        badge: e.employee_code || undefined,
      })),
    ],
    [employees]
  );

  return {
    companies,
    branches,
    departments,
    designations,
    shifts,
    employees,
    activeCompanyScope,
    effectiveBranchCompanyId,
    companyOptions,
    branchOptions,
    departmentOptions,
    designationOptions,
    shiftOptions,
    employeeOptions,
  };
}

export default useEmployeeFilterLookups;
