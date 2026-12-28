/**
 * Shared formatting, unwrapping, and status metadata helpers for
 * User Sessions, Login History, and Password History views.
 */

export function extractSecurityListResponse(resp) {
  if (!resp) {
    return { items: [], meta: { total: 0, page: 1, limit: 20, totalPages: 1, summary: {} } };
  }
  const items = Array.isArray(resp.data)
    ? resp.data
    : Array.isArray(resp.history)
      ? resp.history
      : Array.isArray(resp)
        ? resp
        : [];
  const meta = resp.meta || {
    total: items.length,
    page: 1,
    limit: 20,
    totalPages: 1,
    summary: {},
  };
  return { items, meta };
}

/**
 * Formats an ISO timestamp into readable date + both 12-hour and 24-hour (railway) time.
 */
export function formatTimestampDual(value) {
  if (!value) return { date: "—", time12: "", time24: "", full: "—" };
  const dt = new Date(value);
  if (Number.isNaN(dt.getTime())) return { date: "—", time12: "", time24: "", full: "—" };

  const date = dt.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
  const time12 = dt.toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
  const time24 = dt.toLocaleTimeString("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });

  return {
    date,
    time12,
    time24,
    full: `${date} · ${time12} (${time24})`,
  };
}

export function formatRelativeTime(value) {
  if (!value) return "";
  const dt = new Date(value);
  const diffMs = Date.now() - dt.getTime();
  if (Number.isNaN(diffMs)) return "";

  const absSeconds = Math.floor(Math.abs(diffMs) / 1000);
  const isFuture = diffMs < 0;

  let text;
  if (absSeconds < 60) text = "just now";
  else if (absSeconds < 3600) text = `${Math.floor(absSeconds / 60)}m`;
  else if (absSeconds < 86400) text = `${Math.floor(absSeconds / 3600)}h`;
  else text = `${Math.floor(absSeconds / 86400)}d`;

  if (text === "just now") return text;
  return isFuture ? `in ${text}` : `${text} ago`;
}

export const SESSION_STATUS_META = Object.freeze({
  active: {
    label: "Active",
    pill: "bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-500/25",
    dot: "bg-emerald-500",
  },
  expired: {
    label: "Expired",
    pill: "bg-amber-500/12 text-amber-700 dark:text-amber-300 border-amber-500/25",
    dot: "bg-amber-500",
  },
  revoked: {
    label: "Revoked",
    pill: "bg-rose-500/12 text-rose-700 dark:text-rose-300 border-rose-500/25",
    dot: "bg-rose-500",
  },
});

export const LOGIN_STATUS_META = Object.freeze({
  success: {
    label: "Success",
    pill: "bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-500/25",
    dot: "bg-emerald-500",
  },
  failed: {
    label: "Failed",
    pill: "bg-rose-500/12 text-rose-700 dark:text-rose-300 border-rose-500/25",
    dot: "bg-rose-500",
  },
  blocked: {
    label: "Blocked",
    pill: "bg-orange-500/12 text-orange-700 dark:text-orange-300 border-orange-500/25",
    dot: "bg-orange-500",
  },
  locked: {
    label: "Locked",
    pill: "bg-purple-500/12 text-purple-700 dark:text-purple-300 border-purple-500/25",
    dot: "bg-purple-500",
  },
  logout: {
    label: "Logout",
    pill: "bg-base-200 text-base-content/75 border-base-300",
    dot: "bg-base-content/40",
  },
});
