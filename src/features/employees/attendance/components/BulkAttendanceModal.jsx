import { useMemo, useState } from "react";
import { useSelector } from "react-redux";
import { X, Users, CheckSquare, AlertCircle, Search } from "lucide-react";
import { Button } from "../../../../common/components/ui/buttons/index.js";
import { DatePicker } from "../../../../common/components/ui/date/index.js";
import { useModalAnimation } from "../../../../common/hooks/useModalAnimation.js";
import FormSelect from "../../../product-masters/products/components/FormSelect.jsx";
import { CompanySelect } from "../../../company/components/index.js";
import { useBranchesLookup } from "../../../customers/hooks/useBranchesLookup.js";
import { selectCurrentUser } from "../../../../redux/selectors/authSelectors.js";
import { useAllEmployees } from "../../staff/hooks/useEmployees.js";
import {
  ATTENDANCE_STATUSES,
  ATTENDANCE_STATUS_META,
  canUserSelectCompany,
  extractList,
} from "../../shared/utils/employeeHelper.js";

const todayIstIso = () =>
  new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());

const NON_WORKING_SET = new Set(["absent", "leave", "holiday", "week_off"]);

export default function BulkAttendanceModal(props) {
  const { isOpen = false, onClose } = props;
  const { isRendered, handleClose, backdropClasses, cardClasses } = useModalAnimation(
    isOpen,
    onClose
  );

  if (!isRendered) return null;

  return (
    <div
      className={backdropClasses}
      onClick={(e) => {
        if (e.target === e.currentTarget) handleClose();
      }}
      role="dialog"
      aria-modal="true"
    >
      <div
        className={`w-full max-w-5xl max-h-[90vh] bg-base-100 rounded-3xl shadow-2xl border border-base-300 overflow-hidden flex flex-col ${cardClasses}`}
        onClick={(e) => e.stopPropagation()}
      >
        <BulkAttendanceBody
          key={isOpen ? `bulk-att-${props.defaultDate || "today"}` : "closed"}
          {...props}
          handleClose={handleClose}
        />
      </div>
    </div>
  );
}

function BulkAttendanceBody({
  defaultCompanyId = "",
  defaultBranchId = "",
  defaultDate = "",
  saving = false,
  handleClose,
  onSubmit,
}) {
  const user = useSelector(selectCurrentUser);
  const canSelectCompany = canUserSelectCompany(user);
  const userCompanyId = user?.companyId || user?.company_id || "";

  const [companyId, setCompanyId] = useState(
    () => String(defaultCompanyId || userCompanyId || "")
  );
  const [branchFilter, setBranchFilter] = useState(() => String(defaultBranchId || ""));
  const [attendanceDate, setAttendanceDate] = useState(() => defaultDate || todayIstIso());
  const [search, setSearch] = useState("");
  const [defaultCheckIn, setDefaultCheckIn] = useState("09:30");
  const [defaultCheckOut, setDefaultCheckOut] = useState("18:30");
  const [upsert, setUpsert] = useState(true);
  const [rowsState, setRowsState] = useState({});
  const [error, setError] = useState("");

  const resolvedCompanyId = companyId ? Number(companyId) : undefined;

  const { data: branchesResp } = useBranchesLookup(resolvedCompanyId, {
    enabled: Boolean(resolvedCompanyId),
  });
  const branches = useMemo(() => extractList(branchesResp, ["branches"]), [branchesResp]);

  const { data: empResp, isLoading: loadingEmployees } = useAllEmployees(
    {
      ...(resolvedCompanyId ? { company_id: resolvedCompanyId } : {}),
      ...(branchFilter ? { branch_id: Number(branchFilter) } : {}),
      employment_status: "active",
    },
    { enabled: Boolean(resolvedCompanyId) || !canSelectCompany }
  );
  const employees = useMemo(() => extractList(empResp, ["employees"]), [empResp]);

  const visibleEmployees = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return employees;
    return employees.filter((e) => {
      const text = `${e.full_name || ""} ${e.first_name || ""} ${e.employee_code || ""} ${
        e.department_name || ""
      }`.toLowerCase();
      return text.includes(term);
    });
  }, [employees, search]);

  const getRow = (empId) =>
    rowsState[empId] || {
      selected: true,
      attendance_status: "present",
      check_in_time: defaultCheckIn,
      check_out_time: defaultCheckOut,
      remarks: "",
    };

  const patchRow = (empId, patch) => {
    setRowsState((prev) => {
      const current = prev[empId] || {
        selected: true,
        attendance_status: "present",
        check_in_time: defaultCheckIn,
        check_out_time: defaultCheckOut,
        remarks: "",
      };
      return {
        ...prev,
        [empId]: { ...current, ...patch },
      };
    });
  };

  const handleBulkPreset = (status) => {
    setRowsState((prev) => {
      const next = { ...prev };
      for (const emp of visibleEmployees) {
        const cur = next[emp.id] || getRow(emp.id);
        next[emp.id] = {
          ...cur,
          selected: true,
          attendance_status: status,
          ...(NON_WORKING_SET.has(status)
            ? { check_in_time: "", check_out_time: "" }
            : {
                check_in_time: cur.check_in_time || defaultCheckIn,
                check_out_time: cur.check_out_time || defaultCheckOut,
              }),
        };
      }
      return next;
    });
  };

  const handleToggleAll = (checked) => {
    setRowsState((prev) => {
      const next = { ...prev };
      for (const emp of visibleEmployees) {
        next[emp.id] = {
          ...getRow(emp.id),
          selected: checked,
        };
      }
      return next;
    });
  };

  const selectedRecords = useMemo(() => {
    return visibleEmployees
      .filter((emp) => getRow(emp.id).selected)
      .map((emp) => {
        const r = getRow(emp.id);
        const nonWork = NON_WORKING_SET.has(r.attendance_status);
        return {
          employee_id: Number(emp.id),
          attendance_date: attendanceDate,
          ...(branchFilter ? { branch_id: Number(branchFilter) } : {}),
          attendance_status: r.attendance_status,
          ...(nonWork
            ? { check_in_time: null, check_out_time: null }
            : {
                ...(r.check_in_time ? { check_in_time: r.check_in_time } : {}),
                ...(r.check_out_time ? { check_out_time: r.check_out_time } : {}),
              }),
          deduct_break: true,
          ...(r.remarks?.trim() ? { remarks: r.remarks.trim() } : {}),
        };
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visibleEmployees, rowsState, attendanceDate, branchFilter, defaultCheckIn, defaultCheckOut]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (!attendanceDate) {
      setError("Please select an attendance date.");
      return;
    }
    if (selectedRecords.length === 0) {
      setError("Select at least one employee row to mark attendance.");
      return;
    }
    if (selectedRecords.length > 200) {
      setError("A single bulk submission supports up to 200 employees.");
      return;
    }

    const ok = await onSubmit?.({
      ...(resolvedCompanyId ? { company_id: resolvedCompanyId } : {}),
      upsert: Boolean(upsert),
      records: selectedRecords,
    });
    if (ok !== false) handleClose();
  };

  return (
    <>
      <div className="px-6 py-4 border-b border-base-200 flex items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
            <Users className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-base font-black text-base-content">Bulk Daily Attendance Sheet</h3>
            <p className="text-xs text-base-content/55">
              Mark present, late, half-day, or leave statuses for active showroom staff at once
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleClose}
          className="p-1.5 rounded-xl hover:bg-base-200 text-base-content/50 cursor-pointer"
          aria-label="Close"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Controls Bar */}
      <div className="px-6 py-4 bg-base-200/35 border-b border-base-200 space-y-3 shrink-0">
        {error && (
          <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 text-rose-700 dark:text-rose-300 text-xs font-semibold flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-end">
          {canSelectCompany && (
            <CompanySelect
              value={companyId}
              onChange={(val) => {
                setCompanyId(val ? String(val) : "");
                setBranchFilter("");
                setRowsState({});
              }}
              label="Company"
              placeholder="-- Select Company --"
            />
          )}

          <FormSelect
            label="Filter by Branch"
            value={branchFilter}
            options={[
              { value: "", label: "All Active Branches" },
              ...branches.map((b) => ({
                value: String(b.id),
                label: b.branch_name || b.branchName || `Branch #${b.id}`,
                sub: b.branch_code || "",
              })),
            ]}
            onChange={(val) => setBranchFilter(val ? String(val) : "")}
            disabled={!resolvedCompanyId}
            searchable={true}
            size="md"
          />

          <DatePicker
            label="Register Date"
            value={attendanceDate}
            onChange={(v) => setAttendanceDate(v)}
            required={true}
            size="md"
          />

          <div>
            <label className="block text-xs font-bold text-base-content/75 mb-1.5">
              Quick Filter Staff
            </label>
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-base-content/45 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search name or code..."
                className="w-full h-[42px] pl-9 pr-3 rounded-xl bg-base-100 border border-base-300 text-xs text-base-content focus:outline-none focus:border-primary"
              />
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-bold text-base-content/60 mr-1">Set visible:</span>
            {["present", "week_off", "holiday", "absent"].map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => handleBulkPreset(st)}
                className={`px-2.5 py-1 rounded-full text-[11px] font-bold border cursor-pointer transition-opacity hover:opacity-85 ${ATTENDANCE_STATUS_META[st].badge}`}
              >
                All {ATTENDANCE_STATUS_META[st].label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <span className="text-[11px] font-semibold text-base-content/60">Default window:</span>
            <input
              type="time"
              value={defaultCheckIn}
              onChange={(e) => setDefaultCheckIn(e.target.value)}
              className="px-2 py-1 rounded-lg bg-base-100 border border-base-300 font-mono text-xs"
            />
            <span>–</span>
            <input
              type="time"
              value={defaultCheckOut}
              onChange={(e) => setDefaultCheckOut(e.target.value)}
              className="px-2 py-1 rounded-lg bg-base-100 border border-base-300 font-mono text-xs"
            />
          </div>
        </div>
      </div>

      {/* Interactive Table */}
      <div className="flex-1 min-h-0 overflow-y-auto px-6 py-4 scrollbar-thin">
        {loadingEmployees ? (
          <div className="p-10 text-center">
            <span className="loading loading-spinner loading-md text-primary" />
          </div>
        ) : visibleEmployees.length === 0 ? (
          <div className="p-10 text-center text-xs text-base-content/55 border border-dashed border-base-300 rounded-2xl">
            No active employees matched this company/branch filter.
          </div>
        ) : (
          <div className="rounded-2xl border border-base-300 overflow-hidden bg-base-100">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-base-200 bg-base-200/55 text-[10.5px] font-bold uppercase tracking-wider text-base-content/60">
                    <th className="py-2.5 px-3 w-10 text-center">
                      <input
                        type="checkbox"
                        checked={
                          visibleEmployees.length > 0 &&
                          visibleEmployees.every((emp) => getRow(emp.id).selected)
                        }
                        onChange={(e) => handleToggleAll(e.target.checked)}
                        className="checkbox checkbox-primary checkbox-xs"
                      />
                    </th>
                    <th className="py-2.5 px-3 min-w-[170px]">Employee</th>
                    <th className="py-2.5 px-3 min-w-[155px]">Status</th>
                    <th className="py-2.5 px-3 w-32">Check In</th>
                    <th className="py-2.5 px-3 w-32">Check Out</th>
                    <th className="py-2.5 px-3 min-w-[150px]">Remarks</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-base-200/80">
                  {visibleEmployees.map((emp) => {
                    const row = getRow(emp.id);
                    const nonWork = NON_WORKING_SET.has(row.attendance_status);
                    return (
                      <tr
                        key={emp.id}
                        className={row.selected ? "bg-base-100" : "bg-base-200/35 opacity-60"}
                      >
                        <td className="py-2.5 px-3 text-center">
                          <input
                            type="checkbox"
                            checked={Boolean(row.selected)}
                            onChange={(e) => patchRow(emp.id, { selected: e.target.checked })}
                            className="checkbox checkbox-primary checkbox-xs"
                          />
                        </td>
                        <td className="py-2.5 px-3">
                          <div className="font-bold text-base-content truncate max-w-[190px]">
                            {emp.full_name || `${emp.first_name || ""} ${emp.last_name || ""}`}
                          </div>
                          <div className="text-[10.5px] font-mono text-base-content/55">
                            {emp.employee_code}
                            {emp.primary_branch_name ? ` • ${emp.primary_branch_name}` : ""}
                          </div>
                        </td>
                        <td className="py-2.5 px-3">
                          <select
                            value={row.attendance_status}
                            disabled={!row.selected}
                            onChange={(e) => {
                              const st = e.target.value;
                              patchRow(
                                emp.id,
                                NON_WORKING_SET.has(st)
                                  ? { attendance_status: st, check_in_time: "", check_out_time: "" }
                                  : {
                                      attendance_status: st,
                                      check_in_time: row.check_in_time || defaultCheckIn,
                                      check_out_time: row.check_out_time || defaultCheckOut,
                                    }
                              );
                            }}
                            className="w-full px-2.5 py-1.5 rounded-lg bg-base-200/60 border border-base-300 text-xs font-semibold text-base-content focus:outline-none focus:border-primary"
                          >
                            {ATTENDANCE_STATUSES.map((st) => (
                              <option key={st} value={st}>
                                {ATTENDANCE_STATUS_META[st]?.label || st}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="py-2.5 px-3">
                          <input
                            type="time"
                            disabled={!row.selected || nonWork}
                            value={nonWork ? "" : row.check_in_time}
                            onChange={(e) => patchRow(emp.id, { check_in_time: e.target.value })}
                            className="w-full px-2 py-1.5 rounded-lg bg-base-200/50 border border-base-300 font-mono text-xs disabled:opacity-45"
                          />
                        </td>
                        <td className="py-2.5 px-3">
                          <input
                            type="time"
                            disabled={!row.selected || nonWork}
                            value={nonWork ? "" : row.check_out_time}
                            onChange={(e) => patchRow(emp.id, { check_out_time: e.target.value })}
                            className="w-full px-2 py-1.5 rounded-lg bg-base-200/50 border border-base-300 font-mono text-xs disabled:opacity-45"
                          />
                        </td>
                        <td className="py-2.5 px-3">
                          <input
                            type="text"
                            disabled={!row.selected}
                            value={row.remarks}
                            onChange={(e) => patchRow(emp.id, { remarks: e.target.value })}
                            placeholder="Optional note..."
                            className="w-full px-2.5 py-1.5 rounded-lg bg-base-200/50 border border-base-300 text-xs"
                          />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="px-6 py-4 border-t border-base-200 bg-base-200/35 flex flex-wrap items-center justify-between gap-3 shrink-0">
        <label className="inline-flex items-center gap-2 text-xs font-semibold text-base-content cursor-pointer">
          <input
            type="checkbox"
            checked={upsert}
            onChange={(e) => setUpsert(e.target.checked)}
            className="checkbox checkbox-primary checkbox-xs"
          />
          <span>Overwrite existing attendance records for {attendanceDate}</span>
        </label>

        <div className="flex items-center gap-2.5 ml-auto">
          <Button variant="outline" size="sm" onClick={handleClose} disabled={saving}>
            Cancel
          </Button>
          <Button
            variant="clip-six"
            size="sm"
            icon={CheckSquare}
            onClick={handleSubmit}
            loading={saving}
            disabled={selectedRecords.length === 0}
          >
            Save {selectedRecords.length} Attendance Record{selectedRecords.length === 1 ? "" : "s"}
          </Button>
        </div>
      </div>
    </>
  );
}
