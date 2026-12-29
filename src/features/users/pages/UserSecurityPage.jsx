import { useMemo } from "react";
import { useSelector } from "react-redux";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { Laptop, History, KeyRound, Users, Shield, RefreshCw } from "lucide-react";
import PageHeader from "../../../common/components/PageHeader.jsx";
import { Button } from "../../../common/components/ui/buttons/index.js";
import { SlidingTabs, AnimatedTabContent } from "../../../common/components/tabs/index.js";
import { ROUTES } from "../../../constants/routes.js";
import { queryKeys } from "../../../query/queryKeys.js";
import { useCompanies } from "../../company/hooks/useCompanies.js";
import { useUsers } from "../hooks/useUsers.js";
import {
  useUserSessions,
  useUserLoginHistory,
  usePasswordHistory,
} from "../hooks/useUserSecurity.js";
import {
  selectCurrentUserCompanyId,
  selectIsSuperAdmin,
  selectIsAdmin,
} from "../../../redux/selectors/authSelectors.js";
import UserSessionsTab from "../components/UserSessionsTab.jsx";
import LoginHistoryTab from "../components/LoginHistoryTab.jsx";
import PasswordHistoryTab from "../components/PasswordHistoryTab.jsx";

const TAB_ROUTE_MAP = {
  sessions: ROUTES.USER_SESSIONS,
  "login-history": ROUTES.LOGIN_HISTORY,
  "password-history": ROUTES.PASSWORD_HISTORY,
};

export default function UserSecurityPage({ defaultTab = "sessions" }) {
  const location = useLocation();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [searchParams] = useSearchParams();

  const isSuperAdmin = useSelector(selectIsSuperAdmin);
  const isAdmin = useSelector(selectIsAdmin);
  const userCompanyId = useSelector(selectCurrentUserCompanyId);
  const canSelectCompany = Boolean(isSuperAdmin || (isAdmin && !userCompanyId));

  const activeTab = location.pathname.includes("login-history")
    ? "login-history"
    : location.pathname.includes("password-history")
      ? "password-history"
      : location.pathname.includes("sessions")
        ? "sessions"
        : defaultTab;

  const initialUserId = searchParams.get("userId") || "";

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

  // Light summary queries for tab counters
  const { data: sessSummaryResp, isFetching: sessFetching } = useUserSessions({
    page: 1,
    limit: 1,
  });
  const { data: loginSummaryResp, isFetching: loginFetching } = useUserLoginHistory({
    page: 1,
    limit: 1,
  });
  const { data: passSummaryResp, isFetching: passFetching } = usePasswordHistory({
    page: 1,
    limit: 1,
  });

  const activeSessionsBadge = sessSummaryResp?.meta?.summary?.active_sessions ?? 0;
  const loginEventsBadge = loginSummaryResp?.meta?.summary?.total_events ?? 0;
  const passwordChangesBadge = passSummaryResp?.meta?.summary?.total_entries ?? 0;
  const isRefreshing = sessFetching || loginFetching || passFetching;

  const handleTabChange = (nextTab) => {
    const route = TAB_ROUTE_MAP[nextTab] || ROUTES.USER_SESSIONS;
    navigate(initialUserId ? `${route}?userId=${initialUserId}` : route);
  };

  const handleRefreshAll = () => {
    qc.invalidateQueries({ queryKey: queryKeys.userSecurity.all });
    qc.invalidateQueries({ queryKey: queryKeys.users.all });
  };

  return (
    <div className="space-y-4 pb-12">
      <PageHeader
        className="!mb-2"
        breadcrumbs={[
          { label: "Users & Access", href: ROUTES.USERS },
          {
            label:
              activeTab === "sessions"
                ? "User Sessions"
                : activeTab === "login-history"
                  ? "Login History"
                  : "Password History",
          },
        ]}
        title="Security Sessions & Credential Audit"
        subtitle="Monitor active device sessions, inspect sign-in history, and review password rotation records across your company."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <div className="tooltip tooltip-bottom" data-tip="Back to Users & Accounts">
              <Button variant="outline" size="sm" onClick={() => navigate(ROUTES.USERS)}>
                <Users className="w-3.5 h-3.5 mr-1.5" />
                Users
              </Button>
            </div>
            <div
              className="tooltip tooltip-bottom tooltip-primary"
              data-tip="Manage role & user permissions"
            >
              <Button variant="outline" size="sm" onClick={() => navigate(ROUTES.PERMISSIONS)}>
                <Shield className="w-3.5 h-3.5 mr-1.5" />
                Permissions
              </Button>
            </div>
            <div className="tooltip tooltip-bottom" data-tip="Refresh security records">
              <Button
                variant="outline"
                size="sm"
                onClick={handleRefreshAll}
                disabled={isRefreshing}
                aria-label="Refresh security records"
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 ${isRefreshing ? "animate-spin text-primary" : ""}`}
                />
              </Button>
            </div>
          </div>
        }
      />

      <div className="bg-base-100 rounded-xl border border-base-300 shadow-2xs overflow-hidden">
        <div className="px-4 sm:px-6 pt-2.5 bg-base-100 border-b border-base-300 overflow-x-auto">
          <SlidingTabs
            tabs={[
              {
                id: "sessions",
                label: "User Sessions",
                icon: Laptop,
                badge: activeSessionsBadge,
              },
              {
                id: "login-history",
                label: "Login History",
                icon: History,
                badge: loginEventsBadge,
              },
              {
                id: "password-history",
                label: "Password History",
                icon: KeyRound,
                badge: passwordChangesBadge,
              },
            ]}
            activeTab={activeTab}
            onChange={handleTabChange}
            variant="underline"
            size="md"
            className="!border-b-0"
          />
        </div>

        <AnimatedTabContent activeTab={activeTab}>
          {activeTab === "sessions" && (
            <UserSessionsTab
              key={`sessions-${initialUserId}`}
              companies={companies}
              canSelectCompany={canSelectCompany}
              users={users}
              initialUserId={initialUserId}
            />
          )}

          {activeTab === "login-history" && (
            <LoginHistoryTab
              key={`login-${initialUserId}`}
              companies={companies}
              canSelectCompany={canSelectCompany}
              users={users}
              initialUserId={initialUserId}
            />
          )}

          {activeTab === "password-history" && (
            <PasswordHistoryTab
              key={`password-${initialUserId}`}
              companies={companies}
              canSelectCompany={canSelectCompany}
              users={users}
              initialUserId={initialUserId}
            />
          )}
        </AnimatedTabContent>
      </div>
    </div>
  );
}
