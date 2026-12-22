import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ShieldAlert, FileWarning, UserPlus, Clock, ArrowUpRight } from "lucide-react";
import { ROUTES } from "../../../../constants/routes.js";
import { SlidingTabs } from "../../../../common/components/tabs/index.js";
import EmployeeAvatar from "../../staff/components/EmployeeAvatar.jsx";
import {
  EMPLOYMENT_TYPE_META,
  formatDate,
} from "../../shared/utils/employeeHelper.js";

export default function HrAlertsCard({ alerts = {}, compliance = {} }) {
  const navigate = useNavigate();
  const [tab, setTab] = useState("documents");

  const expiringDocs = Array.isArray(alerts.expiring_documents) ? alerts.expiring_documents : [];
  const pendingDocs = Array.isArray(alerts.pending_documents) ? alerts.pending_documents : [];
  const unassignedShifts = Array.isArray(alerts.unassigned_shift_employees)
    ? alerts.unassigned_shift_employees
    : [];
  const recentHires = Array.isArray(alerts.recent_hires) ? alerts.recent_hires : [];

  const totalDocAlerts = expiringDocs.length + pendingDocs.length;

  return (
    <div className="bg-base-100 rounded-3xl border border-base-300/80 shadow-[0_1px_3px_rgba(15,23,42,0.03),0_12px_32px_-16px_rgba(15,23,42,0.08)] p-6 flex flex-col h-full">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
        <div className="flex items-center gap-2 text-xs font-semibold text-base-content/75">
          <ShieldAlert className="w-4 h-4 text-primary" />
          <span>HR Actions &amp; Compliance</span>
        </div>

        <button
          type="button"
          onClick={() => navigate(ROUTES.EMPLOYEE_DOCUMENTS)}
          className="text-xs font-semibold text-primary hover:underline inline-flex items-center gap-1 cursor-pointer"
        >
          Documents <ArrowUpRight className="w-3.5 h-3.5" />
        </button>
      </div>

      <div className="mb-3">
        <SlidingTabs
          variant="pill"
          size="xs"
          activeTab={tab}
          onChange={setTab}
          tabs={[
            { id: "documents", label: `Doc Alerts (${totalDocAlerts})` },
            { id: "unassigned", label: `No Shift (${unassignedShifts.length})` },
            { id: "hires", label: `Recent Hires (${recentHires.length})` },
          ]}
        />
      </div>

      {tab === "documents" && (
        <div className="space-y-2 overflow-y-auto max-h-72 pr-1">
          <div className="grid grid-cols-3 gap-2 mb-2 text-center text-[11px]">
            <div className="p-2 rounded-xl bg-emerald-500/8 border border-emerald-500/20">
              <div className="font-black text-emerald-700 text-sm">
                {compliance.verified_count ?? 0}
              </div>
              <div className="text-base-content/60">Verified</div>
            </div>
            <div className="p-2 rounded-xl bg-amber-500/8 border border-amber-500/20">
              <div className="font-black text-amber-700 text-sm">
                {compliance.pending_count ?? 0}
              </div>
              <div className="text-base-content/60">Pending</div>
            </div>
            <div className="p-2 rounded-xl bg-rose-500/8 border border-rose-500/20">
              <div className="font-black text-rose-700 text-sm">
                {(compliance.expired_count ?? 0) + (compliance.expiring_soon_count ?? 0)}
              </div>
              <div className="text-base-content/60">Expiring</div>
            </div>
          </div>

          {expiringDocs.length === 0 && pendingDocs.length === 0 ? (
            <div className="py-8 text-center text-xs text-base-content/50 border border-dashed border-base-300 rounded-2xl">
              All staff KYC and employment documents are verified and up to date.
            </div>
          ) : (
            <>
              {expiringDocs.map((d) => (
                <button
                  key={`exp-${d.id}`}
                  type="button"
                  onClick={() => navigate(`/employees/${d.employee_id}`)}
                  className="w-full text-left p-2.5 rounded-2xl border border-rose-200/80 bg-rose-500/[0.04] hover:bg-rose-500/[0.08] flex items-center justify-between gap-2 cursor-pointer"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-base-content truncate">
                      {d.employee_name || d.employee_code}
                    </p>
                    <p className="text-[11px] text-base-content/60 truncate">
                      {d.document_type} · {d.file_name}
                    </p>
                  </div>
                  <span className="px-2 py-0.5 rounded-md bg-rose-500/15 text-rose-700 font-bold text-[10.5px] shrink-0">
                    {d.is_expired
                      ? `Expired (${Math.abs(d.days_until_expiry)}d)`
                      : `${d.days_until_expiry}d left`}
                  </span>
                </button>
              ))}
              {pendingDocs.map((d) => (
                <button
                  key={`pend-${d.id}`}
                  type="button"
                  onClick={() => navigate(`/employees/${d.employee_id}`)}
                  className="w-full text-left p-2.5 rounded-2xl border border-amber-200/80 bg-amber-500/[0.04] hover:bg-amber-500/[0.08] flex items-center justify-between gap-2 cursor-pointer"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <FileWarning className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-base-content truncate">
                        {d.employee_name || d.employee_code}
                      </p>
                      <p className="text-[11px] text-base-content/60 truncate">
                        {d.document_type} · Pending review
                      </p>
                    </div>
                  </div>
                  <span className="text-[10.5px] font-bold text-amber-700 shrink-0">
                    Verify
                  </span>
                </button>
              ))}
            </>
          )}
        </div>
      )}

      {tab === "unassigned" && (
        <div className="space-y-2 overflow-y-auto max-h-72 pr-1">
          {unassignedShifts.length === 0 ? (
            <div className="py-10 text-center text-xs text-base-content/50 border border-dashed border-base-300 rounded-2xl">
              <Clock className="w-6 h-6 mx-auto mb-1.5 opacity-30" />
              Every active employee has an assigned shift today.
            </div>
          ) : (
            unassignedShifts.map((emp) => (
              <div
                key={emp.employee_id}
                onClick={() => navigate(ROUTES.EMPLOYEE_SHIFT_ASSIGNMENTS)}
                className="p-2.5 rounded-2xl border border-base-200 hover:bg-base-200/40 flex items-center justify-between gap-2 cursor-pointer"
              >
                <div className="min-w-0">
                  <p className="text-xs font-bold text-base-content truncate">
                    {emp.employee_name || emp.employee_code}
                  </p>
                  <p className="text-[11px] text-base-content/55 truncate">
                    {emp.employee_code} · {emp.department_name || "No Dept"} ·{" "}
                    {emp.designation_name || "Staff"}
                  </p>
                </div>
                <span className="px-2 py-0.5 rounded-md bg-amber-500/12 text-amber-700 font-bold text-[10.5px] shrink-0">
                  Assign Shift
                </span>
              </div>
            ))
          )}
        </div>
      )}

      {tab === "hires" && (
        <div className="space-y-2 overflow-y-auto max-h-72 pr-1">
          {recentHires.length === 0 ? (
            <div className="py-10 text-center text-xs text-base-content/50 border border-dashed border-base-300 rounded-2xl">
              <UserPlus className="w-6 h-6 mx-auto mb-1.5 opacity-30" />
              No active employees recorded yet.
            </div>
          ) : (
            recentHires.map((emp) => {
              const typeMeta = EMPLOYMENT_TYPE_META[emp.employment_type] || {};
              return (
                <button
                  key={emp.employee_id}
                  type="button"
                  onClick={() => navigate(`/employees/${emp.employee_id}`)}
                  className="w-full text-left p-2.5 rounded-2xl border border-base-200 hover:bg-base-200/40 flex items-center justify-between gap-2 cursor-pointer"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <EmployeeAvatar
                      employee={{
                        full_name: emp.employee_name,
                        profile_image_url: emp.profile_image_url,
                        employment_status: "active",
                      }}
                      size="sm"
                    />
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-base-content truncate">
                        {emp.employee_name || emp.employee_code}
                      </p>
                      <p className="text-[11px] text-base-content/55 truncate">
                        {emp.designation_name || emp.department_name || emp.employee_code}
                      </p>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="block text-[11px] font-semibold text-base-content/75">
                      {formatDate(emp.joining_date)}
                    </span>
                    <span className="text-[10px] font-bold text-primary">
                      {typeMeta.label || emp.employment_type}
                    </span>
                  </div>
                </button>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}
