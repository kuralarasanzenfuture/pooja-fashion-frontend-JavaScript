import { useMemo, useState } from "react";
import { useSelector } from "react-redux";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import {
  Shield,
  Users,
  RefreshCw,
  UserCog,
  Layers,
  ShieldCheck,
} from "lucide-react";
import PageHeader from "../../../common/components/PageHeader.jsx";
import { Button } from "../../../common/components/ui/buttons/index.js";
import { SlidingTabs, AnimatedTabContent } from "../../../common/components/tabs/index.js";
import { ROUTES } from "../../../constants/routes.js";
import { queryKeys } from "../../../query/queryKeys.js";
import { useCompanies } from "../../company/hooks/useCompanies.js";
import {
  selectCurrentUserCompanyId,
  selectIsSuperAdmin,
  selectIsAdmin,
} from "../../../redux/selectors/authSelectors.js";
import {
  useModuleStats,
  useRolePermissionStats,
  useUserPermissionStats,
} from "../hooks/usePermissions.js";
import { extractList, extractPayload } from "../utils/permissionHelper.js";
import {
  RolePermissionMatrixTab,
  UserPermissionOverridesTab,
  ModulesActionsCatalogTab,
  EffectiveAccessInspectorTab,
} from "../components/index.js";

const VALID_TABS = ["role-matrix", "user-overrides", "catalog", "effective"];

export default function PermissionsPage({ defaultTab = "role-matrix" }) {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();

  const isSuperAdmin = useSelector(selectIsSuperAdmin);
  const isAdmin = useSelector(selectIsAdmin);
  const userCompanyId = useSelector(selectCurrentUserCompanyId);
  const canSelectCompany = Boolean(isSuperAdmin || (isAdmin && !userCompanyId));

  const queryTab = searchParams.get("tab");
  const initialTab = VALID_TABS.includes(queryTab)
    ? queryTab
    : VALID_TABS.includes(defaultTab)
      ? defaultTab
      : "role-matrix";

  const [activeTab, setActiveTab] = useState(initialTab);
  const initialRoleId = searchParams.get("roleId") || "";
  const initialUserId = searchParams.get("userId") || "";

  const { data: companiesResp } = useCompanies(
    { limit: 100, status: "active" },
    { enabled: canSelectCompany }
  );
  const companies = useMemo(() => extractList(companiesResp, ["companies"]), [companiesResp]);

  const statsCompanyParams = useMemo(
    () => (!canSelectCompany && userCompanyId ? { company_id: Number(userCompanyId) } : {}),
    [canSelectCompany, userCompanyId]
  );

  const { data: moduleStatsResp, isFetching: modFetching } = useModuleStats();
  const { data: rolePermStatsResp, isFetching: roleFetching } =
    useRolePermissionStats(statsCompanyParams);
  const { data: userPermStatsResp, isFetching: userFetching } =
    useUserPermissionStats(statsCompanyParams);

  const modStats = useMemo(() => extractPayload(moduleStatsResp) || {}, [moduleStatsResp]);
  const roleStats = useMemo(() => extractPayload(rolePermStatsResp) || {}, [rolePermStatsResp]);
  const userStats = useMemo(() => extractPayload(userPermStatsResp) || {}, [userPermStatsResp]);

  const isRefreshing = modFetching || roleFetching || userFetching;

  const handleTabChange = (nextTab) => {
    setActiveTab(nextTab);
    const nextParams = new URLSearchParams(searchParams);
    nextParams.set("tab", nextTab);
    setSearchParams(nextParams, { replace: true });
  };

  const handleRefreshAll = () => {
    qc.invalidateQueries({ queryKey: queryKeys.modules.all });
    qc.invalidateQueries({ queryKey: queryKeys.moduleActions.all });
    qc.invalidateQueries({ queryKey: queryKeys.rolePermissions.all });
    qc.invalidateQueries({ queryKey: queryKeys.userPermissions.all });
    qc.invalidateQueries({ queryKey: ["permissions"] });
  };

  return (
    <div className="space-y-4 pb-12">
      <PageHeader
        className="!mb-2"
        breadcrumbs={[
          { label: "Users & Access", href: ROUTES.USERS },
          { label: "Permissions & Access Control" },
        ]}
        title="Permissions & Access Control"
        subtitle={`Configure role capabilities, user-level overrides, and ${
          modStats.total_modules ?? 0
        } system modules across ${modStats.total_actions ?? 0} actions.`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="outline" size="sm" onClick={() => navigate(ROUTES.ROLES)}>
              <Shield className="w-3.5 h-3.5 mr-1.5" />
              Roles
            </Button>
            <Button variant="outline" size="sm" onClick={() => navigate(ROUTES.USERS)}>
              <Users className="w-3.5 h-3.5 mr-1.5" />
              Users
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={handleRefreshAll}
              disabled={isRefreshing}
              title="Refresh permission data"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${isRefreshing ? "animate-spin text-primary" : ""}`}
              />
            </Button>
          </div>
        }
      />

      {/* Unified Workbench Container */}
      <div className="bg-base-100 rounded-xl border border-base-300 shadow-2xs overflow-hidden">
        {/* Clean Underline Navigation */}
        <div className="px-4 sm:px-6 pt-2.5 bg-base-100 border-b border-base-300 overflow-x-auto">
          <SlidingTabs
            tabs={[
              {
                id: "role-matrix",
                label: "Role permissions",
                icon: Shield,
                badge: roleStats.allowed_entries ?? 0,
              },
              {
                id: "user-overrides",
                label: "User overrides",
                icon: UserCog,
                badge: userStats.total_overrides ?? 0,
              },
              {
                id: "catalog",
                label: "Modules & actions",
                icon: Layers,
                badge: modStats.total_modules ?? 0,
              },
              {
                id: "effective",
                label: "Effective lookup",
                icon: ShieldCheck,
              },
            ]}
            activeTab={activeTab}
            onChange={handleTabChange}
            variant="underline"
            size="md"
            className="!border-b-0"
          />
        </div>

        {/* Workspace Body */}
        <AnimatedTabContent activeTab={activeTab}>
          {activeTab === "role-matrix" && (
            <RolePermissionMatrixTab
              companies={companies}
              canSelectCompany={canSelectCompany}
              userCompanyId={userCompanyId ? String(userCompanyId) : ""}
              initialRoleId={initialRoleId}
            />
          )}

          {activeTab === "user-overrides" && (
            <UserPermissionOverridesTab
              companies={companies}
              canSelectCompany={canSelectCompany}
              userCompanyId={userCompanyId ? String(userCompanyId) : ""}
              initialUserId={initialUserId}
            />
          )}

          {activeTab === "catalog" && <ModulesActionsCatalogTab />}

          {activeTab === "effective" && (
            <EffectiveAccessInspectorTab
              canSelectCompany={canSelectCompany}
              userCompanyId={userCompanyId ? String(userCompanyId) : ""}
            />
          )}
        </AnimatedTabContent>
      </div>
    </div>
  );
}
