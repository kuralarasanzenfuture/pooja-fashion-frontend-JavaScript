import { useMemo, useState } from "react";
import {
  UserCheck,
  Fingerprint,
  Plus,
  CalendarOff,
  Clock,
  CheckCircle2,
  Timer,
} from "lucide-react";
import { Button } from "../../../../../common/components/ui/buttons/index.js";
import { SlidingTabs } from "../../../../../common/components/tabs/index.js";
import { toast } from "../../../../../common/components/toast/index.js";
import {
  useAttendanceByEmployee,
  useCreateAttendance,
  useManualLeaveOrHoliday,
  useUpdateAttendance,
  useDeleteAttendance,
} from "../../../attendance/hooks/useEmployeeAttendance.js";
import {
  useAttendanceLogsByEmployee,
  usePunchAttendance,
  useDeleteAttendanceLog,
} from "../../../attendance/hooks/useEmployeeAttendanceLogs.js";
import {
  AttendanceFormModal,
  AttendanceDetailsModal,
  AttendanceTable,
  AttendanceLogsTable,
  QuickPunchModal,
  ManualLeaveHolidayModal,
} from "../../../attendance/components/index.js";
import { EmployeeDeleteModal } from "../../../shared/components/EmployeeSharedUI.jsx";
import {
  ATTENDANCE_EVENT_META,
  ATTENDANCE_STATUS_META,
  extractList,
  extractEmployeeError,
  formatDate,
  formatDurationMinutes,
  formatTimeBoth,
} from "../../../shared/utils/employeeHelper.js";

export default function EmployeeAttendanceTab({ employee, onChanged }) {
  const [subTab, setSubTab] = useState("attendance");
  const [attModal, setAttModal] = useState({ open: false, data: null });
  const [punchModalOpen, setPunchModalOpen] = useState(false);
  const [manualModalOpen, setManualModalOpen] = useState(false);
  const [detailsTarget, setDetailsTarget] = useState(null);
  const [deleteAttTarget, setDeleteAttTarget] = useState(null);
  const [deleteLogTarget, setDeleteLogTarget] = useState(null);

  const {
    data: attResp,
    isLoading: loadingAtt,
    refetch: refetchAtt,
  } = useAttendanceByEmployee(employee?.id, {});
  const {
    data: logsResp,
    isLoading: loadingLogs,
    refetch: refetchLogs,
  } = useAttendanceLogsByEmployee(employee?.id, {});

  const attendanceRecords = useMemo(
    () => extractList(attResp, ["attendance", "records"]),
    [attResp]
  );
  const punchLogs = useMemo(() => extractList(logsResp, ["logs"]), [logsResp]);

  const createAttMut = useCreateAttendance();
  const updateAttMut = useUpdateAttendance();
  const manualMut = useManualLeaveOrHoliday();
  const deleteAttMut = useDeleteAttendance();
  const punchMut = usePunchAttendance();
  const deleteLogMut = useDeleteAttendanceLog();

  const summaryMetrics = useMemo(() => {
    let present = 0;
    let workMins = 0;
    let otMins = 0;
    let lateMins = 0;
    for (const r of attendanceRecords) {
      if (r.attendance_status === "present" || r.attendance_status === "late") present += 1;
      workMins += Number(r.total_work_minutes || 0);
      otMins += Number(r.overtime_minutes || 0);
      lateMins += Number(r.late_minutes || 0);
    }
    return { present, workMins, otMins, lateMins };
  }, [attendanceRecords]);

  const handleSaveAttendance = async ({ payload, isEdit }) => {
    try {
      if (isEdit) {
        await updateAttMut.mutateAsync({ id: attModal.data.id, data: payload });
        toast.success("Attendance updated.");
      } else {
        await createAttMut.mutateAsync(payload);
        toast.success("Attendance saved.");
      }
      refetchAtt();
      refetchLogs();
      onChanged?.();
      return true;
    } catch (err) {
      toast.error(extractEmployeeError(err, "Failed to save attendance."));
      return false;
    }
  };

  const handlePunch = async (payload) => {
    try {
      await punchMut.mutateAsync(payload);
      toast.success("Punch recorded & daily attendance synced.");
      refetchLogs();
      refetchAtt();
      refetchLogs();
      onChanged?.();
      return true;
    } catch (err) {
      toast.error(extractEmployeeError(err, "Failed to record punch."));
      return false;
    }
  };

  const handleManualLeave = async (payload) => {
    try {
      const res = await manualMut.mutateAsync(payload);
      const saved = extractList(res, ["attendance", "records"]);
      toast.success(`Marked ${payload.attendance_status} (${saved.length} day record(s)).`);
      refetchAtt();
      refetchLogs();
      onChanged?.();
      return true;
    } catch (err) {
      toast.error(extractEmployeeError(err, "Failed to save leave/off entry."));
      return false;
    }
  };

  const handleDeleteAtt = async () => {
    if (!deleteAttTarget) return;
    try {
      await deleteAttMut.mutateAsync(deleteAttTarget.id);
      toast.success("Attendance record deleted.");
      setDeleteAttTarget(null);
      refetchAtt();
      refetchLogs();
      onChanged?.();
    } catch (err) {
      toast.error(extractEmployeeError(err, "Failed to delete attendance."));
    }
  };

  const handleDeleteLog = async () => {
    if (!deleteLogTarget) return;
    try {
      await deleteLogMut.mutateAsync(deleteLogTarget.id);
      toast.success("Punch log deleted & attendance recalculated.");
      setDeleteLogTarget(null);
      refetchLogs();
      refetchAtt();
      onChanged?.();
    } catch (err) {
      toast.error(extractEmployeeError(err, "Failed to delete punch log."));
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-black text-base-content">Attendance & Biometric Punches</h3>
          <p className="text-xs text-base-content/55">
            View daily check-in/out metrics, overtime, leaves, and punch logs for{" "}
            {employee?.full_name}.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            icon={Fingerprint}
            onClick={() => setPunchModalOpen(true)}
          >
            Quick Punch
          </Button>
          <Button
            variant="outline"
            size="sm"
            icon={CalendarOff}
            onClick={() => setManualModalOpen(true)}
          >
            Leave / Off
          </Button>
          <Button
            variant="clip-six"
            size="sm"
            icon={Plus}
            onClick={() => setAttModal({ open: true, data: null })}
          >
            Mark Attendance
          </Button>
        </div>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
        <div className="p-4 rounded-2xl border border-base-300 bg-base-100">
          <span className="text-[10px] font-bold uppercase text-base-content/55 inline-flex items-center gap-1">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
            Present / Late Days
          </span>
          <p className="text-xl font-black text-emerald-600 mt-1 tabular-nums">
            {summaryMetrics.present}
          </p>
        </div>
        <div className="p-4 rounded-2xl border border-base-300 bg-base-100">
          <span className="text-[10px] font-bold uppercase text-base-content/55 inline-flex items-center gap-1">
            <Clock className="w-3.5 h-3.5 text-primary" />
            Work Hours
          </span>
          <p className="text-xl font-black text-base-content mt-1 font-mono tabular-nums">
            {formatDurationMinutes(summaryMetrics.workMins)}
          </p>
        </div>
        <div className="p-4 rounded-2xl border border-base-300 bg-base-100">
          <span className="text-[10px] font-bold uppercase text-base-content/55 inline-flex items-center gap-1">
            <Timer className="w-3.5 h-3.5 text-amber-600" />
            Late Total
          </span>
          <p className="text-xl font-black text-amber-600 mt-1 font-mono tabular-nums">
            {formatDurationMinutes(summaryMetrics.lateMins)}
          </p>
        </div>
        <div className="p-4 rounded-2xl border border-base-300 bg-base-100">
          <span className="text-[10px] font-bold uppercase text-base-content/55 inline-flex items-center gap-1">
            <Fingerprint className="w-3.5 h-3.5 text-violet-600" />
            Overtime Total
          </span>
          <p className="text-xl font-black text-primary mt-1 font-mono tabular-nums">
            {formatDurationMinutes(summaryMetrics.otMins)}
          </p>
        </div>
      </div>

      {/* Sub-Tabs */}
      <SlidingTabs
        tabs={[
          { id: "attendance", icon: UserCheck, label: `Daily Records (${attendanceRecords.length})` },
          { id: "logs", icon: Fingerprint, label: `Punch Logs (${punchLogs.length})` },
        ]}
        activeTab={subTab}
        onChange={setSubTab}
        variant="segmented"
        size="sm"
      />

      {subTab === "attendance" ? (
        loadingAtt ? (
          <div className="p-10 rounded-3xl border border-base-300 bg-base-100 text-center">
            <span className="loading loading-spinner loading-md text-primary" />
          </div>
        ) : (
          <AttendanceTable
            records={attendanceRecords}
            onView={(r) => setDetailsTarget(r)}
            onEdit={(r) => setAttModal({ open: true, data: r })}
            onDelete={(r) => setDeleteAttTarget(r)}
            onCreate={() => setAttModal({ open: true, data: null })}
          />
        )
      ) : loadingLogs ? (
        <div className="p-10 rounded-3xl border border-base-300 bg-base-100 text-center">
          <span className="loading loading-spinner loading-md text-primary" />
        </div>
      ) : (
        <AttendanceLogsTable
          logs={punchLogs}
          onDelete={(log) => setDeleteLogTarget(log)}
          onPunch={() => setPunchModalOpen(true)}
        />
      )}

      {/* Modals */}
      <AttendanceFormModal
        isOpen={attModal.open}
        fixedEmployee={employee}
        initialData={attModal.data}
        saving={createAttMut.isPending || updateAttMut.isPending}
        onClose={() => setAttModal({ open: false, data: null })}
        onSubmit={handleSaveAttendance}
      />

      <QuickPunchModal
        isOpen={punchModalOpen}
        fixedEmployee={employee}
        saving={punchMut.isPending}
        onClose={() => setPunchModalOpen(false)}
        onSubmit={handlePunch}
      />

      <ManualLeaveHolidayModal
        isOpen={manualModalOpen}
        fixedEmployee={employee}
        saving={manualMut.isPending}
        onClose={() => setManualModalOpen(false)}
        onSubmit={handleManualLeave}
      />

      <AttendanceDetailsModal
        isOpen={Boolean(detailsTarget)}
        record={detailsTarget}
        onClose={() => setDetailsTarget(null)}
        onEdit={(r) => setAttModal({ open: true, data: r })}
      />

      <EmployeeDeleteModal
        isOpen={Boolean(deleteAttTarget)}
        entityLabel="Attendance Record"
        itemName={
          deleteAttTarget
            ? `${employee?.full_name} (${formatDate(deleteAttTarget.attendance_date)})`
            : ""
        }
        itemCode={
          ATTENDANCE_STATUS_META[deleteAttTarget?.attendance_status]?.label || ""
        }
        isDeleting={deleteAttMut.isPending}
        onClose={() => setDeleteAttTarget(null)}
        onConfirm={handleDeleteAtt}
      />

      <EmployeeDeleteModal
        isOpen={Boolean(deleteLogTarget)}
        entityLabel="Punch Log"
        itemName={
          deleteLogTarget
            ? `${employee?.full_name} • ${
                ATTENDANCE_EVENT_META[deleteLogTarget.attendance_event]?.label ||
                deleteLogTarget.attendance_event
              }`
            : ""
        }
        itemCode={
          deleteLogTarget?.event_time_local
            ? formatTimeBoth(deleteLogTarget.event_time_local)
            : ""
        }
        warningMessage="Deleting a punch log automatically recalculates daily attendance for that date."
        isDeleting={deleteLogMut.isPending}
        onClose={() => setDeleteLogTarget(null)}
        onConfirm={handleDeleteLog}
      />
    </div>
  );
}
