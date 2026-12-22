import { Calendar, ChevronLeft, ChevronRight } from "lucide-react";
import { DatePicker } from "../../../../common/components/ui/date/index.js";
import { formatDurationMinutes } from "../../shared/utils/employeeHelper.js";

const shiftDateIso = (dateStr, deltaDays) => {
  if (!dateStr) return "";
  const d = new Date(`${String(dateStr).slice(0, 10)}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return dateStr;
  d.setUTCDate(d.getUTCDate() + deltaDays);
  return d.toISOString().slice(0, 10);
};

export default function DailyRegisterBanner({
  date,
  todayIso,
  summary = {},
  isLoading = false,
  onDateChange,
}) {
  const pills = [
    { label: "Present", value: summary.present_count ?? 0, tone: "bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-500/25" },
    { label: "Late", value: summary.late_count ?? 0, tone: "bg-amber-500/12 text-amber-700 dark:text-amber-300 border-amber-500/25" },
    { label: "Half Day", value: summary.half_day_count ?? 0, tone: "bg-orange-500/12 text-orange-700 dark:text-orange-300 border-orange-500/25" },
    {
      label: "Leave / Off",
      value:
        Number(summary.leave_count ?? 0) +
        Number(summary.holiday_count ?? 0) +
        Number(summary.week_off_count ?? 0),
      tone: "bg-sky-500/12 text-sky-700 dark:text-sky-300 border-sky-500/25",
    },
    { label: "Absent", value: summary.absent_count ?? 0, tone: "bg-rose-500/12 text-rose-700 dark:text-rose-300 border-rose-500/25" },
  ];

  return (
    <div className="rounded-3xl border border-base-300 bg-base-100 p-4 sm:p-5 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
      <div className="flex flex-wrap items-center gap-2.5">
        <div className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-primary mr-1">
          <Calendar className="w-4 h-4" />
          <span>Daily Register</span>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => onDateChange?.(shiftDateIso(date, -1))}
            className="w-8 h-8 rounded-xl border border-base-300 bg-base-100 hover:bg-base-200 flex items-center justify-center cursor-pointer"
            title="Previous day"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <div className="w-[155px]">
            <DatePicker
              value={date}
              onChange={(v) => onDateChange?.(v || todayIso)}
              clearable={false}
              size="sm"
              showQuickChips={false}
            />
          </div>
          <button
            type="button"
            onClick={() => onDateChange?.(shiftDateIso(date, 1))}
            className="w-8 h-8 rounded-xl border border-base-300 bg-base-100 hover:bg-base-200 flex items-center justify-center cursor-pointer"
            title="Next day"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
          {date !== todayIso && (
            <button
              type="button"
              onClick={() => onDateChange?.(todayIso)}
              className="px-2.5 py-1.5 rounded-xl text-[11px] font-bold bg-primary/10 text-primary hover:bg-primary/20 transition-colors cursor-pointer"
            >
              Today
            </button>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {isLoading ? (
          <span className="loading loading-spinner loading-xs text-primary" />
        ) : (
          <>
            {pills.map((p) => (
              <div
                key={p.label}
                className={`px-3 py-1.5 rounded-2xl border text-xs font-bold flex items-center gap-1.5 tabular-nums ${p.tone}`}
              >
                <span className="opacity-75 font-semibold">{p.label}:</span>
                <span className="font-mono font-black">{p.value}</span>
              </div>
            ))}
            <div className="px-3 py-1.5 rounded-2xl border border-base-300 bg-base-200/60 text-xs font-bold text-base-content/80 tabular-nums">
              Logged Hours:{" "}
              <span className="font-mono font-black text-primary">
                {formatDurationMinutes(summary.total_work_minutes ?? 0)}
              </span>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
