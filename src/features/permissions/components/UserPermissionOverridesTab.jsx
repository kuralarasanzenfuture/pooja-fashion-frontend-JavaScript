import { Fragment, useMemo, useState } from "react";
import {
  Search,
  ChevronDown,
  ChevronRight,
  RotateCcw,
  Save,
  Building,
  X,
} from "lucide-react";
import { Button } from "../../../common/components/ui/buttons/index.js";
import MasterFilterDropdown from "../../../common/components/ui/dropdown/MasterFilterDropdown.jsx";
import { toast } from "../../../common/components/toast/index.js";
import { useUsers } from "../../users/hooks/useUsers.js";
import {
  useUserPermissionsTree,
  useBulkUpsertUserPermissions,
  useSetSingleUserPermission,
  useResetUserPermissionOverrides,
} from "../hooks/usePermissions.js";
import {
  collectNodeActionIds,
  extractError,
  extractList,
  extractPayload,
  extractPermissionTreeResponse,
  filterPermissionTree,
  summarizePermissionTree,
} from "../utils/permissionHelper.js";
import { ConfirmPermissionActionModal } from "./PermissionModals.jsx";
import SlidingVerticalRail from "./SlidingVerticalRail.jsx";
import CopyCodeBadge from "../../../common/components/CopyCodeBadge.jsx";

function UserOverrideRows({
  node,
  depth = 0,
  collapsedIds,
  forceExpand,
  onToggleExpand,
  pendingMap,
  updatingActionId,
  onSetOverride,
  onBatchSetOverride,
  isDisabled,
  isBulkSaving,
}) {
  const hasChildren = Array.isArray(node.children) && node.children.length > 0;
  const hasActions = Array.isArray(node.actions) && node.actions.length > 0;
  const isExpanded = forceExpand || !collapsedIds.has(node.id);
  const allActionIds = useMemo(() => collectNodeActionIds(node), [node]);

  const getOverrideState = (act) => {
    const aid = Number(act.action_id ?? act.id);
    if (Object.prototype.hasOwnProperty.call(pendingMap, aid)) {
      return pendingMap[aid];
    }
    return act.user_override ?? null;
  };

  const stats = useMemo(() => {
    let total = 0;
    let allowed = 0;
    let overrides = 0;
    const walk = (n) => {
      for (const a of n.actions || []) {
        total += 1;
        const aid = Number(a.action_id ?? a.id);
        const ov = Object.prototype.hasOwnProperty.call(pendingMap, aid)
          ? pendingMap[aid]
          : a.user_override ?? null;
        if (ov === true || ov === false) overrides += 1;
        const eff = ov === true ? true : ov === false ? false : Boolean(a.role_allowed ?? a.is_allowed);
        if (eff) allowed += 1;
      }
      for (const c of n.children || []) walk(c);
    };
    walk(node);
    return { total, allowed, overrides };
  }, [node, pendingMap]);

  const isGroupHeader = hasChildren && !hasActions;

  return (
    <Fragment>
      {isGroupHeader ? (
        <tr className="bg-base-200/45 border-t border-b border-base-200">
          <td colSpan={4} className="py-2 px-4 sm:px-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => onToggleExpand(node.id)}
                className="flex items-center gap-2 text-left text-[0.9375rem] sm:text-base font-semibold text-base-content cursor-pointer"
              >
                {isExpanded ? (
                  <ChevronDown className="w-4 h-4 text-base-content/50" />
                ) : (
                  <ChevronRight className="w-4 h-4 text-base-content/50" />
                )}
                <span>{node.name}</span>
                <CopyCodeBadge code={node.code} size="xs" />
                {stats.overrides > 0 && (
                  <span className="text-sm font-medium text-amber-600 dark:text-amber-400">
                    ({stats.overrides} override{stats.overrides === 1 ? "" : "s"})
                  </span>
                )}
              </button>

              <div className="flex items-center gap-3 text-sm">
                <span className="text-base-content/60 tabular-nums">
                  {stats.allowed} / {stats.total} effective
                </span>
                {!isDisabled && allActionIds.length > 0 && (
                  <>
                    <button
                      type="button"
                      disabled={isBulkSaving}
                      onClick={() => onBatchSetOverride(allActionIds, true)}
                      className="font-medium text-primary hover:underline cursor-pointer disabled:opacity-50"
                    >
                      Allow section
                    </button>
                    <button
                      type="button"
                      disabled={isBulkSaving}
                      onClick={() => onBatchSetOverride(allActionIds, null)}
                      className="font-medium text-base-content/55 hover:text-base-content hover:underline cursor-pointer disabled:opacity-50"
                    >
                      Inherit section
                    </button>
                  </>
                )}
              </div>
            </div>
          </td>
        </tr>
      ) : (
        <Fragment>
          {hasActions &&
            node.actions.map((act, actionIdx) => {
              const aid = Number(act.action_id ?? act.id);
              const overrideVal = getOverrideState(act);
              const effective =
                overrideVal === true
                  ? true
                  : overrideVal === false
                    ? false
                    : Boolean(act.role_allowed ?? act.is_allowed);
              const roleAllowed = Boolean(act.role_allowed);
              const isDirty = Object.prototype.hasOwnProperty.call(pendingMap, aid);
              const isBusy = updatingActionId === aid;
              const code = act.action_code || act.code;
              const name = act.action_name || act.name;

              return (
                <tr
                  key={aid}
                  className={`border-b border-base-200/70 transition-colors ${
                    isDirty
                      ? "bg-primary/5"
                      : overrideVal !== null
                        ? "bg-amber-500/4"
                        : "hover:bg-base-200/20"
                  }`}
                >
                  <td className="py-3 px-4 sm:px-5 align-middle w-56">
                    {actionIdx === 0 ? (
                      <div className={depth > 0 ? "pl-4 border-l border-base-300" : ""}>
                        <div className="text-[0.9375rem] font-semibold text-base-content">
                          {node.name}
                        </div>
                        <div className="mt-1">
                          <CopyCodeBadge code={node.code} size="xs" />
                        </div>
                      </div>
                    ) : null}
                  </td>

                  <td className="py-3 px-4 align-middle">
                    <div className="flex items-center gap-2">
                      <span className="text-sm sm:text-[0.9375rem] font-medium text-base-content">
                        {name}
                      </span>
                      <CopyCodeBadge code={code} copyValue={`${node.code}:${code}`} size="xs" />
                    </div>
                  </td>

                  <td className="py-2.5 px-4 align-middle whitespace-nowrap text-sm">
                    <div className="flex items-center gap-3">
                      <span className="text-base-content/60">
                        Role:{" "}
                        <span
                          className={
                            roleAllowed
                              ? "text-base-content font-medium"
                              : "text-base-content/50"
                          }
                        >
                          {roleAllowed ? "Allow" : "Deny"}
                        </span>
                      </span>
                      <span className="text-base-content/35">→</span>
                      <span
                        className={`inline-flex items-center gap-1.5 font-medium ${
                          effective
                            ? "text-emerald-700 dark:text-emerald-400"
                            : "text-rose-600 dark:text-rose-400"
                        }`}
                      >
                        <span
                          className={`w-2 h-2 rounded-full ${
                            effective ? "bg-emerald-500" : "bg-rose-500"
                          }`}
                        />
                        {effective ? "Allowed" : "Denied"}
                      </span>
                    </div>
                  </td>

                  <td className="py-2.5 px-4 sm:px-5 align-middle text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-2">
                      {isBusy && (
                        <span className="loading loading-spinner loading-xs text-primary" />
                      )}
                      <div className="inline-flex items-center rounded-lg border border-base-300 bg-base-200/40 p-0.5">
                        {[
                          {
                            val: true,
                            label: "Allow",
                            activeCls: "bg-emerald-600 text-white shadow-2xs",
                          },
                          {
                            val: null,
                            label: "Inherit",
                            activeCls: "bg-base-100 text-base-content shadow-2xs",
                          },
                          {
                            val: false,
                            label: "Deny",
                            activeCls: "bg-rose-600 text-white shadow-2xs",
                          },
                        ].map((opt) => {
                          const selected = overrideVal === opt.val;
                          return (
                            <button
                              key={String(opt.val)}
                              type="button"
                              disabled={isDisabled || isBusy}
                              onClick={() =>
                                onSetOverride(aid, opt.val, act.user_override ?? null, name || code)
                              }
                              className={`px-3 py-1 rounded-md text-[0.8125rem] sm:text-sm font-medium transition-colors ${
                                isDisabled || isBusy
                                  ? "cursor-not-allowed opacity-60"
                                  : "cursor-pointer"
                              } ${
                                selected
                                  ? opt.activeCls
                                  : "text-base-content/60 hover:text-base-content"
                              }`}
                            >
                              {opt.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </td>
                </tr>
              );
            })}
        </Fragment>
      )}

      {hasChildren &&
        isExpanded &&
        node.children.map((child) => (
          <UserOverrideRows
            key={child.id}
            node={child}
            depth={isGroupHeader ? depth : depth + 1}
            collapsedIds={collapsedIds}
            forceExpand={forceExpand}
            onToggleExpand={onToggleExpand}
            pendingMap={pendingMap}
            updatingActionId={updatingActionId}
            onSetOverride={onSetOverride}
            onBatchSetOverride={onBatchSetOverride}
            isDisabled={isDisabled}
            isBulkSaving={isBulkSaving}
          />
        ))}
    </Fragment>
  );
}

export default function UserPermissionOverridesTab({
  companies = [],
  canSelectCompany = false,
  userCompanyId = "",
  initialUserId = "",
}) {
  const [companyFilter, setCompanyFilter] = useState(
    !canSelectCompany && userCompanyId ? String(userCompanyId) : ""
  );
  const [userListQuery, setUserListQuery] = useState("");
  const [selectedUserState, setSelectedUserState] = useState("");
  const [overrideCompanyState, setOverrideCompanyState] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [stateFilter, setStateFilter] = useState("all");
  const [instantSave, setInstantSave] = useState(true);
  const [updatingActionId, setUpdatingActionId] = useState(null);
  const [pendingEntry, setPendingEntry] = useState({ userId: "", map: {} });
  const [collapsedIds, setCollapsedIds] = useState(() => new Set());
  const [isResetModalOpen, setIsResetModalOpen] = useState(false);

  const userQueryParams = useMemo(() => {
    const p = { limit: 100 };
    if (companyFilter) p.companyId = Number(companyFilter);
    else if (!canSelectCompany && userCompanyId) p.companyId = Number(userCompanyId);
    return p;
  }, [companyFilter, canSelectCompany, userCompanyId]);

  const { data: usersResp, isLoading: usersLoading } = useUsers(userQueryParams);
  const users = useMemo(() => extractList(usersResp, ["users"]), [usersResp]);

  const filteredUsers = useMemo(() => {
    const q = userListQuery.trim().toLowerCase();
    if (!q) return users;
    return users.filter(
      (u) =>
        String(u.username || "").toLowerCase().includes(q) ||
        String(u.roleName || u.role?.role_name || u.roleCode || "")
          .toLowerCase()
          .includes(q)
    );
  }, [users, userListQuery]);

  const userRailItems = useMemo(
    () =>
      filteredUsers.map((u) => {
        const rCode = String(u.roleCode || u.role?.role_code || "").toUpperCase();
        return {
          id: String(u.id),
          label: u.username,
          meta: rCode || undefined,
          locked: ["SUPERADMIN", "ADMIN"].includes(rCode),
        };
      }),
    [filteredUsers]
  );

  const selectedUserId = useMemo(() => {
    if (users.length === 0) return selectedUserState || initialUserId || "";
    const candidate = selectedUserState || initialUserId;
    if (candidate && users.some((u) => String(u.id) === String(candidate))) {
      return String(candidate);
    }
    const preferred =
      users.find(
        (u) =>
          !["SUPERADMIN", "ADMIN"].includes(
            String(u.roleCode || u.role?.role_code || "").toUpperCase()
          )
      ) || users[0];
    return preferred ? String(preferred.id) : "";
  }, [users, selectedUserState, initialUserId]);

  const pendingMap = useMemo(
    () => (pendingEntry.userId === selectedUserId ? pendingEntry.map : {}),
    [pendingEntry, selectedUserId]
  );

  const selectedUserObj = useMemo(
    () => users.find((u) => String(u.id) === String(selectedUserId)) || null,
    [users, selectedUserId]
  );

  const overrideCompanyId = useMemo(() => {
    const targetCid = selectedUserObj?.companyId ?? selectedUserObj?.company_id ?? "";
    if (targetCid) return String(targetCid);
    if (overrideCompanyState) return overrideCompanyState;
    if (companyFilter) return String(companyFilter);
    if (userCompanyId) return String(userCompanyId);
    return companies[0]?.id ? String(companies[0].id) : "";
  }, [selectedUserObj, overrideCompanyState, companyFilter, userCompanyId, companies]);

  const resolvedQueryParams = useMemo(() => {
    const p = {};
    if (overrideCompanyId) p.company_id = Number(overrideCompanyId);
    return p;
  }, [overrideCompanyId]);

  const { data: treeResp, isLoading: treeLoading, isFetching: treeFetching } =
    useUserPermissionsTree(selectedUserId, resolvedQueryParams);

  const parsedTree = useMemo(
    () => extractPermissionTreeResponse(treeResp, "user"),
    [treeResp]
  );
  const targetUser = parsedTree.entity || selectedUserObj;
  const rawTree = parsedTree.tree;
  const isAdminBypass = Boolean(parsedTree.entity?.is_admin_bypass);
  const effectiveCompanyId =
    parsedTree.entity?.company_id || (overrideCompanyId ? Number(overrideCompanyId) : null);

  const filteredTree = useMemo(
    () => filterPermissionTree(rawTree, searchQuery, stateFilter, instantSave ? null : pendingMap),
    [rawTree, searchQuery, stateFilter, instantSave, pendingMap]
  );

  const baseOverrideMap = useMemo(() => {
    const map = new Map();
    const walk = (nodes) => {
      for (const n of nodes || []) {
        for (const a of n.actions || []) {
          map.set(Number(a.action_id ?? a.id), a.user_override ?? null);
        }
        if (n.children) walk(n.children);
      }
    };
    walk(rawTree);
    return map;
  }, [rawTree]);

  const summary = useMemo(
    () => summarizePermissionTree(rawTree, instantSave ? null : pendingMap),
    [rawTree, instantSave, pendingMap]
  );
  const dirtyCount = Object.keys(pendingMap).length;

  const setSingleMutation = useSetSingleUserPermission();
  const bulkSaveMutation = useBulkUpsertUserPermissions();
  const resetOverridesMutation = useResetUserPermissionOverrides();

  const updatePendingForUser = (updater) => {
    setPendingEntry((prev) => {
      const current = prev.userId === selectedUserId ? prev.map : {};
      return { userId: selectedUserId, map: updater(current) };
    });
  };

  const handleSetOverride = async (actionId, nextOverride, baseOverride, actionLabel = "") => {
    if (instantSave) {
      if (!selectedUserId || isAdminBypass) return;
      if (!effectiveCompanyId) {
        toast.error("Select a company scope for this global account first.");
        return;
      }
      setUpdatingActionId(actionId);
      try {
        await setSingleMutation.mutateAsync({
          userId: Number(selectedUserId),
          actionId: Number(actionId),
          data: {
            company_id: Number(effectiveCompanyId),
            is_allowed: nextOverride,
          },
        });
        const label =
          nextOverride === true ? "Granted" : nextOverride === false ? "Denied" : "Inherited role";
        toast.success(`${label}: ${actionLabel || `Action #${actionId}`} for @${targetUser?.username}`);
      } catch (err) {
        toast.error(extractError(err, "Failed to update user override."));
      } finally {
        setUpdatingActionId(null);
      }
      return;
    }

    updatePendingForUser((current) => {
      const next = { ...current };
      if (nextOverride === baseOverride) {
        delete next[actionId];
      } else {
        next[actionId] = nextOverride;
      }
      return next;
    });
  };

  const handleBatchSetOverride = async (actionIds, targetOverride) => {
    if (instantSave) {
      if (!selectedUserId || isAdminBypass || actionIds.length === 0) return;
      if (!effectiveCompanyId) {
        toast.error("Select a company scope first.");
        return;
      }
      const permissions = actionIds.map((aid) => ({
        action_id: Number(aid),
        is_allowed: targetOverride,
      }));
      try {
        await bulkSaveMutation.mutateAsync({
          user_id: Number(selectedUserId),
          company_id: Number(effectiveCompanyId),
          permissions,
        });
        toast.success(
          `${targetOverride === true ? "Granted" : "Reset"} ${permissions.length} capabilities for @${
            targetUser?.username
          }`
        );
      } catch (err) {
        toast.error(extractError(err, "Failed to update section overrides."));
      }
      return;
    }

    updatePendingForUser((current) => {
      const next = { ...current };
      for (const aid of actionIds) {
        const base = baseOverrideMap.get(Number(aid)) ?? null;
        if (targetOverride === base) {
          delete next[aid];
        } else {
          next[aid] = targetOverride;
        }
      }
      return next;
    });
  };

  const handleSaveOverrides = async () => {
    if (dirtyCount === 0 || !selectedUserId) return;
    const permissions = Object.entries(pendingMap).map(([actionId, val]) => ({
      action_id: Number(actionId),
      is_allowed: val,
    }));
    try {
      const body = {
        user_id: Number(selectedUserId),
        permissions,
      };
      if (effectiveCompanyId) body.company_id = Number(effectiveCompanyId);
      await bulkSaveMutation.mutateAsync(body);
      setPendingEntry({ userId: selectedUserId, map: {} });
      toast.success(`Saved ${permissions.length} overrides for @${targetUser?.username}`);
    } catch (err) {
      toast.error(extractError(err, "Failed to save user overrides."));
    }
  };

  const handleResetAllConfirm = async () => {
    if (!selectedUserId) return;
    try {
      const params = effectiveCompanyId ? { company_id: Number(effectiveCompanyId) } : {};
      const res = await resetOverridesMutation.mutateAsync({
        userId: Number(selectedUserId),
        params,
      });
      const payload = extractPayload(res);
      setPendingEntry({ userId: selectedUserId, map: {} });
      setIsResetModalOpen(false);
      toast.success(
        `Cleared ${payload?.cleared_count ?? 0} override(s) for @${targetUser?.username}`
      );
    } catch (err) {
      toast.error(extractError(err, "Failed to reset user overrides."));
    }
  };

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

  const expandAll = () => setCollapsedIds(new Set());
  const collapseAll = () => {
    const ids = new Set();
    const walk = (nodes) => {
      for (const n of nodes || []) {
        ids.add(n.id);
        if (n.children) walk(n.children);
      }
    };
    walk(rawTree);
    setCollapsedIds(ids);
  };

  const forceExpand = Boolean(searchQuery.trim() || stateFilter !== "all");

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[260px_minmax(0,1fr)] divide-y lg:divide-y-0 divide-base-300">
      {/* Left Staff Vertical Rail with Sliding Arrow Pointer */}
      <SlidingVerticalRail
        items={userRailItems}
        activeId={selectedUserId}
        onSelect={(val) => {
          setSelectedUserState(val);
          setPendingEntry({ userId: val, map: {} });
        }}
        isLoading={usersLoading}
        emptyText="No matching users."
        ariaLabel="Users directory"
        header={
          <>
            {canSelectCompany && companies.length > 0 && (
              <MasterFilterDropdown
                label="All companies"
                value={companyFilter}
                options={companyOptions}
                onChange={(val) => setCompanyFilter(val)}
                icon={Building}
                minWidth="w-full"
              />
            )}

            <div className="relative">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-base-content/45" />
              <input
                type="text"
                value={userListQuery}
                onChange={(e) => setUserListQuery(e.target.value)}
                placeholder="Filter users..."
                className="w-full pl-9 pr-8 py-2 text-sm rounded-lg border border-base-300 bg-base-100 text-base-content placeholder:text-base-content/45 focus:outline-none focus:border-primary"
              />
              {userListQuery && (
                <button
                  type="button"
                  onClick={() => setUserListQuery("")}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-base-content/45 hover:text-base-content"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </>
        }
      />

      {/* Right Overrides Table (Smooth Slide On User Change) */}
      <section className="min-w-0 flex flex-col">
        <div key={selectedUserId || "none"} className="pf-panel-slide flex-1 flex flex-col">
          <div className="px-5 py-3.5 border-b border-base-300 flex flex-wrap items-center justify-between gap-3 bg-base-100">
            <div className="min-w-0">
              <div className="flex items-center gap-2.5 flex-wrap">
                <h2 className="text-base sm:text-lg font-bold text-base-content">
                  {targetUser ? targetUser.username : "Select a user"}
                </h2>
                {targetUser && (
                  <span className="text-[0.8125rem] sm:text-sm px-2.5 py-0.5 rounded-md bg-base-200 text-base-content/80 font-medium">
                    {targetUser.role_name || targetUser.roleName || targetUser.role_code || "No Role"}
                  </span>
                )}
                {targetUser && (
                  <span className="text-sm text-base-content/60 tabular-nums">
                    {summary.allowedActions}/{summary.totalActions} effective ·{" "}
                    {summary.overriddenActions} overrides
                  </span>
                )}
              </div>
              {isAdminBypass && targetUser && (
                <p className="text-sm text-amber-700 dark:text-amber-400 mt-1">
                  {targetUser.role_code} system role bypasses overrides with full access.
                </p>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {targetUser && !(targetUser.company_id ?? targetUser.companyId) && canSelectCompany && (
                <MasterFilterDropdown
                  label="Company scope"
                  value={overrideCompanyId}
                  options={companyOptions.filter((o) => o.value !== "")}
                  onChange={(val) => setOverrideCompanyState(val)}
                  icon={Building}
                  minWidth="min-w-[165px]"
                />
              )}

              <label className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border border-base-300 text-sm font-medium text-base-content/80 cursor-pointer select-none hover:bg-base-200/40">
                <input
                  type="checkbox"
                  checked={instantSave}
                  onChange={(e) => setInstantSave(e.target.checked)}
                  className="checkbox checkbox-xs checkbox-primary rounded"
                />
                <span>Save on click</span>
              </label>

              {(parsedTree.entity?.override_count > 0 || summary.overriddenActions > 0) &&
                !isAdminBypass && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setIsResetModalOpen(true)}
                    className="text-rose-600 border-rose-500/30 hover:bg-rose-500/10"
                  >
                    <RotateCcw className="w-3.5 h-3.5 mr-1.5" />
                    Reset overrides
                  </Button>
                )}
            </div>
          </div>

          <div className="px-5 py-3 border-b border-base-200 bg-base-200/20 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-base-content/45" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Filter modules or capabilities..."
                className="w-full pl-9 pr-8 py-2 text-sm rounded-lg border border-base-300 bg-base-100 text-base-content placeholder:text-base-content/45 focus:outline-none focus:border-primary"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-base-content/45 hover:text-base-content"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-3 text-sm">
              <div className="inline-flex items-center rounded-lg border border-base-300 bg-base-100 p-0.5">
                {[
                  { id: "all", label: "All" },
                  { id: "allowed", label: "Allowed" },
                  { id: "denied", label: "Denied" },
                  { id: "overridden", label: "Overridden" },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setStateFilter(opt.id)}
                    className={`px-3 py-1 rounded-md font-medium transition-colors cursor-pointer ${
                      stateFilter === opt.id
                        ? "bg-base-200 text-base-content font-semibold"
                        : "text-base-content/60 hover:text-base-content"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-2 text-base-content/65">
                <button type="button" onClick={expandAll} className="hover:text-primary cursor-pointer">
                  Expand all
                </button>
                <span>·</span>
                <button type="button" onClick={collapseAll} className="hover:text-primary cursor-pointer">
                  Collapse
                </button>
              </div>
            </div>
          </div>

          <div className={`overflow-x-auto flex-1 ${treeFetching ? "opacity-75 transition-opacity" : ""}`}>
            {treeLoading ? (
              <div className="p-8 space-y-2.5">
                {[...Array(6)].map((_, i) => (
                  <div key={i} className="h-10 rounded-lg bg-base-200/70 animate-pulse" />
                ))}
              </div>
            ) : !selectedUserId ? (
              <div className="p-12 text-center text-sm sm:text-base text-base-content/60">
                Select a user on the left to manage individual permission overrides.
              </div>
            ) : filteredTree.length === 0 ? (
              <div className="p-12 text-center text-sm sm:text-base text-base-content/60">
                No matching capabilities found.
              </div>
            ) : (
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-base-300 bg-base-200/35 text-[0.8125rem] sm:text-sm font-semibold text-base-content/70">
                    <th className="py-3 px-4 sm:px-5 w-56">Module</th>
                    <th className="py-3 px-4">Capability</th>
                    <th className="py-3 px-4">Effective rule</th>
                    <th className="py-3 px-4 sm:px-5 text-right w-56">Override</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredTree.map((node) => (
                    <UserOverrideRows
                      key={node.id}
                      node={node}
                      collapsedIds={collapsedIds}
                      forceExpand={forceExpand}
                      onToggleExpand={(id) =>
                        setCollapsedIds((prev) => {
                          const next = new Set(prev);
                          if (next.has(id)) next.delete(id);
                          else next.add(id);
                          return next;
                        })
                      }
                      pendingMap={pendingMap}
                      updatingActionId={updatingActionId}
                      onSetOverride={handleSetOverride}
                      onBatchSetOverride={handleBatchSetOverride}
                      isDisabled={isAdminBypass}
                      isBulkSaving={bulkSaveMutation.isPending}
                    />
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>

        {/* Sticky Unsaved Changes Bar (Batch Mode) */}
        {!instantSave && dirtyCount > 0 && (
          <div className="sticky bottom-0 z-20 px-5 py-3 bg-base-100/95 backdrop-blur-sm border-t border-primary/30 flex items-center justify-between gap-3">
            <span className="text-sm font-medium text-base-content tabular-nums">
              {dirtyCount} pending override{dirtyCount === 1 ? "" : "s"} for @{targetUser?.username}
            </span>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setPendingEntry({ userId: selectedUserId, map: {} })}
              >
                Discard
              </Button>
              <Button
                type="button"
                variant="clip-six"
                size="sm"
                onClick={handleSaveOverrides}
                disabled={bulkSaveMutation.isPending}
              >
                <Save className="w-3.5 h-3.5 mr-1.5" />
                {bulkSaveMutation.isPending ? "Saving..." : "Save overrides"}
              </Button>
            </div>
          </div>
        )}
      </section>

      <ConfirmPermissionActionModal
        isOpen={isResetModalOpen}
        onClose={() => setIsResetModalOpen(false)}
        title="Reset user overrides"
        description={`Clear all explicit Allow/Deny overrides for @${targetUser?.username || "this user"}? Effective access will revert to their assigned role permissions.`}
        confirmLabel="Reset overrides"
        tone="danger"
        onConfirm={handleResetAllConfirm}
        isProcessing={resetOverridesMutation.isPending}
      />
    </div>
  );
}
