import {
  formatTimestampDual,
  formatRelativeTime,
} from "../../users/utils/securityHelpers.js";

export { formatTimestampDual, formatRelativeTime };

export const AUDIT_ACTIONS = Object.freeze([
  "CREATE",
  "UPDATE",
  "DELETE",
  "RESTORE",
  "ACTIVATE",
  "DEACTIVATE",
  "LOGIN",
  "LOGOUT",
  "LOGIN_FAILED",
  "PASSWORD_CHANGE",
  "PASSWORD_RESET",
  "APPROVE",
  "REJECT",
  "SUBMIT",
  "CANCEL",
  "EXPORT",
  "IMPORT",
  "DOWNLOAD",
  "UPLOAD",
  "PRINT",
  "VIEW",
]);

export const ACTION_TONE_META = Object.freeze({
  CREATE: {
    label: "Created",
    pill: "bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-500/25",
    dot: "bg-emerald-500",
  },
  UPDATE: {
    label: "Updated",
    pill: "bg-sky-500/12 text-sky-700 dark:text-sky-300 border-sky-500/25",
    dot: "bg-sky-500",
  },
  DELETE: {
    label: "Deleted",
    pill: "bg-rose-500/12 text-rose-700 dark:text-rose-300 border-rose-500/25",
    dot: "bg-rose-500",
  },
  RESTORE: {
    label: "Restored",
    pill: "bg-teal-500/12 text-teal-700 dark:text-teal-300 border-teal-500/25",
    dot: "bg-teal-500",
  },
  ACTIVATE: {
    label: "Activated",
    pill: "bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-500/25",
    dot: "bg-emerald-500",
  },
  DEACTIVATE: {
    label: "Deactivated",
    pill: "bg-amber-500/12 text-amber-700 dark:text-amber-300 border-amber-500/25",
    dot: "bg-amber-500",
  },
  APPROVE: {
    label: "Approved",
    pill: "bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-500/25",
    dot: "bg-emerald-500",
  },
  REJECT: {
    label: "Rejected",
    pill: "bg-rose-500/12 text-rose-700 dark:text-rose-300 border-rose-500/25",
    dot: "bg-rose-500",
  },
  SUBMIT: {
    label: "Submitted",
    pill: "bg-indigo-500/12 text-indigo-700 dark:text-indigo-300 border-indigo-500/25",
    dot: "bg-indigo-500",
  },
  CANCEL: {
    label: "Cancelled",
    pill: "bg-orange-500/12 text-orange-700 dark:text-orange-300 border-orange-500/25",
    dot: "bg-orange-500",
  },
  LOGIN: {
    label: "Login",
    pill: "bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-500/25",
    dot: "bg-emerald-500",
  },
  LOGOUT: {
    label: "Logout",
    pill: "bg-base-200 text-base-content/80 border-base-300",
    dot: "bg-base-content/45",
  },
  LOGIN_FAILED: {
    label: "Login Failed",
    pill: "bg-rose-500/12 text-rose-700 dark:text-rose-300 border-rose-500/25",
    dot: "bg-rose-500",
  },
  PASSWORD_CHANGE: {
    label: "Password Change",
    pill: "bg-amber-500/12 text-amber-700 dark:text-amber-300 border-amber-500/25",
    dot: "bg-amber-500",
  },
  PASSWORD_RESET: {
    label: "Password Reset",
    pill: "bg-amber-500/12 text-amber-700 dark:text-amber-300 border-amber-500/25",
    dot: "bg-amber-500",
  },
  UPLOAD: {
    label: "Uploaded",
    pill: "bg-violet-500/12 text-violet-700 dark:text-violet-300 border-violet-500/25",
    dot: "bg-violet-500",
  },
  EXPORT: {
    label: "Exported",
    pill: "bg-cyan-500/12 text-cyan-700 dark:text-cyan-300 border-cyan-500/25",
    dot: "bg-cyan-500",
  },
  IMPORT: {
    label: "Imported",
    pill: "bg-cyan-500/12 text-cyan-700 dark:text-cyan-300 border-cyan-500/25",
    dot: "bg-cyan-500",
  },
  PRINT: {
    label: "Printed",
    pill: "bg-base-200 text-base-content/80 border-base-300",
    dot: "bg-base-content/45",
  },
  DOWNLOAD: {
    label: "Downloaded",
    pill: "bg-base-200 text-base-content/80 border-base-300",
    dot: "bg-base-content/45",
  },
  VIEW: {
    label: "Viewed",
    pill: "bg-base-200 text-base-content/75 border-base-300",
    dot: "bg-base-content/40",
  },
});

export function getActionMeta(action) {
  const key = String(action || "UPDATE").toUpperCase();
  return (
    ACTION_TONE_META[key] || {
      label: key,
      pill: "bg-base-200 text-base-content/80 border-base-300",
      dot: "bg-base-content/45",
    }
  );
}

export function humanizeModuleName(moduleSlug) {
  if (!moduleSlug) return "General";
  return String(moduleSlug)
    .replace(/[_-]+/g, " ")
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

export function extractAuditLogsResponse(resp) {
  if (!resp) {
    return {
      logs: [],
      meta: { total: 0, page: 1, limit: 20, totalPages: 1, summary: {}, facets: {} },
    };
  }
  const logs = Array.isArray(resp.data) ? resp.data : Array.isArray(resp) ? resp : [];
  const meta = resp.meta || {
    total: logs.length,
    page: 1,
    limit: 20,
    totalPages: 1,
    summary: {},
    facets: {},
  };
  return { logs, meta };
}

/**
 * Derive structured field diff array either from `audit_log_changes` rows or fallback `changeData` JSON.
 */
export function normalizeAuditChanges(logDetail) {
  if (!logDetail) return [];
  if (Array.isArray(logDetail.changes) && logDetail.changes.length > 0) {
    return logDetail.changes.map((c) => ({
      id: c.id,
      fieldName: c.fieldName || c.field_name,
      fieldLabel: c.fieldLabel || c.field_label || humanizeModuleName(c.fieldName || c.field_name),
      dataType: c.dataType || c.data_type || "string",
      oldValue: c.oldValue ?? c.old_value ?? null,
      newValue: c.newValue ?? c.new_value ?? null,
    }));
  }

  const changeObj = logDetail.changeData || logDetail.change_data;
  if (changeObj && typeof changeObj === "object" && !Array.isArray(changeObj)) {
    return Object.entries(changeObj).map(([field, pair], idx) => ({
      id: idx + 1,
      fieldName: field,
      fieldLabel: humanizeModuleName(field),
      dataType: typeof (pair?.new ?? pair?.old),
      oldValue:
        pair?.old === null || pair?.old === undefined
          ? null
          : typeof pair.old === "object"
            ? JSON.stringify(pair.old)
            : String(pair.old),
      newValue:
        pair?.new === null || pair?.new === undefined
          ? null
          : typeof pair.new === "object"
            ? JSON.stringify(pair.new)
            : String(pair.new),
    }));
  }

  return [];
}

/**
 * Summarize inline change preview pills for timeline / table display.
 */
export function summarizeChangeDataPreview(log, maxItems = 3) {
  const changeObj = log?.changeData || log?.change_data;
  if (!changeObj || typeof changeObj !== "object" || Array.isArray(changeObj)) return [];
  return Object.entries(changeObj)
    .slice(0, maxItems)
    .map(([field, pair]) => ({
      fieldLabel: humanizeModuleName(field),
      oldVal:
        pair?.old === null || pair?.old === undefined
          ? "—"
          : typeof pair.old === "object"
            ? "{...}"
            : String(pair.old),
      newVal:
        pair?.new === null || pair?.new === undefined
          ? "—"
          : typeof pair.new === "object"
            ? "{...}"
            : String(pair.new),
    }));
}

/**
 * Export visible audit log rows to CSV file.
 */
export function exportAuditLogsCsv(logs = []) {
  const headers = [
    "ID",
    "Timestamp",
    "Action",
    "Status",
    "Module",
    "Entity Type",
    "Entity ID",
    "Entity Name",
    "Description",
    "Actor",
    "User Email",
    "Company",
    "Branch",
    "IP Address",
    "Method",
    "URL",
    "Request ID",
  ];

  const escapeCsv = (val) => {
    const str = val === null || val === undefined ? "" : String(val);
    return `"${str.replace(/"/g, '""')}"`;
  };

  const rows = logs.map((l) => [
    l.id,
    l.createdAt || l.created_at || "",
    l.action || "",
    l.status || "",
    l.module || "",
    l.entityType || l.entity_type || "",
    l.entityId || l.entity_id || "",
    l.entityName || l.entity_name || "",
    l.description || "",
    l.actorName || l.actor_name || l.username || "",
    l.userEmail || l.user_email || "",
    l.companyName || l.company_name || "",
    l.branchName || l.branch_name || "",
    l.ipAddress || l.ip_address || "",
    l.requestMethod || l.request_method || "",
    l.requestUrl || l.request_url || "",
    l.requestId || l.request_id || "",
  ]);

  const csvContent = [headers, ...rows].map((r) => r.map(escapeCsv).join(",")).join("\n");
  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.setAttribute("download", `audit-logs-${new Date().toISOString().slice(0, 10)}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
