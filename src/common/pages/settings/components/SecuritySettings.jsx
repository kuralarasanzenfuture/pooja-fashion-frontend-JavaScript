import { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ShieldCheck,
  KeyRound,
  Cookie,
  Laptop,
  CheckCircle2,
  AlertCircle,
  Eye,
  EyeOff,
  LogOut,
  Monitor,
  Smartphone,
  RefreshCw,
  Trash2,
} from "lucide-react";
import { updatePassword, logoutAll } from "../../../../redux/auth/authSlice.js";
import { getSessions, revokeSession } from "../../../../redux/auth/auth.service.js";
import { selectAuth } from "../../../../redux/selectors/authSelectors.js";
import { formatTimestampDual, formatRelativeTime } from "../../../../features/users/utils/securityHelpers.js";
import { Button } from "../../../../common/components/ui/buttons/index.js";

export default function SecuritySettings() {
  const dispatch = useDispatch();
  const qc = useQueryClient();
  const authState = useSelector(selectAuth);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [statusMessage, setStatusMessage] = useState(null);
  const [loading, setLoading] = useState(false);
  const [revokingId, setRevokingId] = useState(null);

  const sessionId =
    authState?.session?.id || localStorage.getItem("sessionId") || "sess_cookie_pos_active";

  const {
    data: sessionsResp,
    isLoading: sessionsLoading,
    isFetching: sessionsFetching,
    refetch: refetchSessions,
  } = useQuery({
    queryKey: ["auth", "sessions"],
    queryFn: getSessions,
    staleTime: 0,
    refetchOnMount: "always",
  });

  const sessions = Array.isArray(sessionsResp)
    ? sessionsResp
    : Array.isArray(sessionsResp?.sessions)
      ? sessionsResp.sessions
      : [];

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      setStatusMessage({ type: "error", text: "New passwords do not match." });
      return;
    }
    if (newPassword.length < 8) {
      setStatusMessage({
        type: "error",
        text: "New password must be at least 8 characters long.",
      });
      return;
    }
    if (
      !/[A-Z]/.test(newPassword) ||
      !/[a-z]/.test(newPassword) ||
      !/[0-9!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]/.test(newPassword)
    ) {
      setStatusMessage({
        type: "error",
        text: "Password must include uppercase, lowercase, and a number or symbol.",
      });
      return;
    }

    setLoading(true);
    setStatusMessage(null);

    try {
      await dispatch(
        updatePassword({
          current_password: currentPassword,
          new_password: newPassword,
        })
      ).unwrap();
      setStatusMessage({
        type: "success",
        text: "Password updated successfully! All other sessions have been logged out.",
      });
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      qc.invalidateQueries({ queryKey: ["auth", "sessions"] });
    } catch (err) {
      setStatusMessage({
        type: "error",
        text: typeof err === "string" ? err : "Failed to update password.",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleRevokeSession = async (targetSessionId) => {
    setRevokingId(targetSessionId);
    try {
      await revokeSession(targetSessionId);
      await refetchSessions();
    } catch (err) {
      setStatusMessage({
        type: "error",
        text:
          err?.response?.data?.message ||
          err?.message ||
          "Failed to terminate session.",
      });
    } finally {
      setRevokingId(null);
    }
  };

  const handleLogoutAllDevices = async () => {
    if (window.confirm("Are you sure you want to sign out of all active store devices?")) {
      await dispatch(logoutAll());
    }
  };

  const labelClass = "block text-xs sm:text-[13px] font-bold text-base-content/80 mb-1.5";
  const inputClass =
    "w-full px-3.5 py-2.5 text-sm font-medium rounded-xl border border-base-300 bg-base-100 text-base-content placeholder:text-base-content/40 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-colors";

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="pb-5 border-b border-base-300">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center border border-primary/20">
            <ShieldCheck className="w-4 h-4" />
          </div>
          <h3 className="text-base sm:text-lg font-bold text-base-content font-display">
            Security, Passwords & Active Sessions
          </h3>
        </div>
        <p className="text-xs sm:text-sm text-base-content/60 mt-1 max-w-xl">
          Manage your account password, review active device sessions, and control cookie-based authentication access.
        </p>
      </div>

      {/* Cookie Auth Status Box */}
      <div className="p-5 rounded-2xl bg-base-200/50 border border-base-300 shadow-2xs space-y-3">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div className="flex items-center gap-2">
            <Cookie className="w-4 h-4 text-primary" />
            <h4 className="text-xs font-bold text-base-content uppercase tracking-wider">
              Cookie-Based Authentication
            </h4>
          </div>
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 border border-emerald-500/20">
            <CheckCircle2 className="w-3 h-3" /> Active & Secured
          </span>
        </div>

        <p className="text-xs sm:text-sm text-base-content/70 leading-relaxed">
          API requests use HTTP-only authentication cookies (
          <code className="font-mono text-xs text-primary bg-base-300/70 px-1.5 py-0.5 rounded">
            withCredentials: true
          </code>
          ) with automatic refresh-token rotation.
        </p>

        <div className="pt-2 border-t border-base-300 flex items-center justify-between flex-wrap gap-2 text-xs text-base-content/65">
          <span className="flex items-center gap-1.5 font-medium">
            <Laptop className="w-3.5 h-3.5 text-base-content/45" /> Current POS Session:
          </span>
          <span className="font-mono font-semibold text-base-content bg-base-100 border border-base-300 px-2.5 py-0.5 rounded-lg text-xs">
            {sessionId}
          </span>
        </div>
      </div>

      {/* Password Change Form */}
      <form onSubmit={handlePasswordSubmit} className="space-y-4">
        <div className="flex items-center justify-between">
          <h4 className="text-xs font-bold text-base-content uppercase tracking-wider flex items-center gap-1.5">
            <KeyRound className="w-3.5 h-3.5 text-primary" /> Change Store Password
          </h4>
        </div>

        <div className="space-y-3">
          <div>
            <label className={labelClass} htmlFor="currentPassword">
              Current Password
            </label>
            <input
              id="currentPassword"
              type={showPassword ? "text" : "password"}
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              required
              placeholder="Enter current password"
              className={inputClass}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className={labelClass} htmlFor="newPassword">
                New Password
              </label>
              <div className="relative">
                <input
                  id="newPassword"
                  type={showPassword ? "text" : "password"}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  required
                  placeholder="Min 8 chars, mixed case & symbol/digit"
                  className={`${inputClass} pr-10`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-base-content/45 hover:text-base-content transition-colors cursor-pointer"
                  aria-label={showPassword ? "Hide passwords" : "Show passwords"}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div>
              <label className={labelClass} htmlFor="confirmPassword">
                Confirm New Password
              </label>
              <input
                id="confirmPassword"
                type={showPassword ? "text" : "password"}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
                placeholder="Re-enter new password"
                className={inputClass}
              />
            </div>
          </div>
        </div>

        {statusMessage && (
          <div
            className={`p-3 text-xs sm:text-sm font-semibold rounded-xl flex items-center gap-2 ${
              statusMessage.type === "success"
                ? "bg-emerald-500/12 border border-emerald-500/25 text-emerald-700 dark:text-emerald-300"
                : "bg-rose-500/10 border border-rose-500/25 text-rose-600 dark:text-rose-400"
            }`}
          >
            {statusMessage.type === "success" ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0" />
            )}
            <span>{statusMessage.text}</span>
          </div>
        )}

        <div className="flex items-center justify-between flex-wrap gap-3 pt-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            icon={LogOut}
            onClick={handleLogoutAllDevices}
            className="text-rose-600 hover:text-rose-700 border-rose-500/30 hover:bg-rose-500/10"
          >
            Sign out all devices
          </Button>

          <Button type="submit" variant="clip-six" size="md" loading={loading}>
            Update Account Password
          </Button>
        </div>
      </form>

      {/* Personal Active Sessions List */}
      <div className="pt-5 border-t border-base-300 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h4 className="text-xs font-bold text-base-content uppercase tracking-wider flex items-center gap-1.5">
              <Monitor className="w-3.5 h-3.5 text-primary" /> Active Sessions ({sessions.length})
            </h4>
            <p className="text-xs text-base-content/55 mt-0.5">
              Devices currently signed into your account.
            </p>
          </div>
          <button
            type="button"
            onClick={() => refetchSessions()}
            disabled={sessionsFetching}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-base-300 bg-base-100 text-xs font-semibold hover:bg-base-200 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${sessionsFetching ? "animate-spin text-primary" : ""}`} />
            Refresh
          </button>
        </div>

        {sessionsLoading && sessions.length === 0 ? (
          <div className="space-y-2">
            <div className="h-14 rounded-xl bg-base-200/70 animate-pulse" />
            <div className="h-14 rounded-xl bg-base-200/70 animate-pulse" />
          </div>
        ) : sessions.length === 0 ? (
          <div className="p-4 rounded-xl border border-base-300 bg-base-200/35 text-xs sm:text-sm text-base-content/60">
            No active device sessions returned for this account.
          </div>
        ) : (
          <div className="space-y-2">
            {sessions.map((s) => {
              const DeviceIcon =
                String(s.deviceType || "").toLowerCase() === "mobile" ? Smartphone : Monitor;
              const ts = formatTimestampDual(s.lastActivityAt || s.createdAt);
              const isCurrent = Boolean(s.isCurrent || String(s.id) === String(sessionId));

              return (
                <div
                  key={s.id}
                  className="p-3.5 rounded-xl border border-base-300 bg-base-100 flex items-center justify-between gap-3 flex-wrap"
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                      <DeviceIcon className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-sm font-semibold text-base-content">
                          {s.deviceName || `${s.browser || "Browser"} · ${s.operatingSystem || "OS"}`}
                        </span>
                        {isCurrent && (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border border-emerald-500/25">
                            Current Device
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-base-content/60 mt-0.5 flex items-center gap-2 flex-wrap tabular-nums">
                        <span>{s.ipAddress || "127.0.0.1"}</span>
                        <span>•</span>
                        <span>
                          {ts.date} · {ts.time12} ({ts.time24})
                        </span>
                        {s.lastActivityAt && (
                          <span className="text-base-content/45">
                            ({formatRelativeTime(s.lastActivityAt)})
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {!isCurrent && (
                    <button
                      type="button"
                      onClick={() => handleRevokeSession(s.id)}
                      disabled={revokingId === s.id}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-rose-500/25 bg-rose-500/8 text-rose-600 dark:text-rose-400 text-xs font-semibold hover:bg-rose-500/15 cursor-pointer disabled:opacity-50"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      {revokingId === s.id ? "Revoking..." : "Revoke"}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
