import { useMemo, useState } from "react";
import { useSelector } from "react-redux";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import {
  History,
  Search,
  Building,
  User,
  Layers,
  Activity,
  Table as TableIcon,
  ListTree,
  Download,
  RefreshCw,
  Laptop,
  ArrowRight,
  ChevronRight,
  X,
  FileText,
  ShieldAlert,
  AlertCircle,
} from "lucide-react";
import PageHeader from "../../../common/components/PageHeader.jsx";
import { Button } from "../../../common/components/ui/buttons/index.js";
import MasterFilterDropdown from "../../../common/components/ui/dropdown/MasterFilterDropdown.jsx";
import { DateRangePicker } from "../../../common/components/ui/date/index.js";
import Pagination from "../../../common/components/ui/pagination/Pagination.jsx";
import { SlidingTabs } from "../../../common/components/tabs/index.js";
import CopyCodeBadge from "../../../common/components/CopyCodeBadge.jsx";
import { useQueryClient } from "@tanstack/react-query";
import { ROUTES } from "../../../constants/routes.js";
import { queryKeys } from "../../../query/queryKeys.js";
import { useCompanies } from "../../company/hooks/useCompanies.js";
import { useUsers } from "../../users/hooks/useUsers.js";
import {
  selectCurrentUserCompanyId,
  selectIsAdmin,
  selectIsSuperAdmin,
} from "../../../redux/selectors/authSelectors.js";
import { useAuditLogs } from "../hooks/useAuditLogs.js";
import AuditLogDetailDrawer from "../components/AuditLogDetailDrawer.jsx";
import {
  AUDIT_ACTIONS,
  exportAuditLogsCsv,
  extractAuditLogsResponse,
  formatRelativeTime,
  formatTimestampDual,
  getActionMeta,
  humanizeModuleName,
  summarizeChangeDataPreview,
} from "../utils/auditLogHelpers.js";

const CATEGORY_ROUTES = {
  all: ROUTES.AUDIT_LOGS,
  mutations: ROUTES.AUDIT_ACTIVITY,
  security: ROUTES.AUDIT_SECURITY_EVENTS,
};

export default function AuditLogsPage({ defaultCategory = "all" }) {
  const location = useLocation();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [searchParams] = useSearchParams();

  const isSuperAdmin = useSelector(selectIsSuperAdmin);
  const isAdmin = useSelector(selectIsAdmin);
  const userCompanyId = useSelector(selectCurrentUserCompanyId);
  const canSelectCompany = Boolean(isSuperAdmin || (isAdmin && !userCompanyId));

  const isApiLogsRoute = location.pathname.includes("/audit/api-logs");
  const activeCategory = location.pathname.includes("/audit/activity")
    ? "mutations"
    : location.pathname.includes("/audit/security-events")
      ? "security"
      : location.pathname.includes("/audit/logs") || isApiLogsRoute
        ? "all"
        : defaultCategory;

  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [search, setSearch] = useState("");
  const [companyId, setCompanyId] = useState("");
  const [userId, setUserId] = useState(() => searchParams.get("userId") || "");
  const [moduleFilter, setModuleFilter] = useState(() => searchParams.get("module") || "");
  const [actionFilter, setActionFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [dateRange, setDateRange] = useState({ fromDate: "", toDate: "" });
  const [viewMode, setViewMode] = useState("table"); // table | timeline
  const [inspectedLog, setInspectedLog] = useState(null);

  const routeKey = `${location.pathname}?${searchParams.toString()}`;
  const [prevRouteKey, setPrevRouteKey] = useState(routeKey);
  if (routeKey !== prevRouteKey) {
    setPrevRouteKey(routeKey);
    setPage(1);
    setActionFilter("");
    setUserId(searchParams.get("userId") || "");
    setModuleFilter(searchParams.get("module") || "");
  }

  const { data: companiesResp } = useCompanies(
    { limit: 100, status: "active" },
    { enabled: canSelectCompany }
  );
  const companies = useMemo(
    () =>
      Array.isArray(companiesResp?.data)
        ? companiesResp.data
        : companiesResp?.companies || [],
    [companiesResp]
  );

  const { data: usersResp } = useUsers({ page: 1, limit: 100 });
  const users = useMemo(
    () => (Array.isArray(usersResp?.data) ? usersResp.data : usersResp?.users || []),
    [usersResp]
  );

  const queryParams = useMemo(() => {
    const p = {
      page,
      limit,
      category: activeCategory,
    };
    if (canSelectCompany && companyId) p.company_id = Number(companyId);
    if (userId) p.user_id = Number(userId);
    if (moduleFilter) p.module = moduleFilter;
    if (actionFilter) p.action = actionFilter;
    if (statusFilter) p.status = statusFilter;
    if (dateRange.fromDate) p.start_date = dateRange.fromDate;
    if (dateRange.toDate) p.end_date = dateRange.toDate;
    if (search.trim()) p.search = search.trim();
    return p;
  }, [
    page,
    limit,
    activeCategory,
    canSelectCompany,
    companyId,
    userId,
    moduleFilter,
    actionFilter,
    statusFilter,
    dateRange,
    search,
  ]);

  const {
    data: auditResp,
    isLoading,
    isFetching,
    isError,
    error,
    refetch,
  } = useAuditLogs(queryParams);
  const { logs, meta } = useMemo(() => extractAuditLogsResponse(auditResp), [auditResp]);
  const summary = meta?.summary || {};
  const facets = meta?.facets || {};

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

  const moduleOptions = useMemo(() => {
    const known = Array.isArray(facets.modules) && facets.modules.length > 0
      ? facets.modules
      : [
          "users",
          "roles",
          "permissions",
          "products",
          "categories",
          "subcategories",
          "customers",
          "suppliers",
          "employees",
          "employee_attendance",
          "sales",
          "purchases",
        ];
    return [
      { value: "", label: "All modules" },
      ...known.map((m) => ({
        value: m,
        label: humanizeModuleName(m),
        icon: Layers,
      })),
    ];
  }, [facets.modules]);

  const actionOptions = useMemo(() => {
    const sourceActions =
      Array.isArray(facets.actions) && facets.actions.length > 0
        ? facets.actions
        : AUDIT_ACTIONS;
    return [
      { value: "", label: "All actions" },
      ...sourceActions.map((act) => ({
        value: act,
        label: getActionMeta(act).label,
        badge: act,
        icon: Activity,
      })),
    ];
  }, [facets.actions]);

  const hasFilters = Boolean(
    search.trim() ||
      companyId ||
      userId ||
      moduleFilter ||
      actionFilter ||
      statusFilter ||
      dateRange.fromDate ||
      dateRange.toDate
  );

  const resetFilters = () => {
    setSearch("");
    setCompanyId("");
    setUserId("");
    setModuleFilter("");
    setActionFilter("");
    setStatusFilter("");
    setDateRange({ fromDate: "", toDate: "" });
    setPage(1);
  };

  const handleCategoryChange = (nextCategory) => {
    setActionFilter("");
    setPage(1);
    navigate(CATEGORY_ROUTES[nextCategory] || ROUTES.AUDIT_LOGS);
  };

  const pageTitle = isApiLogsRoute
    ? "API Request Audit Logs"
    : activeCategory === "mutations"
      ? "Activity & Change Logs"
      : activeCategory === "security"
        ? "Security Events Trail"
        : "System Audit Logs";

  return (
    <div className="space-y-4 pb-12">
      <PageHeader
        className="!mb-2"
        breadcrumbs={[
          { label: "Audit & Security", href: ROUTES.AUDIT_LOGS },
          { label: pageTitle },
        ]}
        title={pageTitle}
        subtitle="Track record creations, edits, deletions, field-by-field before/after snapshots, and security events."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="outline" size="sm" onClick={() => navigate(ROUTES.AUDIT_SESSIONS)}>
              <Laptop className="w-3.5 h-3.5 mr-1.5" />
              User Sessions
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => navigate(ROUTES.AUDIT_LOGIN_HISTORY)}
            >
              <History className="w-3.5 h-3.5 mr-1.5" />
              Login History
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => exportAuditLogsCsv(logs)}
              disabled={logs.length === 0}
              title="Export current page to CSV"
            >
              <Download className="w-3.5 h-3.5 mr-1.5" />
              Export CSV
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                qc.invalidateQueries({ queryKey: queryKeys.auditLogs.all });
                refetch();
              }}
              disabled={isFetching}
              title="Refresh audit logs"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${isFetching ? "animate-spin text-primary" : ""}`}
              />
            </Button>
          </div>
        }
      />

      {/* Main Audit Container */}
      <div className="bg-base-100 rounded-xl border border-base-300 shadow-2xs overflow-hidden">
        {/* Category Navigation Tabs */}
        <div className="px-4 sm:px-6 pt-2.5 bg-base-100 border-b border-base-300 flex flex-wrap items-center justify-between gap-3">
          <SlidingTabs
            tabs={[
              {
                id: "all",
                label: "All Audit Logs",
                icon: FileText,
                badge: summary.total_logs ?? 0,
              },
              {
                id: "mutations",
                label: "Data Changes",
                icon: Activity,
                badge:
                  (summary.create_count ?? 0) +
                  (summary.update_count ?? 0) +
                  (summary.delete_count ?? 0),
              },
              {
                id: "security",
                label: "Security Events",
                icon: ShieldAlert,
                badge: summary.security_count ?? 0,
              },
            ]}
            activeTab={activeCategory}
            onChange={handleCategoryChange}
            variant="underline"
            size="md"
            className="!border-b-0"
          />

          <div className="pb-2 inline-flex items-center rounded-lg border border-base-300 bg-base-100 p-0.5 text-sm">
            <button
              type="button"
              onClick={() => setViewMode("table")}
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-md font-medium transition-colors cursor-pointer ${
                viewMode === "table"
                  ? "bg-base-200 text-base-content font-semibold"
                  : "text-base-content/60 hover:text-base-content"
              }`}
            >
              <TableIcon className="w-3.5 h-3.5" />
              Table
            </button>
            <button
              type="button"
              onClick={() => setViewMode("timeline")}
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-md font-medium transition-colors cursor-pointer ${
                viewMode === "timeline"
                  ? "bg-base-200 text-base-content font-semibold"
                  : "text-base-content/60 hover:text-base-content"
              }`}
            >
              <ListTree className="w-3.5 h-3.5" />
              Timeline
            </button>
          </div>
        </div>

        {/* KPI Summary Strip */}
        <div className="px-5 py-3.5 border-b border-base-200 bg-base-100 flex flex-wrap items-center gap-2.5">
          <div className="px-3.5 py-2 rounded-xl border border-base-300 bg-base-200/35 flex items-center gap-2.5">
            <span className="text-sm font-medium text-base-content/70">Total logged</span>
            <span className="text-base font-bold text-base-content tabular-nums">
              {summary.total_logs ?? 0}
            </span>
          </div>

          <div className="px-3.5 py-2 rounded-xl border border-emerald-500/25 bg-emerald-500/6 flex items-center gap-2.5">
            <span className="w-2 h-2 rounded-full bg-emerald-500" />
            <span className="text-sm font-medium text-base-content/75">Creates</span>
            <span className="text-base font-bold text-base-content tabular-nums">
              {summary.create_count ?? 0}
            </span>
          </div>

          <div className="px-3.5 py-2 rounded-xl border border-sky-500/25 bg-sky-500/6 flex items-center gap-2.5">
            <span className="w-2 h-2 rounded-full bg-sky-500" />
            <span className="text-sm font-medium text-base-content/75">Updates</span>
            <span className="text-base font-bold text-base-content tabular-nums">
              {summary.update_count ?? 0}
            </span>
          </div>

          <div className="px-3.5 py-2 rounded-xl border border-rose-500/25 bg-rose-500/6 flex items-center gap-2.5">
            <span className="w-2 h-2 rounded-full bg-rose-500" />
            <span className="text-sm font-medium text-base-content/75">Deletes / Failed</span>
            <span className="text-base font-bold text-base-content tabular-nums">
              {(summary.delete_count ?? 0) + (summary.failed_count ?? 0)}
            </span>
          </div>

          <div className="px-3.5 py-2 rounded-xl border border-base-300 bg-base-200/35 flex items-center gap-2.5">
            <span className="text-sm font-medium text-base-content/70">Active modules</span>
            <span className="text-base font-bold text-base-content tabular-nums">
              {summary.modules_count ?? 0}
            </span>
          </div>
        </div>

        {/* Multi-Filter Toolbar */}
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
                placeholder="Search entity, user, IP, URL, request ID..."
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
              label="All modules"
              value={moduleFilter}
              options={moduleOptions}
              onChange={(v) => {
                setModuleFilter(v);
                setPage(1);
              }}
              icon={Layers}
              searchable={true}
              minWidth="min-w-[165px]"
            />

            <MasterFilterDropdown
              label="All actions"
              value={actionFilter}
              options={actionOptions}
              onChange={(v) => {
                setActionFilter(v);
                setPage(1);
              }}
              icon={Activity}
              searchable={true}
              minWidth="min-w-[160px]"
            />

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
              minWidth="min-w-[165px]"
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
              placeholder="Audit date range"
              size="sm"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5 text-sm">
            <div className="inline-flex items-center rounded-lg border border-base-300 bg-base-100 p-0.5">
              {[
                { id: "", label: "All" },
                { id: "success", label: "Success" },
                { id: "failed", label: "Failed" },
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
                onClick={resetFilters}
                className="text-sm font-medium text-rose-600 hover:underline cursor-pointer"
              >
                Reset
              </button>
            )}
          </div>
        </div>

        {/* Main Content: Table or Timeline */}
        <div className={isFetching ? "opacity-75 transition-opacity" : ""}>
          {isLoading ? (
            <div className="p-8 space-y-2.5">
              {[...Array(7)].map((_, i) => (
                <div key={i} className="h-12 rounded-lg bg-base-200/70 animate-pulse" />
              ))}
            </div>
          ) : isError ? (
            <div className="p-12 text-center space-y-3">
              <AlertCircle className="w-8 h-8 mx-auto text-rose-500" />
              <div className="space-y-1">
                <p className="text-base font-semibold text-base-content">
                  Unable to load audit logs
                </p>
                <p className="text-sm text-base-content/65 max-w-md mx-auto">
                  {error?.response?.data?.message ||
                    error?.message ||
                    "An unexpected error occurred while fetching audit logs."}
                </p>
              </div>
              <div>
                <Button variant="outline" size="sm" onClick={() => refetch()}>
                  <RefreshCw className="w-3.5 h-3.5 mr-1.5" />
                  Retry
                </Button>
              </div>
            </div>
          ) : logs.length === 0 ? (
            <div className="p-12 text-center space-y-2">
              <History className="w-8 h-8 mx-auto text-base-content/35" />
              <p className="text-base font-semibold text-base-content">No audit logs found</p>
              <p className="text-sm text-base-content/60">
                {hasFilters
                  ? "No entries match your active filters. Try resetting filters or widening the date range."
                  : "Record mutations and security operations will appear here automatically."}
              </p>
            </div>
          ) : viewMode === "table" ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-base-300 bg-base-200/35 text-[0.8125rem] sm:text-sm font-semibold text-base-content/70">
                    <th className="py-3 px-5">Timestamp</th>
                    <th className="py-3 px-4">Actor</th>
                    <th className="py-3 px-4">Action</th>
                    <th className="py-3 px-4">Module & Target</th>
                    <th className="py-3 px-4">Activity & Field Diffs</th>
                    <th className="py-3 px-4">Source / IP</th>
                    <th className="py-3 px-5 text-right w-20">Inspect</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-base-200 text-sm">
                  {logs.map((log) => {
                    const actionMeta = getActionMeta(log.action);
                    const ts = formatTimestampDual(log.createdAt || log.created_at);
                    const previews = summarizeChangeDataPreview(log, 2);
                    const diffCount = log.changesCount ?? log.changes_count ?? 0;
                    const actorLabel =
                      log.actorName ||
                      log.actor_name ||
                      log.username ||
                      log.userEmail ||
                      log.user_email ||
                      "System";
                    const entityType = log.entityType || log.entity_type;
                    const entityId = log.entityId || log.entity_id;
                    const entityName = log.entityName || log.entity_name;
                    const ipAddr = log.ipAddress || log.ip_address;

                    return (
                      <tr
                        key={log.id}
                        onClick={() => setInspectedLog(log)}
                        className="hover:bg-base-200/30 transition-colors cursor-pointer group"
                      >
                        <td className="py-3.5 px-5 align-top whitespace-nowrap">
                          <div className="font-medium text-base-content">{ts.date}</div>
                          <div className="text-xs sm:text-[0.8125rem] text-base-content/60 tabular-nums mt-0.5">
                            {ts.time12} · {ts.time24}
                            <span className="ml-1.5 text-base-content/45">
                              ({formatRelativeTime(log.createdAt || log.created_at)})
                            </span>
                          </div>
                        </td>

                        <td className="py-3.5 px-4 align-top">
                          <div className="font-semibold text-[0.9375rem] text-base-content">
                            {actorLabel}
                          </div>
                          <div className="text-xs sm:text-[0.8125rem] text-base-content/60 mt-0.5 flex items-center gap-1.5 flex-wrap">
                            {log.roleName || log.role_name ? (
                              <span className="px-1.5 py-0.5 rounded bg-base-200 text-base-content/75 font-medium">
                                {log.roleName || log.role_name}
                              </span>
                            ) : null}
                            {(log.branchName || log.branch_name) && (
                              <span>{log.branchName || log.branch_name}</span>
                            )}
                          </div>
                        </td>

                        <td className="py-3.5 px-4 align-top whitespace-nowrap">
                          <div className="flex flex-col items-start gap-1">
                            <span
                              className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border text-xs sm:text-[0.8125rem] font-semibold ${actionMeta.pill}`}
                            >
                              <span className={`w-1.5 h-1.5 rounded-full ${actionMeta.dot}`} />
                              {log.action}
                            </span>
                            {log.status === "failed" && (
                              <span className="text-xs font-semibold text-rose-600 dark:text-rose-400">
                                Failed
                              </span>
                            )}
                          </div>
                        </td>

                        <td className="py-3.5 px-4 align-top">
                          <div className="font-semibold text-base-content">
                            {humanizeModuleName(log.module)}
                          </div>
                          <div className="text-xs sm:text-[0.8125rem] text-base-content/65 mt-0.5">
                            {entityType}
                            {entityId ? ` #${entityId}` : ""}
                            {entityName ? ` · ${entityName}` : ""}
                          </div>
                        </td>

                        <td className="py-3.5 px-4 align-top max-w-sm">
                          <div className="text-base-content/85 line-clamp-2">
                            {log.description || "Recorded system audit event"}
                          </div>
                          {(previews.length > 0 || diffCount > 0) && (
                            <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                              {previews.map((p, idx) => (
                                <span
                                  key={idx}
                                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-base-200/70 border border-base-300 text-xs text-base-content/80"
                                >
                                  <span className="font-medium">{p.fieldLabel}:</span>
                                  <span className="text-rose-600 dark:text-rose-400 line-through truncate max-w-[70px]">
                                    {p.oldVal}
                                  </span>
                                  <ArrowRight className="w-3 h-3 text-base-content/40" />
                                  <span className="text-emerald-600 dark:text-emerald-400 font-medium truncate max-w-[80px]">
                                    {p.newVal}
                                  </span>
                                </span>
                              ))}
                              {diffCount > previews.length && (
                                <span className="text-xs font-medium text-primary">
                                  +{diffCount - previews.length} more
                                </span>
                              )}
                            </div>
                          )}
                        </td>

                        <td className="py-3.5 px-4 align-top whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                          <div className="space-y-1">
                            {ipAddr ? (
                              <CopyCodeBadge code={ipAddr} size="xs" />
                            ) : (
                              <span className="text-xs text-base-content/45">—</span>
                            )}
                            {(log.requestMethod || log.request_method) && (
                              <div className="text-xs font-mono text-base-content/55 truncate max-w-[170px]">
                                {log.requestMethod || log.request_method}{" "}
                                {log.requestUrl || log.request_url}
                              </div>
                            )}
                          </div>
                        </td>

                        <td className="py-3.5 px-5 align-top text-right whitespace-nowrap">
                          <span className="inline-flex items-center gap-1 text-xs sm:text-sm font-medium text-primary opacity-80 group-hover:opacity-100">
                            Diff
                            <ChevronRight className="w-4 h-4" />
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            /* Human-Friendly Chronological Timeline View */
            <div className="p-5 sm:p-6">
              <div className="relative pl-6 space-y-4 before:content-[''] before:absolute before:left-[9px] before:top-2 before:bottom-2 before:w-[2px] before:bg-base-300">
                {logs.map((log) => {
                  const actionMeta = getActionMeta(log.action);
                  const ts = formatTimestampDual(log.createdAt || log.created_at);
                  const previews = summarizeChangeDataPreview(log, 4);
                  const actorLabel =
                    log.actorName ||
                    log.actor_name ||
                    log.username ||
                    log.userEmail ||
                    log.user_email ||
                    "System";

                  return (
                    <div
                      key={log.id}
                      onClick={() => setInspectedLog(log)}
                      className="relative p-4 rounded-xl border border-base-300 bg-base-100 hover:border-primary/40 hover:bg-base-200/20 transition-colors cursor-pointer"
                    >
                      <span
                        className={`absolute -left-[22px] top-5 w-3 h-3 rounded-full ring-4 ring-base-100 ${actionMeta.dot}`}
                      />

                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span
                            className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border text-xs sm:text-[0.8125rem] font-semibold ${actionMeta.pill}`}
                          >
                            {log.action}
                          </span>
                          <span className="text-[0.9375rem] font-semibold text-base-content">
                            {actorLabel}
                          </span>
                          <span className="text-sm text-base-content/60">
                            in {humanizeModuleName(log.module)} · {log.entityType || log.entity_type}
                            {log.entityId || log.entity_id ? ` #${log.entityId || log.entity_id}` : ""}
                          </span>
                        </div>

                        <div className="text-xs sm:text-[0.8125rem] text-base-content/60 tabular-nums">
                          {ts.date} · {ts.time12} ({ts.time24})
                        </div>
                      </div>

                      {log.description && (
                        <p className="text-sm text-base-content/85 mt-2">{log.description}</p>
                      )}

                      {previews.length > 0 && (
                        <div className="flex flex-wrap items-center gap-1.5 mt-2.5">
                          {previews.map((p, idx) => (
                            <span
                              key={idx}
                              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-base-200/60 border border-base-300 text-xs text-base-content/85"
                            >
                              <span className="font-semibold">{p.fieldLabel}:</span>
                              <span className="text-rose-600 dark:text-rose-400 line-through">
                                {p.oldVal}
                              </span>
                              <ArrowRight className="w-3 h-3 text-base-content/45" />
                              <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
                                {p.newVal}
                              </span>
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Pagination */}
        {!isLoading && !isError && logs.length > 0 && (
          <Pagination
            currentPage={meta.page || page}
            totalItems={meta.total ?? logs.length}
            pageSize={limit}
            onPageChange={(nextPage) => setPage(nextPage)}
            onPageSizeChange={(nextLimit) => {
              setLimit(nextLimit);
              setPage(1);
            }}
          />
        )}
      </div>

      {/* Field Diff & Snapshot Drawer */}
      <AuditLogDetailDrawer
        isOpen={Boolean(inspectedLog)}
        auditLogId={inspectedLog?.id || null}
        initialLog={inspectedLog}
        onClose={() => setInspectedLog(null)}
        onSelectAuditLogId={(nextId) => setInspectedLog({ id: nextId })}
      />
    </div>
  );
}
