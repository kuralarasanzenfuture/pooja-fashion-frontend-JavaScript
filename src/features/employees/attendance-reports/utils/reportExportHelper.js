import {
  formatDurationMinutes,
  formatTime12h,
  formatTime24h,
} from "../../shared/utils/employeeHelper.js";

const escapeCsvCell = (val) => {
  const str = val === null || val === undefined ? "" : String(val);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
};

export const exportRowsToCsv = ({ filename, columns = [], rows = [] }) => {
  const headerLine = columns.map((c) => escapeCsvCell(c.label)).join(",");
  const dataLines = rows.map((row) =>
    columns
      .map((c) => {
        const raw = typeof c.value === "function" ? c.value(row) : row?.[c.key];
        return escapeCsvCell(raw);
      })
      .join(",")
  );
  const csvContent = `\uFEFF${[headerLine, ...dataLines].join("\r\n")}`;
  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename.endsWith(".csv") ? filename : `${filename}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};

export const buildEmployeeSummaryCsvColumns = () => [
  { label: "Employee Code", value: (r) => r.employee_code || "" },
  { label: "Employee Name", value: (r) => r.employee_name || "" },
  { label: "Department", value: (r) => r.department_name || "" },
  { label: "Designation", value: (r) => r.designation_name || "" },
  { label: "Primary Branch", value: (r) => r.branch_name || "" },
  { label: "Shift", value: (r) => r.shift_name || "" },
  { label: "Present Days", value: (r) => r.present_days ?? 0 },
  { label: "Late Days", value: (r) => r.late_days ?? 0 },
  { label: "Half Days", value: (r) => r.half_days ?? 0 },
  { label: "Absent Days", value: (r) => r.absent_days ?? 0 },
  { label: "Leave Days", value: (r) => r.leave_days ?? 0 },
  { label: "Worked Days", value: (r) => r.worked_days ?? 0 },
  { label: "Total Work", value: (r) => formatDurationMinutes(r.total_work_minutes, "0m") },
  { label: "Avg Work / Day", value: (r) => formatDurationMinutes(r.avg_work_minutes_per_day, "0m") },
  { label: "Overtime", value: (r) => formatDurationMinutes(r.overtime_minutes, "0m") },
  { label: "Late Duration", value: (r) => formatDurationMinutes(r.late_minutes, "0m") },
  { label: "Attendance Rate %", value: (r) => `${r.attendance_rate_pct ?? 0}%` },
  { label: "Punctuality Rate %", value: (r) => `${r.punctuality_rate_pct ?? 0}%` },
];

export const buildDailyRegisterCsvColumns = () => [
  { label: "Date", value: (r) => r.attendance_date || "" },
  { label: "Employee Code", value: (r) => r.employee_code || "" },
  { label: "Employee Name", value: (r) => r.employee_name || "" },
  { label: "Department", value: (r) => r.department_name || "" },
  { label: "Branch", value: (r) => r.branch_name || "" },
  { label: "Shift", value: (r) => r.shift_name || "" },
  { label: "Status", value: (r) => r.attendance_status || "" },
  { label: "Check In (12h)", value: (r) => (r.check_in_time ? formatTime12h(r.check_in_time) : "") },
  { label: "Check In (24h)", value: (r) => (r.check_in_time ? formatTime24h(r.check_in_time) : "") },
  { label: "Check Out (12h)", value: (r) => (r.check_out_time ? formatTime12h(r.check_out_time) : "") },
  { label: "Check Out (24h)", value: (r) => (r.check_out_time ? formatTime24h(r.check_out_time) : "") },
  { label: "Work Duration", value: (r) => formatDurationMinutes(r.total_work_minutes, "0m") },
  { label: "Late (mins)", value: (r) => r.late_minutes ?? 0 },
  { label: "Overtime (mins)", value: (r) => r.overtime_minutes ?? 0 },
  { label: "Early Leave (mins)", value: (r) => r.early_departure_minutes ?? 0 },
  { label: "Source", value: (r) => r.attendance_source || "manual" },
  { label: "Remarks", value: (r) => r.remarks || "" },
];
