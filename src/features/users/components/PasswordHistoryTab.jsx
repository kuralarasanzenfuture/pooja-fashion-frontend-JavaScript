import { useMemo, useState } from "react";
import {
  Search,
  Building,
  User,
  KeyRound,
  ShieldCheck,
  AlertTriangle,
  Lock,
  X,
} from "lucide-react";
import { Button } from "../../../common/components/ui/buttons/index.js";
import MasterFilterDropdown from "../../../common/components/ui/dropdown/MasterFilterDropdown.jsx";
import Pagination from "../../../common/components/ui/pagination/Pagination.jsx";
import { DateRangePicker } from "../../../common/components/ui/date/index.js";
import { toast } from "../../../common/components/toast/index.js";
import UserPasswordModal from "./UserPasswordModal.jsx";
import { useChangePassword, extractUserApiError } from "../hooks/useUsers.js";
import {
  usePasswordHistory,
  useToggleForcePasswordChange,
} from "../hooks/useUserSecurity.js";
import {
  extractSecurityListResponse,
  formatRelativeTime,
  formatTimestampDual,
} from "../utils/securityHelpers.js";

export default function PasswordHistoryTab({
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
  const [policyFilter, setPolicyFilter] = useState(""); // "" | "true" | "false"
  const [dateRange, setDateRange] = useState({ fromDate: "", toDate: "" });
  const [resetTarget, setResetTarget] = useState(null);

  const queryParams = useMemo(() => {
    const p = { page, limit };
    if (canSelectCompany && companyId) p.company_id = Number(companyId);
    if (userId) p.user_id = Number(userId);
    if (policyFilter !== "") p.must_change_password = policyFilter === "true";
    if (dateRange.fromDate) p.start_date = dateRange.fromDate;
    if (dateRange.toDate) p.end_date = dateRange.toDate;
    if (search.trim()) p.search = search.trim();
    return p;
  }, [page, limit, canSelectCompany, companyId, userId, policyFilter, dateRange, search]);

  const { data: resp, isLoading, isFetching } = usePasswordHistory(queryParams);
  const forceChangeMutation = useToggleForcePasswordChange();
  const passwordMutation = useChangePassword();

  const { items: entries, meta } = useMemo(() => extractSecurityListResponse(resp), [resp]);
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

  const handleToggleMustChange = async (entry) => {
    const nextFlag = !entry.must_change_password;
    try {
      await forceChangeMutation.mutateAsync({
        userId: entry.user_id,
        mustChangePassword: nextFlag,
      });
      toast.success(
        nextFlag
          ? `@${entry.username} marked to rotate password on next update.`
          : `Cleared password change requirement for @${entry.username}.`
      );
    } catch (err) {
      toast.error(extractUserApiError(err, "Failed to update password requirement."));
    }
  };

  const handleResetPasswordConfirm = async (targetUserId, data) => {
    try {
      await passwordMutation.mutateAsync({ id: targetUserId, data });
      toast.success(`Password rotated for @${resetTarget?.username || "user"}.`);
      setResetTarget(null);
    } catch (err) {
      toast.error(extractUserApiError(err, "Failed to rotate password."));
      throw err;
    }
  };

  const hasFilters = Boolean(
    search.trim() ||
      companyId ||
      userId ||
      policyFilter !== "" ||
      dateRange.fromDate ||
      dateRange.toDate
  );

  return (
    <div>
      {/* Security Policy Summary Bar */}
      <div className="px-5 py-4 border-b border-base-200 bg-base-100 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="px-3.5 py-2 rounded-xl border border-base-300 bg-base-200/35 flex items-center gap-2.5">
            <span className="text-sm font-medium text-base-content/70">Recorded rotations</span>
            <span className="text-base font-bold text-base-content tabular-nums">
              {summary.total_entries ?? 0}
            </span>
          </div>

          <div className="px-3.5 py-2 rounded-xl border border-emerald-500/25 bg-emerald-500/6 flex items-center gap-2.5">
            <span className="text-sm font-medium text-base-content/75">Accounts tracked</span>
            <span className="text-base font-bold text-base-content tabular-nums">
              {summary.users_with_history ?? 0} / {summary.total_users_count ?? 0}
            </span>
          </div>

          <div className="px-3.5 py-2 rounded-xl border border-base-300 bg-base-200/35 flex items-center gap-2.5">
            <span className="text-sm font-medium text-base-content/70">Last 30 days</span>
            <span className="text-base font-bold text-base-content tabular-nums">
              {summary.changes_last_30_days ?? 0}
            </span>
          </div>

          <div className="px-3.5 py-2 rounded-xl border border-amber-500/25 bg-amber-500/6 flex items-center gap-2.5">
            <span className="text-sm font-medium text-base-content/75">Rotation flagged</span>
            <span className="text-base font-bold text-base-content tabular-nums">
              {summary.must_change_count ?? 0}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-base-200/50 border border-base-300 text-xs sm:text-[0.8125rem] text-base-content/70">
          <Lock className="w-3.5 h-3.5 text-primary shrink-0" />
          <span>Last 5 credentials blocked on self-change · Hashes remain server-only</span>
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
              placeholder="Search user, email, staff code..."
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
            placeholder="Rotation date range"
            size="sm"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2.5 text-sm">
          <div className="inline-flex items-center rounded-lg border border-base-300 bg-base-100 p-0.5">
            {[
              { id: "", label: "All" },
              { id: "false", label: "Compliant" },
              { id: "true", label: "Rotation flagged" },
            ].map((opt) => (
              <button
                key={opt.id || "all"}
                type="button"
                onClick={() => {
                  setPolicyFilter(opt.id);
                  setPage(1);
                }}
                className={`px-3 py-1 rounded-md font-medium transition-colors cursor-pointer ${
                  policyFilter === opt.id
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
                setPolicyFilter("");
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

      {/* Password History Table */}
      <div className={`overflow-x-auto ${isFetching ? "opacity-75 transition-opacity" : ""}`}>
        {isLoading ? (
          <div className="p-8 space-y-2.5">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="h-12 rounded-lg bg-base-200/70 animate-pulse" />
            ))}
          </div>
        ) : entries.length === 0 ? (
          <div className="p-12 text-center space-y-2">
            <KeyRound className="w-8 h-8 mx-auto text-base-content/35" />
            <p className="text-base font-semibold text-base-content">No password history found</p>
            <p className="text-sm text-base-content/60">
              {hasFilters
                ? "No password rotation events match your current filters."
                : "Password updates and newly created accounts will record credential versions here."}
            </p>
          </div>
        ) : (
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-base-300 bg-base-200/35 text-[0.8125rem] sm:text-sm font-semibold text-base-content/70">
                <th className="py-3 px-5">User Account</th>
                <th className="py-3 px-4">Credential Version</th>
                <th className="py-3 px-4">Rotated At</th>
                <th className="py-3 px-4">Account Policy</th>
                <th className="py-3 px-5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-base-200 text-sm">
              {entries.map((entry) => {
                const ts = formatTimestampDual(entry.changed_at);

                return (
                  <tr key={entry.id} className="hover:bg-base-200/20 transition-colors">
                    <td className="py-3.5 px-5 align-top">
                      <div className="flex items-start gap-3">
                        <div className="w-9 h-9 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-600 dark:text-amber-400 font-bold text-xs shrink-0">
                          {(entry.username || "U").slice(0, 2).toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <div className="font-semibold text-[0.9375rem] text-base-content">
                            @{entry.username}
                          </div>
                          <div className="text-xs sm:text-[0.8125rem] text-base-content/60 mt-0.5 flex items-center gap-1.5 flex-wrap">
                            {entry.display_name && <span>{entry.display_name}</span>}
                            {entry.role_name && (
                              <span className="px-1.5 py-0.5 rounded bg-base-200 text-base-content/75 font-medium">
                                {entry.role_name}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    </td>

                    <td className="py-3.5 px-4 align-top">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-mono font-semibold text-base-content">
                          v{entry.version_number ?? 1}
                        </span>
                        {entry.is_current_hash ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border border-emerald-500/25 text-xs sm:text-[0.8125rem] font-semibold">
                            Active credential
                          </span>
                        ) : entry.is_within_reuse_window ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-500/12 text-amber-700 dark:text-amber-300 border border-amber-500/25 text-xs sm:text-[0.8125rem] font-medium">
                            Reuse blocked (#{entry.recency_rank} of 5)
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-base-200 text-base-content/65 border border-base-300 text-xs sm:text-[0.8125rem] font-medium">
                            Archived
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-base-content/55 mt-1 tabular-nums">
                        {entry.user_total_changes ?? 1} recorded password change
                        {entry.user_total_changes === 1 ? "" : "s"} · Token v{entry.token_version ?? 1}
                      </div>
                    </td>

                    <td className="py-3.5 px-4 align-top whitespace-nowrap">
                      <div className="font-medium text-base-content">{ts.date}</div>
                      <div className="text-xs sm:text-[0.8125rem] text-base-content/60 tabular-nums mt-0.5">
                        {ts.time12} · {ts.time24}
                        {entry.changed_at && (
                          <span className="ml-1.5 text-base-content/45">
                            ({formatRelativeTime(entry.changed_at)})
                          </span>
                        )}
                      </div>
                    </td>

                    <td className="py-3.5 px-4 align-top">
                      {entry.must_change_password ? (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-500/12 text-amber-700 dark:text-amber-300 border border-amber-500/25 text-xs sm:text-[0.8125rem] font-semibold">
                          <AlertTriangle className="w-3.5 h-3.5" />
                          Rotation Flagged
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-base-200/70 text-base-content/75 border border-base-300 text-xs sm:text-[0.8125rem] font-medium">
                          <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
                          Compliant
                        </span>
                      )}
                    </td>

                    <td className="py-3.5 px-5 align-top text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-2">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={forceChangeMutation.isPending}
                          onClick={() => handleToggleMustChange(entry)}
                        >
                          {entry.must_change_password ? "Clear flag" : "Flag rotation"}
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() =>
                            setResetTarget({
                              id: entry.user_id,
                              username: entry.username,
                            })
                          }
                        >
                          <KeyRound className="w-3.5 h-3.5 mr-1 text-amber-500" />
                          Reset password
                        </Button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {/* Pagination */}
      {!isLoading && entries.length > 0 && (
        <div className="px-5 py-3.5 border-t border-base-200">
          <Pagination
            currentPage={meta.page || page}
            totalPages={meta.totalPages || 1}
            totalItems={meta.total || entries.length}
            itemsPerPage={limit}
            onPageChange={(nextPage) => setPage(nextPage)}
            onItemsPerPageChange={(nextLimit) => {
              setLimit(nextLimit);
              setPage(1);
            }}
          />
        </div>
      )}

      <UserPasswordModal
        isOpen={Boolean(resetTarget)}
        user={resetTarget}
        isChanging={passwordMutation.isPending}
        onClose={() => setResetTarget(null)}
        onConfirm={handleResetPasswordConfirm}
      />
    </div>
  );
}
