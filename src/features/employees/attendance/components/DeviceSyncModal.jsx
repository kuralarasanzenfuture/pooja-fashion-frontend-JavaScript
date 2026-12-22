import { useMemo, useState } from "react";
import { useSelector } from "react-redux";
import { X, Cpu, Plus, Trash2, Upload, AlertCircle } from "lucide-react";
import { Button } from "../../../../common/components/ui/buttons/index.js";
import { useModalAnimation } from "../../../../common/hooks/useModalAnimation.js";
import { CompanySelect } from "../../../company/components/index.js";
import { selectCurrentUser } from "../../../../redux/selectors/authSelectors.js";
import { useAllEmployees } from "../../staff/hooks/useEmployees.js";
import {
  ATTENDANCE_EVENTS,
  ATTENDANCE_EVENT_META,
  ATTENDANCE_SOURCES,
  ATTENDANCE_SOURCE_META,
  canUserSelectCompany,
  extractList,
} from "../../shared/utils/employeeHelper.js";

const nowLocalDateTime = () => {
  const d = new Date();
  const date = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(d);
  const time = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Kolkata",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(d);
  return `${date}T${time}`;
};

const makeBlankLogRow = () => ({
  key: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
  employee_id: "",
  attendance_event: "check_in",
  event_time: nowLocalDateTime(),
  attendance_source: "biometric",
  device_name: "Showroom Biometric #1",
  device_identifier: "BIO-MAIN-01",
  external_event_id: "",
});

export default function DeviceSyncModal(props) {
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
        <DeviceSyncBody
          key={isOpen ? "sync-open" : "sync-closed"}
          {...props}
          handleClose={handleClose}
        />
      </div>
    </div>
  );
}

function DeviceSyncBody({
  defaultCompanyId = "",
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
  const [skipDuplicates, setSkipDuplicates] = useState(true);
  const [rows, setRows] = useState(() => [makeBlankLogRow()]);
  const [error, setError] = useState("");

  const resolvedCompanyId = companyId ? Number(companyId) : undefined;
  const { data: empResp } = useAllEmployees(
    resolvedCompanyId ? { company_id: resolvedCompanyId, employment_status: "active" } : { employment_status: "active" },
    { enabled: Boolean(resolvedCompanyId) || !canSelectCompany }
  );
  const employees = useMemo(() => extractList(empResp, ["employees"]), [empResp]);

  const updateRow = (idx, patch) => {
    setRows((prev) => prev.map((r, i) => (i === idx ? { ...r, ...patch } : r)));
  };

  const removeRow = (idx) => {
    setRows((prev) => (prev.length > 1 ? prev.filter((_, i) => i !== idx) : prev));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    const invalid = rows.some((r) => !r.employee_id || !r.event_time);
    if (invalid) {
      setError("Each punch row must have an employee selected and an event timestamp.");
      return;
    }

    const payload = {
      ...(resolvedCompanyId ? { company_id: resolvedCompanyId } : {}),
      skip_duplicates: Boolean(skipDuplicates),
      logs: rows.map((r) => ({
        employee_id: Number(r.employee_id),
        attendance_event: r.attendance_event,
        event_time: r.event_time,
        attendance_source: r.attendance_source,
        ...(r.device_name.trim() ? { device_name: r.device_name.trim() } : {}),
        ...(r.device_identifier.trim() ? { device_identifier: r.device_identifier.trim() } : {}),
        ...(r.external_event_id.trim() ? { external_event_id: r.external_event_id.trim() } : {}),
        deduct_break: true,
        sync_daily_attendance: true,
      })),
    };

    const ok = await onSubmit?.(payload);
    if (ok !== false) handleClose();
  };

  return (
    <>
      <div className="px-6 py-4 border-b border-base-200 flex items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-violet-500/10 text-violet-600 flex items-center justify-center">
            <Cpu className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-base font-black text-base-content">
              Sync Biometric / Device Punch Batch
            </h3>
            <p className="text-xs text-base-content/55">
              Idempotently import multiple punch logs (skips duplicate external event IDs automatically)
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

      <div className="p-6 space-y-4 overflow-y-auto scrollbar-thin flex-1 min-h-0">
        {error && (
          <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 text-rose-700 dark:text-rose-300 text-xs font-semibold flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="flex flex-wrap items-end justify-between gap-3">
          {canSelectCompany && (
            <div className="w-full sm:w-72">
              <CompanySelect
                value={companyId}
                onChange={(val) => setCompanyId(val ? String(val) : "")}
                label="Target Company"
                placeholder="-- Select Company --"
              />
            </div>
          )}

          <Button
            type="button"
            variant="outline"
            size="sm"
            icon={Plus}
            onClick={() => setRows((prev) => [...prev, makeBlankLogRow()])}
          >
            Add Punch Row
          </Button>
        </div>

        <div className="space-y-2.5">
          {rows.map((row, idx) => (
            <div
              key={row.key}
              className="p-3.5 rounded-2xl border border-base-300 bg-base-200/35 grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-center"
            >
              <div className="sm:col-span-3">
                <label className="text-[10px] font-bold uppercase text-base-content/50 block mb-1">
                  Employee #{idx + 1}
                </label>
                <select
                  value={row.employee_id}
                  onChange={(e) => updateRow(idx, { employee_id: e.target.value })}
                  className="w-full px-2.5 py-2 rounded-xl bg-base-100 border border-base-300 text-xs font-semibold"
                >
                  <option value="">-- Select Employee --</option>
                  {employees.map((e) => (
                    <option key={e.id} value={e.id}>
                      {e.full_name} ({e.employee_code})
                    </option>
                  ))}
                </select>
              </div>

              <div className="sm:col-span-2">
                <label className="text-[10px] font-bold uppercase text-base-content/50 block mb-1">
                  Event
                </label>
                <select
                  value={row.attendance_event}
                  onChange={(e) => updateRow(idx, { attendance_event: e.target.value })}
                  className="w-full px-2.5 py-2 rounded-xl bg-base-100 border border-base-300 text-xs font-semibold"
                >
                  {ATTENDANCE_EVENTS.map((ev) => (
                    <option key={ev} value={ev}>
                      {ATTENDANCE_EVENT_META[ev].label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="sm:col-span-3">
                <label className="text-[10px] font-bold uppercase text-base-content/50 block mb-1">
                  Date & Time (IST)
                </label>
                <input
                  type="datetime-local"
                  value={row.event_time}
                  onChange={(e) => updateRow(idx, { event_time: e.target.value })}
                  className="w-full px-2.5 py-2 rounded-xl bg-base-100 border border-base-300 font-mono text-xs"
                />
              </div>

              <div className="sm:col-span-1">
                <label className="text-[10px] font-bold uppercase text-base-content/50 block mb-1">
                  Source
                </label>
                <select
                  value={row.attendance_source}
                  onChange={(e) => updateRow(idx, { attendance_source: e.target.value })}
                  className="w-full px-2 py-2 rounded-xl bg-base-100 border border-base-300 text-xs font-semibold"
                >
                  {ATTENDANCE_SOURCES.map((src) => (
                    <option key={src} value={src}>
                      {ATTENDANCE_SOURCE_META[src].label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="sm:col-span-2">
                <label className="text-[10px] font-bold uppercase text-base-content/50 block mb-1">
                  External Event ID
                </label>
                <input
                  type="text"
                  value={row.external_event_id}
                  onChange={(e) => updateRow(idx, { external_event_id: e.target.value })}
                  placeholder="BIO-EVT-001"
                  className="w-full px-2.5 py-2 rounded-xl bg-base-100 border border-base-300 font-mono text-xs"
                />
              </div>

              <div className="sm:col-span-1 flex justify-end pt-4 sm:pt-4">
                <button
                  type="button"
                  onClick={() => removeRow(idx)}
                  disabled={rows.length === 1}
                  className="p-2 rounded-xl hover:bg-rose-500/10 text-base-content/55 hover:text-rose-600 disabled:opacity-35 cursor-pointer"
                  title="Remove row"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="px-6 py-4 border-t border-base-200 bg-base-200/35 flex flex-wrap items-center justify-between gap-3 shrink-0">
        <label className="inline-flex items-center gap-2 text-xs font-semibold text-base-content cursor-pointer">
          <input
            type="checkbox"
            checked={skipDuplicates}
            onChange={(e) => setSkipDuplicates(e.target.checked)}
            className="checkbox checkbox-primary checkbox-xs"
          />
          <span>Skip duplicate external event IDs safely</span>
        </label>

        <div className="flex items-center gap-2.5 ml-auto">
          <Button variant="outline" size="sm" onClick={handleClose} disabled={saving}>
            Cancel
          </Button>
          <Button variant="clip-six" size="sm" icon={Upload} onClick={handleSubmit} loading={saving}>
            Sync {rows.length} Punch Log{rows.length === 1 ? "" : "s"}
          </Button>
        </div>
      </div>
    </>
  );
}
