import { useMemo, useState } from "react";
import {
  Search,
  Monitor,
  Smartphone,
  Tablet,
  Terminal,
  Building,
  User,
  ShieldAlert,
  LogOut,
  X,
  Laptop,
} from "lucide-react";
import { Button } from "../../../common/components/ui/buttons/index.js";
import MasterFilterDropdown from "../../../common/components/ui/dropdown/MasterFilterDropdown.jsx";
import Pagination from "../../../common/components/ui/pagination/Pagination.jsx";
import CopyCodeBadge from "../../../common/components/CopyCodeBadge.jsx";
import { toast } from "../../../common/components/toast/index.js";
import { ConfirmPermissionActionModal } from "../../permissions/components/PermissionModals.jsx";
import {
  useUserSessions,
  useRevokeUserSession,
  useRevokeAllUserSessions,
} from "../hooks/useUserSecurity.js";
import { extractUserApiError } from "../hooks/useUsers.js";
import {
  SESSION_STATUS_META,
  extractSecurityListResponse,
  formatRelativeTime,
  formatTimestampDual,
} from "../utils/securityHelpers.js";

function DeviceIcon({ deviceType }) {
  const type = String(deviceType || "").toLowerCase();
  if (type === "mobile") return <Smartphone className="w-4 h-4 text-primary" />;
  if (type === "tablet") return <Tablet className="w-4 h-4 text-primary" />;
  if (type.includes("bot") || type.includes("tool")) {
    return <Terminal className="w-4 h-4 text-amber-500" />;
  }
  return <Monitor className="w-4 h-4 text-primary" />;
}

export default function UserSessionsTab({
  companies = [],
  canSelectCompany = false,
  users = [],
  initialUserId = "",
}) {
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [search, setSearch] = useState("");
  const [companyId, setCompanyId] = useState("");
  const [userId, setUserId] = useState(initialUserId);
  const [statusFilter, setStatusFilter] = useState("all");
  const [deviceFilter, setDeviceFilter] = useState("");
  const [confirmState, setConfirmState] = useState({ open: false, mode: null, target: null });

  const queryParams = useMemo(() => {
    const p = {
      page,
      limit,
      status: statusFilter,
    };
    if (canSelectCompany && companyId) p.company_id = Number(companyId);
    if (userId) p.user_id = Number(userId);
    if (deviceFilter) p.device_type = deviceFilter;
    if (search.trim()) p.search = search.trim();
    return p;
  }, [page, limit, statusFilter, canSelectCompany, companyId, userId, deviceFilter, search]);

  const { data: resp, isLoading, isFetching } = useUserSessions(queryParams);
  const revokeOneMutation = useRevokeUserSession();
  const revokeAllMutation = useRevokeAllUserSessions();

  const { items: sessions, meta } = useMemo(() => extractSecurityListResponse(resp), [resp]);
  const summary = meta?.summary || {};

  const companyOptions = useMemo(
    () => [
      { value: "", label: "All companies" },
      ...companies.map((c) => ({
        value: String(c.id),
        label: c.companyName || c.company_name || `Company #${c.id}`,
        badge: c.companyCode || null,
        icon: Building,
      })),
    ],
    [companies]
  );

  const userOptions = useMemo(
    () => [
      { value: "", label: "All users" },
      ...users.map((u) => ({
        value: String(u.id),
        label: u.username,
        badge: u.roleCode || u.role_code || u.role?.role_code || null,
        icon: User,
      })),
    ],
    [users]
  );

  const selectedUserObj = useMemo(
    () => (userId ? users.find((u) => String(u.id) === String(userId)) || null : null),
    [users, userId]
  );

  const handleConfirmRevoke = async () => {
    const { mode, target } = confirmState;
    try {
      if (mode === "single" && target?.id) {
        await revokeOneMutation.mutateAsync(target.id);
        toast.success(`Terminated session for @${target.username}.`);
      } else if (mode === "all-user" && target?.id) {
        const res = await revokeAllUserSessionsResult(target.id);
        toast.success(
          `Ended ${res?.data?.revoked_count ?? 0} active session(s) for @${target.username}.`
        );
      }
      setConfirmState({ open: false, mode: null, target: null });
    } catch (err) {
      toast.error(extractUserApiError(err, "Failed to terminate session."));
    }
  };

  const revokeAllUserSessionsResult = (targetId) => revokeAllMutation.mutateAsync(targetId);

  const hasFilters = Boolean(
    search.trim() || companyId || userId || statusFilter !== "all" || deviceFilter
  );

  return (
    <div>
      {/* KPI Summary Strip & Quick Actions */}
      <div className="px-5 py-4 border-b border-base-200 bg-base-100 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="px-3.5 py-2 rounded-xl border border-emerald-500/25 bg-emerald-500/6 flex items-center gap-2.5">
            <span className="w-2 h-2 rounded-full bg-emerald-500" />
            <span className="text-sm font-medium text-base-content/75">Active</span>
            <span className="text-base font-bold text-base-content tabular-nums">
              {summary.active_sessions ?? 0}
            </span>
          </div>

          <div className="px-3.5 py-2 rounded-xl border border-base-300 bg-base-200/35 flex items-center gap-2.5">
            <span className="text-sm font-medium text-base-content/70">Active users</span>
            <span className="text-base font-bold text-base-content tabular-nums">
              {summary.active_users_count ?? 0}
            </span>
          </div>

          <div className="px-3.5 py-2 rounded-xl border border-base-300 bg-base-200/35 flex items-center gap-2.5">
            <span className="text-sm font-medium text-base-content/70">Revoked</span>
            <span className="text-base font-bold text-base-content tabular-nums">
              {summary.revoked_sessions ?? 0}
            </span>
          </div>

          <div className="px-3.5 py-2 rounded-xl border border-base-300 bg-base-200/35 flex items-center gap-2.5">
            <span className="text-sm font-medium text-base-content/70">Expired</span>
            <span className="text-base font-bold text-base-content tabular-nums">
              {summary.expired_sessions ?? 0}
            </span>
          </div>
        </div>

        {selectedUserObj && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() =>
              setConfirmState({ open: true, mode: "all-user", target: selectedUserObj })
            }
            className="text-rose-600 border-rose-500/30 hover:bg-rose-500/10"
          >
            <LogOut className="w-4 h-4 mr-1.5" />
            End all sessions for @{selectedUserObj.username}
          </Button>
        )}
      </div>

      {/* Filters Toolbar */}
      <div className="px-5 py-3 border-b border-base-200 bg-base-200/20 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5 flex-1">
          <div className="relative min-w-[230px] flex-1 max-w-sm">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-base-content/45" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search user, IP, browser, OS..."
              className="w-full pl-9 pr-8 py-2 text-sm rounded-lg border border-base-300 bg-base-100 text-base-content placeholder:text-base-content/45 focus:outline-none focus:border-primary"
            />
            {search && (
              <button
                type="button"
                onClick={() => {
                  setSearch("");
                  setPage(1);
                }}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-base-content/45 hover:text-base-content"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {canSelectCompany && companies.length > 0 && (
            <MasterFilterDropdown
              label="All companies"
              value={companyId}
              options={companyOptions}
              onChange={(v) => {
                setCompanyId(v);
                setPage(1);
              }}
              icon={Building}
              minWidth="min-w-[170px]"
            />
          )}

          <MasterFilterDropdown
            label="All users"
            value={userId}
            options={userOptions}
            onChange={(v) => {
              setUserId(v);
              setPage(1);
            }}
            icon={User}
            searchable={true}
            minWidth="min-w-[180px]"
          />

          <MasterFilterDropdown
            label="All devices"
            value={deviceFilter}
            options={[
              { value: "", label: "All devices" },
              { value: "Desktop", label: "Desktop" },
              { value: "Mobile", label: "Mobile" },
              { value: "Tablet", label: "Tablet" },
              { value: "Bot/Tool", label: "Bot / API Tool" },
            ]}
            onChange={(v) => {
              setDeviceFilter(v);
              setPage(1);
            }}
            icon={Laptop}
            minWidth="min-w-[155px]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2.5 text-sm">
          <div className="inline-flex items-center rounded-lg border border-base-300 bg-base-100 p-0.5">
            {[
              { id: "all", label: "All" },
              { id: "active", label: "Active" },
              { id: "revoked", label: "Revoked" },
              { id: "expired", label: "Expired" },
            ].map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => {
                  setStatusFilter(opt.id);
                  setPage(1);
                }}
                className={`px-3 py-1 rounded-md font-medium transition-colors cursor-pointer ${
                  statusFilter === opt.id
                    ? "bg-base-200 text-base-content font-semibold"
                    : "text-base-content/60 hover:text-base-content"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {hasFilters && (
            <button
              type="button"
              onClick={() => {
                setSearch("");
                setCompanyId("");
                setUserId("");
                setStatusFilter("all");
                setDeviceFilter("");
                setPage(1);
              }}
              className="text-sm font-medium text-rose-600 hover:underline cursor-pointer"
            >
              Reset
            </button>
          )}
        </div>
      </div>

      {/* Sessions Table */}
      <div className={`overflow-x-auto ${isFetching ? "opacity-75 transition-opacity" : ""}`}>
        {isLoading ? (
          <div className="p-8 space-y-2.5">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="h-12 rounded-lg bg-base-200/70 animate-pulse" />
            ))}
          </div>
        ) : sessions.length === 0 ? (
          <div className="p-12 text-center space-y-2">
            <Laptop className="w-8 h-8 mx-auto text-base-content/35" />
            <p className="text-base font-semibold text-base-content">No user sessions found</p>
            <p className="text-sm text-base-content/60">
              {hasFilters
                ? "Try clearing or adjusting your active filters."
                : "Authenticated user sessions will appear here once users sign in."}
            </p>
          </div>
        ) : (
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-base-300 bg-base-200/35 text-[0.8125rem] sm:text-sm font-semibold text-base-content/70">
                <th className="py-3 px-5">User</th>
                <th className="py-3 px-4">Device & Browser</th>
                <th className="py-3 px-4">IP Address</th>
                <th className="py-3 px-4">Last Activity</th>
                <th className="py-3 px-4">Status & Expiry</th>
                <th className="py-3 px-5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-base-200 text-sm">
              {sessions.map((s) => {
                const effStatus =
                  s.effective_status ||
                  (!s.is_active ? "revoked" : s.is_expired ? "expired" : "active");
                const statusMeta = SESSION_STATUS_META[effStatus] || SESSION_STATUS_META.active;
                const activityTs = formatTimestampDual(s.last_activity_at || s.created_at);
                const expiryTs = formatTimestampDual(s.revoked_at || s.expires_at);
                const canRevoke = effStatus === "active";

                return (
                  <tr key={s.id} className="hover:bg-base-200/20 transition-colors">
                    <td className="py-3.5 px-5 align-top">
                      <div className="flex items-start gap-3">
                        <div className="w-9 h-9 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary font-bold text-xs shrink-0">
                          {(s.username || "U").slice(0, 2).toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-semibold text-[0.9375rem] text-base-content">
                              @{s.username}
                            </span>
                            {s.is_current && (
                              <span className="px-2 py-0.5 rounded-md bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border border-emerald-500/25 text-xs font-semibold">
                                This session
                              </span>
                            )}
                          </div>
                          <div className="text-xs sm:text-[0.8125rem] text-base-content/60 mt-0.5 flex items-center gap-1.5 flex-wrap">
                            {s.display_name && <span>{s.display_name}</span>}
                            {s.role_name && (
                              <span className="px-1.5 py-0.5 rounded bg-base-200 text-base-content/75 font-medium">
                                {s.role_name}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    </td>

                    <td className="py-3.5 px-4 align-top">
                      <div className="flex items-start gap-2.5">
                        <div className="mt-0.5 p-1.5 rounded-lg bg-base-200/60 shrink-0">
                          <DeviceIcon deviceType={s.device_type} />
                        </div>
                        <div className="min-w-0">
                          <div className="font-medium text-base-content">
                            {s.device_name ||
                              `${s.operating_system || "Unknown OS"} (${s.browser || "Browser"})`}
                          </div>
                          <div className="text-xs sm:text-[0.8125rem] text-base-content/60 mt-0.5">
                            {[
                              s.browser
                                ? `${s.browser}${s.browser_version ? ` ${s.browser_version}` : ""}`
                                : null,
                              s.operating_system
                                ? `${s.operating_system}${s.os_version ? ` ${s.os_version}` : ""}`
                                : null,
                              s.device_type,
                            ]
                              .filter(Boolean)
                              .join(" · ") || "Unknown client"}
                          </div>
                        </div>
                      </div>
                    </td>

                    <td className="py-3.5 px-4 align-top whitespace-nowrap">
                      {s.ip_address ? (
                        <CopyCodeBadge code={s.ip_address} size="xs" />
                      ) : (
                        <span className="text-base-content/45">—</span>
                      )}
                    </td>

                    <td className="py-3.5 px-4 align-top whitespace-nowrap">
                      <div className="font-medium text-base-content">{activityTs.date}</div>
                      <div className="text-xs sm:text-[0.8125rem] text-base-content/60 tabular-nums mt-0.5">
                        {activityTs.time12} · {activityTs.time24}
                        {s.last_activity_at && (
                          <span className="ml-1.5 text-base-content/45">
                            ({formatRelativeTime(s.last_activity_at)})
                          </span>
                        )}
                      </div>
                    </td>

                    <td className="py-3.5 px-4 align-top">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border text-xs sm:text-[0.8125rem] font-semibold ${statusMeta.pill}`}
                      >
                        <span className={`w-1.5 h-1.5 rounded-full ${statusMeta.dot}`} />
                        {statusMeta.label}
                      </span>
                      <div className="text-xs text-base-content/60 mt-1 max-w-[210px] truncate">
                        {effStatus === "revoked"
                          ? s.revoked_reason || `Revoked ${expiryTs.date}`
                          : effStatus === "expired"
                            ? `Expired ${expiryTs.date}`
                            : `Expires ${expiryTs.date}`}
                      </div>
                    </td>

                    <td className="py-3.5 px-5 align-top text-right whitespace-nowrap">
                      {canRevoke ? (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() =>
                            setConfirmState({ open: true, mode: "single", target: s })
                          }
                          className="text-rose-600 border-rose-500/30 hover:bg-rose-500/10"
                        >
                          <ShieldAlert className="w-3.5 h-3.5 mr-1" />
                          Revoke
                        </Button>
                      ) : (
                        <span className="text-xs text-base-content/40">Ended</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {/* Pagination */}
      {!isLoading && sessions.length > 0 && (
        <div className="px-5 py-3.5 border-t border-base-200">
          <Pagination
            currentPage={meta.page || page}
            totalPages={meta.totalPages || 1}
            totalItems={meta.total || sessions.length}
            itemsPerPage={limit}
            onPageChange={(nextPage) => setPage(nextPage)}
            onItemsPerPageChange={(nextLimit) => {
              setLimit(nextLimit);
              setPage(1);
            }}
          />
        </div>
      )}

      <ConfirmPermissionActionModal
        isOpen={confirmState.open}
        onClose={() => setConfirmState({ open: false, mode: null, target: null })}
        title={
          confirmState.mode === "all-user"
            ? `End all active sessions for @${confirmState.target?.username || "user"}`
            : "Revoke active user session"
        }
        description={
          confirmState.mode === "all-user"
            ? `This will immediately log out @${confirmState.target?.username || "this user"} from every active device and invalidate their refresh tokens.`
            : `Terminate the active session on ${confirmState.target?.device_name || "this device"} for @${confirmState.target?.username || "user"}?${confirmState.target?.is_current ? " Note: This is your current browser session." : ""}`
        }
        confirmLabel={confirmState.mode === "all-user" ? "End all sessions" : "Revoke session"}
        tone="danger"
        onConfirm={handleConfirmRevoke}
        isProcessing={revokeOneMutation.isPending || revokeAllMutation.isPending}
      />
    </div>
  );
}
