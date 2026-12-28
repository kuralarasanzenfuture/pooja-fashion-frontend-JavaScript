import { useMemo, useState } from "react";
import { Search, Building, User, History, X, Globe, Monitor, Smartphone } from "lucide-react";
import MasterFilterDropdown from "../../../common/components/ui/dropdown/MasterFilterDropdown.jsx";
import Pagination from "../../../common/components/ui/pagination/Pagination.jsx";
import { DateRangePicker } from "../../../common/components/ui/date/index.js";
import CopyCodeBadge from "../../../common/components/CopyCodeBadge.jsx";
import { useUserLoginHistory } from "../hooks/useUserSecurity.js";
import {
  LOGIN_STATUS_META,
  extractSecurityListResponse,
  formatRelativeTime,
  formatTimestampDual,
} from "../utils/securityHelpers.js";

export default function LoginHistoryTab({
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
  const [statusFilter, setStatusFilter] = useState("");
  const [dateRange, setDateRange] = useState({ fromDate: "", toDate: "" });

  const queryParams = useMemo(() => {
    const p = { page, limit };
    if (canSelectCompany && companyId) p.company_id = Number(companyId);
    if (userId) p.user_id = Number(userId);
    if (statusFilter) p.status = statusFilter;
    if (dateRange.fromDate) p.start_date = dateRange.fromDate;
    if (dateRange.toDate) p.end_date = dateRange.toDate;
    if (search.trim()) p.search = search.trim();
    return p;
  }, [page, limit, canSelectCompany, companyId, userId, statusFilter, dateRange, search]);

  const { data: resp, isLoading, isFetching } = useUserLoginHistory(queryParams);
  const { items: events, meta } = useMemo(() => extractSecurityListResponse(resp), [resp]);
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

  const hasFilters = Boolean(
    search.trim() || companyId || userId || statusFilter || dateRange.fromDate || dateRange.toDate
  );

  return (
    <div>
      {/* KPI Summary Strip */}
      <div className="px-5 py-4 border-b border-base-200 bg-base-100 flex flex-wrap items-center gap-2.5">
        <div className="px-3.5 py-2 rounded-xl border border-base-300 bg-base-200/35 flex items-center gap-2.5">
          <span className="text-sm font-medium text-base-content/70">Total events</span>
          <span className="text-base font-bold text-base-content tabular-nums">
            {summary.total_events ?? 0}
          </span>
        </div>

        <div className="px-3.5 py-2 rounded-xl border border-emerald-500/25 bg-emerald-500/6 flex items-center gap-2.5">
          <span className="w-2 h-2 rounded-full bg-emerald-500" />
          <span className="text-sm font-medium text-base-content/75">Success</span>
          <span className="text-base font-bold text-base-content tabular-nums">
            {summary.success_count ?? 0}
          </span>
        </div>

        <div className="px-3.5 py-2 rounded-xl border border-rose-500/25 bg-rose-500/6 flex items-center gap-2.5">
          <span className="w-2 h-2 rounded-full bg-rose-500" />
          <span className="text-sm font-medium text-base-content/75">Failed</span>
          <span className="text-base font-bold text-base-content tabular-nums">
            {summary.failed_count ?? 0}
          </span>
        </div>

        <div className="px-3.5 py-2 rounded-xl border border-purple-500/25 bg-purple-500/6 flex items-center gap-2.5">
          <span className="text-sm font-medium text-base-content/75">Blocked / Locked</span>
          <span className="text-base font-bold text-base-content tabular-nums">
            {(summary.blocked_count ?? 0) + (summary.locked_count ?? 0)}
          </span>
        </div>

        <div className="px-3.5 py-2 rounded-xl border border-base-300 bg-base-200/35 flex items-center gap-2.5">
          <span className="text-sm font-medium text-base-content/70">Logouts</span>
          <span className="text-base font-bold text-base-content tabular-nums">
            {summary.logout_count ?? 0}
          </span>
        </div>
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
              placeholder="Search user, IP, reason, browser..."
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
              minWidth="min-w-[165px]"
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
            minWidth="min-w-[175px]"
          />

          <DateRangePicker
            fromDate={dateRange.fromDate}
            toDate={dateRange.toDate}
            onChange={(next) => {
              setDateRange({
                fromDate: next?.fromDate || "",
                toDate: next?.toDate || "",
              });
              setPage(1);
            }}
            placeholder="Login date range"
            size="sm"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2.5 text-sm">
          <div className="inline-flex items-center rounded-lg border border-base-300 bg-base-100 p-0.5 flex-wrap">
            {[
              { id: "", label: "All" },
              { id: "success", label: "Success" },
              { id: "failed", label: "Failed" },
              { id: "blocked", label: "Blocked" },
              { id: "locked", label: "Locked" },
              { id: "logout", label: "Logout" },
            ].map((opt) => (
              <button
                key={opt.id || "all"}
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
                setStatusFilter("");
                setDateRange({ fromDate: "", toDate: "" });
                setPage(1);
              }}
              className="text-sm font-medium text-rose-600 hover:underline cursor-pointer"
            >
              Reset
            </button>
          )}
        </div>
      </div>

      {/* Audit Table */}
      <div className={`overflow-x-auto ${isFetching ? "opacity-75 transition-opacity" : ""}`}>
        {isLoading ? (
          <div className="p-8 space-y-2.5">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="h-12 rounded-lg bg-base-200/70 animate-pulse" />
            ))}
          </div>
        ) : events.length === 0 ? (
          <div className="p-12 text-center space-y-2">
            <History className="w-8 h-8 mx-auto text-base-content/35" />
            <p className="text-base font-semibold text-base-content">No login events recorded</p>
            <p className="text-sm text-base-content/60">
              {hasFilters
                ? "Try broadening your search, date range, or outcome filter."
                : "Sign-in attempts, failures, lockouts, and logouts will appear here."}
            </p>
          </div>
        ) : (
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-base-300 bg-base-200/35 text-[0.8125rem] sm:text-sm font-semibold text-base-content/70">
                <th className="py-3 px-5">Timestamp</th>
                <th className="py-3 px-4">User / Attempted</th>
                <th className="py-3 px-4">Outcome</th>
                <th className="py-3 px-4">Details</th>
                <th className="py-3 px-4">Client & Browser</th>
                <th className="py-3 px-5">IP Address</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-base-200 text-sm">
              {events.map((ev) => {
                const statusMeta = LOGIN_STATUS_META[ev.status] || LOGIN_STATUS_META.logout;
                const ts = formatTimestampDual(ev.login_at);
                const isMobile = String(ev.device_type || "").toLowerCase() === "mobile";

                return (
                  <tr key={ev.id} className="hover:bg-base-200/20 transition-colors">
                    <td className="py-3.5 px-5 align-top whitespace-nowrap">
                      <div className="font-medium text-base-content">{ts.date}</div>
                      <div className="text-xs sm:text-[0.8125rem] text-base-content/60 tabular-nums mt-0.5">
                        {ts.time12} · {ts.time24}
                        {ev.login_at && (
                          <span className="ml-1.5 text-base-content/45">
                            ({formatRelativeTime(ev.login_at)})
                          </span>
                        )}
                      </div>
                    </td>

                    <td className="py-3.5 px-4 align-top">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-semibold text-[0.9375rem] text-base-content">
                          {ev.username ? `@${ev.username}` : "Unknown identifier"}
                        </span>
                        {!ev.user_id && (
                          <span className="px-2 py-0.5 rounded bg-rose-500/10 text-rose-600 dark:text-rose-400 text-xs font-medium">
                            Unmatched user
                          </span>
                        )}
                      </div>
                      <div className="text-xs sm:text-[0.8125rem] text-base-content/60 mt-0.5 flex items-center gap-1.5 flex-wrap">
                        {ev.email && <span>{ev.email}</span>}
                        {ev.role_name && (
                          <span className="px-1.5 py-0.5 rounded bg-base-200 text-base-content/75 font-medium">
                            {ev.role_name}
                          </span>
                        )}
                      </div>
                    </td>

                    <td className="py-3.5 px-4 align-top whitespace-nowrap">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border text-xs sm:text-[0.8125rem] font-semibold ${statusMeta.pill}`}
                      >
                        <span className={`w-1.5 h-1.5 rounded-full ${statusMeta.dot}`} />
                        {statusMeta.label}
                      </span>
                    </td>

                    <td className="py-3.5 px-4 align-top max-w-xs">
                      <div className="text-base-content/85">
                        {ev.reason || "—"}
                      </div>
                      {ev.city || ev.country_name ? (
                        <div className="flex items-center gap-1 text-xs text-base-content/55 mt-0.5">
                          <Globe className="w-3 h-3" />
                          <span>{[ev.city, ev.country_name].filter(Boolean).join(", ")}</span>
                        </div>
                      ) : null}
                    </td>

                    <td className="py-3.5 px-4 align-top">
                      <div className="flex items-center gap-2">
                        {isMobile ? (
                          <Smartphone className="w-3.5 h-3.5 text-base-content/50 shrink-0" />
                        ) : (
                          <Monitor className="w-3.5 h-3.5 text-base-content/50 shrink-0" />
                        )}
                        <span className="font-medium text-base-content">
                          {ev.browser
                            ? `${ev.browser}${ev.browser_version ? ` ${ev.browser_version}` : ""}`
                            : ev.device_name || "Unknown client"}
                        </span>
                      </div>
                      <div className="text-xs sm:text-[0.8125rem] text-base-content/60 mt-0.5">
                        {[
                          ev.operating_system
                            ? `${ev.operating_system}${ev.os_version ? ` ${ev.os_version}` : ""}`
                            : null,
                          ev.device_type,
                        ]
                          .filter(Boolean)
                          .join(" · ") || "—"}
                      </div>
                    </td>

                    <td className="py-3.5 px-5 align-top whitespace-nowrap">
                      {ev.ip_address ? (
                        <CopyCodeBadge code={ev.ip_address} size="xs" />
                      ) : (
                        <span className="text-base-content/45">—</span>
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
      {!isLoading && events.length > 0 && (
        <div className="px-5 py-3.5 border-t border-base-200">
          <Pagination
            currentPage={meta.page || page}
            totalPages={meta.totalPages || 1}
            totalItems={meta.total || events.length}
            itemsPerPage={limit}
            onPageChange={(nextPage) => setPage(nextPage)}
            onItemsPerPageChange={(nextLimit) => {
              setLimit(nextLimit);
              setPage(1);
            }}
          />
        </div>
      )}
    </div>
  );
}
