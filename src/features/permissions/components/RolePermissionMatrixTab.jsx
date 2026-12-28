import { Fragment, useMemo, useState } from "react";
import {
  Search,
  ChevronDown,
  ChevronRight,
  Copy,
  Save,
  RotateCcw,
  Building,
  X,
  SlidersHorizontal,
} from "lucide-react";
import { Button } from "../../../common/components/ui/buttons/index.js";
import MasterFilterDropdown from "../../../common/components/ui/dropdown/MasterFilterDropdown.jsx";
import { toast } from "../../../common/components/toast/index.js";
import { useRoles } from "../../roles/hooks/useRoles.js";
import {
  useRolePermissionsTree,
  useBulkUpsertRolePermissions,
  useSetSingleRolePermission,
  useCopyRolePermissions,
  useApplyRolePreset,
} from "../hooks/usePermissions.js";
import {
  collectNodeActionIds,
  extractError,
  extractList,
  extractPayload,
  extractPermissionTreeResponse,
  filterPermissionTree,
  getRoleDisplayCode,
  getRoleDisplayName,
  isProtectedRole,
  summarizePermissionTree,
} from "../utils/permissionHelper.js";
import { ApplyPresetModal, CopyRolePermissionsModal } from "./PermissionModals.jsx";
import SlidingVerticalRail from "./SlidingVerticalRail.jsx";
import CopyCodeBadge from "../../../common/components/CopyCodeBadge.jsx";

function RolePermissionRows({
  node,
  depth = 0,
  collapsedIds,
  forceExpand,
  onToggleExpand,
  pendingMap,
  updatingActionId,
  onToggleAction,
  onBatchSetActions,
  isReadOnly,
  isBulkSaving,
}) {
  const hasChildren = Array.isArray(node.children) && node.children.length > 0;
  const hasActions = Array.isArray(node.actions) && node.actions.length > 0;
  const isExpanded = forceExpand || !collapsedIds.has(node.id);
  const allActionIds = useMemo(() => collectNodeActionIds(node), [node]);

  const stats = useMemo(() => {
    let total = 0;
    let allowed = 0;
    const walk = (n) => {
      for (const a of n.actions || []) {
        total += 1;
        const aid = Number(a.action_id ?? a.id);
        const val = Object.prototype.hasOwnProperty.call(pendingMap, aid)
          ? Boolean(pendingMap[aid])
          : Boolean(a.is_allowed);
        if (val) allowed += 1;
      }
      for (const c of n.children || []) walk(c);
    };
    walk(node);
    return { total, allowed };
  }, [node, pendingMap]);

  const allAllowed = stats.total > 0 && stats.allowed === stats.total;
  const isGroupHeader = hasChildren && !hasActions;

  return (
    <Fragment>
      {isGroupHeader ? (
        <tr className="bg-base-200/45 border-t border-b border-base-200">
          <td colSpan={3} className="py-2 px-4 sm:px-5">
            <div className="flex items-center justify-between gap-3">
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
              </button>

              <div className="flex items-center gap-3 text-sm">
                <span className="text-base-content/60 tabular-nums">
                  {stats.allowed} / {stats.total}
                </span>
                {!isReadOnly && allActionIds.length > 0 && (
                  <button
                    type="button"
                    disabled={isBulkSaving}
                    onClick={() => onBatchSetActions(allActionIds, !allAllowed)}
                    className="font-medium text-primary hover:underline cursor-pointer disabled:opacity-50"
                  >
                    {allAllowed ? "Clear section" : "Allow section"}
                  </button>
                )}
              </div>
            </div>
          </td>
        </tr>
      ) : (
        <tr className="border-b border-base-200/80 hover:bg-base-200/20 transition-colors">
          <td className="py-3 px-4 sm:px-5 align-top w-64">
            <div className={depth > 0 ? "pl-4 border-l border-base-300" : ""}>
              <div className="flex items-center gap-1.5">
                {hasChildren && (
                  <button
                    type="button"
                    onClick={() => onToggleExpand(node.id)}
                    className="p-0.5 text-base-content/50 hover:text-base-content cursor-pointer"
                  >
                    {isExpanded ? (
                      <ChevronDown className="w-3.5 h-3.5" />
                    ) : (
                      <ChevronRight className="w-3.5 h-3.5" />
                    )}
                  </button>
                )}
                <span className="text-[0.9375rem] font-semibold text-base-content">{node.name}</span>
                {!node.is_active && (
                  <span className="text-[0.8125rem] text-rose-600 font-medium">(inactive)</span>
                )}
              </div>
              <div className="mt-1">
                <CopyCodeBadge code={node.code} size="xs" />
              </div>
            </div>
          </td>

          <td className="py-2.5 px-4 align-top">
            {hasActions ? (
              <div className="flex flex-wrap gap-1.5">
                {node.actions.map((act) => {
                  const aid = Number(act.action_id ?? act.id);
                  const checked = Object.prototype.hasOwnProperty.call(pendingMap, aid)
                    ? Boolean(pendingMap[aid])
                    : Boolean(act.is_allowed);
                  const isDirty = Object.prototype.hasOwnProperty.call(pendingMap, aid);
                  const isBusy = updatingActionId === aid;
                  const code = act.action_code || act.code;
                  const name = act.action_name || act.name;

                  return (
                    <label
                      key={aid}
                      className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border text-sm select-none transition-colors duration-150 ${
                        isReadOnly
                          ? "cursor-default opacity-80 border-base-200 bg-base-200/30"
                          : "cursor-pointer"
                      } ${
                        isBusy
                          ? "border-primary/50 bg-primary/10"
                          : checked
                            ? isDirty
                              ? "border-primary bg-primary/10 text-base-content font-medium"
                              : "border-primary/30 bg-primary/6 text-base-content font-medium"
                            : isDirty
                              ? "border-rose-400/50 bg-rose-500/8 text-base-content/80"
                              : "border-base-300 bg-base-100 text-base-content/70 hover:border-base-content/30 hover:text-base-content"
                      }`}
                      title={`${node.code}:${code}${act.description ? ` — ${act.description}` : ""}`}
                    >
                      {isBusy ? (
                        <span className="loading loading-spinner loading-xs text-primary" />
                      ) : (
                        <input
                          type="checkbox"
                          checked={checked}
                          disabled={isReadOnly || isBusy}
                          onChange={() =>
                            !isReadOnly &&
                            onToggleAction(aid, !checked, Boolean(act.is_allowed), name, code)
                          }
                          className="checkbox checkbox-xs checkbox-primary rounded"
                        />
                      )}
                      <span>{name}</span>
                    </label>
                  );
                })}
              </div>
            ) : (
              <span className="text-sm text-base-content/40">—</span>
            )}
          </td>

          <td className="py-3 px-4 sm:px-5 align-top text-right whitespace-nowrap w-32">
            {hasActions ? (
              <div className="flex items-center justify-end gap-2.5">
                <span className="text-[0.8125rem] sm:text-sm text-base-content/60 tabular-nums">
                  {stats.allowed}/{stats.total}
                </span>
                {!isReadOnly && (
                  <button
                    type="button"
                    disabled={isBulkSaving}
                    onClick={() => onBatchSetActions(allActionIds, !allAllowed)}
                    className="text-[0.8125rem] sm:text-sm font-medium text-base-content/65 hover:text-primary cursor-pointer disabled:opacity-50"
                  >
                    {allAllowed ? "None" : "All"}
                  </button>
                )}
              </div>
            ) : null}
          </td>
        </tr>
      )}

      {hasChildren &&
        isExpanded &&
        node.children.map((child) => (
          <RolePermissionRows
            key={child.id}
            node={child}
            depth={isGroupHeader ? depth : depth + 1}
            collapsedIds={collapsedIds}
            forceExpand={forceExpand}
            onToggleExpand={onToggleExpand}
            pendingMap={pendingMap}
            updatingActionId={updatingActionId}
            onToggleAction={onToggleAction}
            onBatchSetActions={onBatchSetActions}
            isReadOnly={isReadOnly}
            isBulkSaving={isBulkSaving}
          />
        ))}
    </Fragment>
  );
}

export default function RolePermissionMatrixTab({
  companies = [],
  canSelectCompany = false,
  userCompanyId = "",
  initialRoleId = "",
}) {
  const [companyFilter, setCompanyFilter] = useState(
    !canSelectCompany && userCompanyId ? String(userCompanyId) : ""
  );
  const [roleListQuery, setRoleListQuery] = useState("");
  const [selectedRoleState, setSelectedRoleState] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [stateFilter, setStateFilter] = useState("all");
  const [instantSave, setInstantSave] = useState(true);
  const [updatingActionId, setUpdatingActionId] = useState(null);
  const [pendingEntry, setPendingEntry] = useState({ roleId: "", map: {} });
  const [collapsedIds, setCollapsedIds] = useState(() => new Set());
  const [isPresetModalOpen, setIsPresetModalOpen] = useState(false);
  const [isCopyModalOpen, setIsCopyModalOpen] = useState(false);

  const roleParams = useMemo(() => {
    const p = { limit: 100, sortBy: "id", sortOrder: "asc" };
    if (companyFilter) {
      p.company_id = Number(companyFilter);
      p.include_global = "true";
    } else if (!canSelectCompany && userCompanyId) {
      p.company_id = Number(userCompanyId);
      p.include_global = "true";
    }
    return p;
  }, [companyFilter, canSelectCompany, userCompanyId]);

  const { data: rolesResp, isLoading: rolesLoading } = useRoles(roleParams);
  const roles = useMemo(() => extractList(rolesResp, ["roles"]), [rolesResp]);

  const filteredRoles = useMemo(() => {
    const q = roleListQuery.trim().toLowerCase();
    if (!q) return roles;
    return roles.filter(
      (r) =>
        getRoleDisplayName(r).toLowerCase().includes(q) ||
        getRoleDisplayCode(r).toLowerCase().includes(q)
    );
  }, [roles, roleListQuery]);

  const roleRailItems = useMemo(
    () =>
      filteredRoles.map((r) => ({
        id: String(r.id),
        label: getRoleDisplayName(r),
        locked: isProtectedRole(r),
      })),
    [filteredRoles]
  );

  const selectedRoleId = useMemo(() => {
    if (roles.length === 0) return selectedRoleState || initialRoleId || "";
    const candidate = selectedRoleState || initialRoleId;
    if (candidate && roles.some((r) => String(r.id) === String(candidate))) {
      return String(candidate);
    }
    const preferred = roles.find((r) => !isProtectedRole(r)) || roles[0];
    return preferred ? String(preferred.id) : "";
  }, [roles, selectedRoleState, initialRoleId]);

  const pendingMap = useMemo(
    () => (pendingEntry.roleId === selectedRoleId ? pendingEntry.map : {}),
    [pendingEntry, selectedRoleId]
  );

  const selectedRole = useMemo(
    () => roles.find((r) => String(r.id) === String(selectedRoleId)) || null,
    [roles, selectedRoleId]
  );

  const { data: treeResp, isLoading: treeLoading, isFetching: treeFetching } =
    useRolePermissionsTree(
      selectedRoleId,
      companyFilter ? { company_id: Number(companyFilter) } : {}
    );

  const parsedTree = useMemo(
    () => extractPermissionTreeResponse(treeResp, "role"),
    [treeResp]
  );
  const resolvedRole = parsedTree.entity || selectedRole;
  const rawTree = parsedTree.tree;
  const isReadOnly = isProtectedRole(resolvedRole);

  const filteredTree = useMemo(
    () => filterPermissionTree(rawTree, searchQuery, stateFilter),
    [rawTree, searchQuery, stateFilter]
  );

  const baseActionAllowedMap = useMemo(() => {
    const map = new Map();
    const walk = (nodes) => {
      for (const n of nodes || []) {
        for (const a of n.actions || []) {
          map.set(Number(a.action_id ?? a.id), Boolean(a.is_allowed));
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

  const setSingleMutation = useSetSingleRolePermission();
  const bulkSaveMutation = useBulkUpsertRolePermissions();
  const applyPresetMutation = useApplyRolePreset();
  const copyMutation = useCopyRolePermissions();

  const handleSelectRole = (id) => {
    setSelectedRoleState(String(id));
    setPendingEntry({ roleId: String(id), map: {} });
  };

  const updatePendingForRole = (updater) => {
    setPendingEntry((prev) => {
      const current = prev.roleId === selectedRoleId ? prev.map : {};
      return { roleId: selectedRoleId, map: updater(current) };
    });
  };

  const handleToggleAction = async (
    actionId,
    nextVal,
    originalVal,
    actionName = "",
    actionCode = ""
  ) => {
    if (instantSave) {
      if (!selectedRoleId || isReadOnly) return;
      setUpdatingActionId(actionId);
      try {
        await setSingleMutation.mutateAsync({
          roleId: Number(selectedRoleId),
          actionId: Number(actionId),
          isAllowed: Boolean(nextVal),
        });
        toast.success(
          `${nextVal ? "Granted" : "Revoked"} ${actionName || actionCode} for ${getRoleDisplayName(
            resolvedRole
          )}`
        );
      } catch (err) {
        toast.error(extractError(err, "Failed to update action permission."));
      } finally {
        setUpdatingActionId(null);
      }
      return;
    }

    updatePendingForRole((current) => {
      const next = { ...current };
      if (nextVal === originalVal) {
        delete next[actionId];
      } else {
        next[actionId] = nextVal;
      }
      return next;
    });
  };

  const handleBatchSetActions = async (actionIds, allow) => {
    if (instantSave) {
      if (!selectedRoleId || isReadOnly || actionIds.length === 0) return;
      const permissions = actionIds.map((aid) => ({
        action_id: Number(aid),
        is_allowed: Boolean(allow),
      }));
      try {
        await bulkSaveMutation.mutateAsync({
          role_id: Number(selectedRoleId),
          permissions,
        });
        toast.success(
          `${allow ? "Granted" : "Revoked"} ${permissions.length} capabilities for ${getRoleDisplayName(
            resolvedRole
          )}`
        );
      } catch (err) {
        toast.error(extractError(err, "Failed to update module permissions."));
      }
      return;
    }

    updatePendingForRole((current) => {
      const next = { ...current };
      for (const aid of actionIds) {
        const original = baseActionAllowedMap.get(Number(aid)) ?? false;
        if (allow === original) {
          delete next[aid];
        } else {
          next[aid] = allow;
        }
      }
      return next;
    });
  };

  const handleSaveChanges = async () => {
    if (dirtyCount === 0 || !selectedRoleId) return;
    const permissions = Object.entries(pendingMap).map(([actionId, isAllowed]) => ({
      action_id: Number(actionId),
      is_allowed: Boolean(isAllowed),
    }));
    try {
      await bulkSaveMutation.mutateAsync({
        role_id: Number(selectedRoleId),
        permissions,
      });
      setPendingEntry({ roleId: selectedRoleId, map: {} });
      toast.success(
        `Saved ${permissions.length} changes for ${getRoleDisplayName(resolvedRole)}`
      );
    } catch (err) {
      toast.error(extractError(err, "Failed to update role permissions."));
    }
  };

  const handleApplyPreset = async (presetCode) => {
    if (!selectedRoleId) return;
    try {
      const res = await applyPresetMutation.mutateAsync({
        roleId: Number(selectedRoleId),
        presetCode,
      });
      const payload = extractPayload(res);
      setPendingEntry({ roleId: selectedRoleId, map: {} });
      setIsPresetModalOpen(false);
      toast.success(`Applied ${presetCode} preset (${payload?.granted_count ?? 0} allowed)`);
    } catch (err) {
      toast.error(extractError(err, "Failed to apply preset."));
    }
  };

  const handleCopyRolePermissions = async (data) => {
    try {
      const res = await copyMutation.mutateAsync(data);
      const payload = extractPayload(res);
      setPendingEntry({ roleId: selectedRoleId, map: {} });
      setIsCopyModalOpen(false);
      toast.success(`Copied ${payload?.copied_count ?? 0} permission entries`);
    } catch (err) {
      toast.error(extractError(err, "Failed to copy role permissions."));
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
      {/* Left Role Vertical Rail with Sliding Arrow Pointer */}
      <SlidingVerticalRail
        items={roleRailItems}
        activeId={selectedRoleId}
        onSelect={handleSelectRole}
        isLoading={rolesLoading}
        emptyText="No matching roles."
        ariaLabel="Roles directory"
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
                value={roleListQuery}
                onChange={(e) => setRoleListQuery(e.target.value)}
                placeholder="Filter roles..."
                className="w-full pl-9 pr-8 py-2 text-sm rounded-lg border border-base-300 bg-base-100 text-base-content placeholder:text-base-content/45 focus:outline-none focus:border-primary"
              />
              {roleListQuery && (
                <button
                  type="button"
                  onClick={() => setRoleListQuery("")}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-base-content/45 hover:text-base-content"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </>
        }
      />

      {/* Right Matrix Workbench (Smooth Slide On Role Change) */}
      <section className="min-w-0 flex flex-col">
        <div key={selectedRoleId || "none"} className="pf-panel-slide flex-1 flex flex-col">
          {/* Selected Role Header */}
          <div className="px-5 py-3.5 border-b border-base-300 flex flex-wrap items-center justify-between gap-3 bg-base-100">
            <div className="min-w-0">
              <div className="flex items-center gap-2.5 flex-wrap">
                <h2 className="text-base sm:text-lg font-bold text-base-content">
                  {resolvedRole ? getRoleDisplayName(resolvedRole) : "Select a role"}
                </h2>
                {resolvedRole && (
                  <CopyCodeBadge code={getRoleDisplayCode(resolvedRole)} size="sm" />
                )}
                {resolvedRole && (
                  <span className="text-sm text-base-content/60 tabular-nums">
                    {summary.allowedActions} of {summary.totalActions} allowed
                  </span>
                )}
              </div>
              {isReadOnly && resolvedRole && (
                <p className="text-sm text-amber-700 dark:text-amber-400 mt-1">
                  System role with full unrestricted access (read-only).
                </p>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <label
                className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border border-base-300 text-sm font-medium text-base-content/80 cursor-pointer select-none hover:bg-base-200/40"
                title="Save immediately when checking or unchecking an action"
              >
                <input
                  type="checkbox"
                  checked={instantSave}
                  onChange={(e) => setInstantSave(e.target.checked)}
                  className="checkbox checkbox-xs checkbox-primary rounded"
                />
                <span>Save on click</span>
              </label>

              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={!resolvedRole || isReadOnly}
                onClick={() => setIsCopyModalOpen(true)}
              >
                <Copy className="w-3.5 h-3.5 mr-1.5" />
                Copy from role
              </Button>

              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={!resolvedRole || isReadOnly}
                onClick={() => setIsPresetModalOpen(true)}
              >
                <SlidersHorizontal className="w-3.5 h-3.5 mr-1.5" />
                Apply preset
              </Button>
            </div>
          </div>

          {/* Search & Filter Controls */}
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
                  { id: "denied", label: "Unchecked" },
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

          {/* Permission Matrix Table */}
          <div className={`overflow-x-auto flex-1 ${treeFetching ? "opacity-75 transition-opacity" : ""}`}>
            {treeLoading ? (
              <div className="p-8 space-y-2.5">
                {[...Array(6)].map((_, i) => (
                  <div key={i} className="h-10 rounded-lg bg-base-200/70 animate-pulse" />
                ))}
              </div>
            ) : !selectedRoleId ? (
              <div className="p-12 text-center text-sm sm:text-base text-base-content/60">
                Select a role on the left to inspect and configure permissions.
              </div>
            ) : filteredTree.length === 0 ? (
              <div className="p-12 text-center text-sm sm:text-base text-base-content/60">
                {rawTree.length > 0
                  ? "No modules match your current filter."
                  : "No modules found. Seed the default ERP catalog in the Modules & actions tab."}
              </div>
            ) : (
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-base-300 bg-base-200/35 text-[0.8125rem] sm:text-sm font-semibold text-base-content/70">
                    <th className="py-3 px-4 sm:px-5 w-64">Module</th>
                    <th className="py-3 px-4">Access capabilities</th>
                    <th className="py-3 px-4 sm:px-5 text-right w-32">Scope</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredTree.map((node) => (
                    <RolePermissionRows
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
                      onToggleAction={handleToggleAction}
                      onBatchSetActions={handleBatchSetActions}
                      isReadOnly={isReadOnly}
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
              {dirtyCount} pending permission change{dirtyCount === 1 ? "" : "s"}
            </span>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setPendingEntry({ roleId: selectedRoleId, map: {} })}
              >
                <RotateCcw className="w-3.5 h-3.5 mr-1" />
                Discard
              </Button>
              <Button
                type="button"
                variant="clip-six"
                size="sm"
                onClick={handleSaveChanges}
                disabled={bulkSaveMutation.isPending}
              >
                <Save className="w-3.5 h-3.5 mr-1.5" />
                {bulkSaveMutation.isPending ? "Saving..." : "Save changes"}
              </Button>
            </div>
          </div>
        )}
      </section>

      <ApplyPresetModal
        isOpen={isPresetModalOpen}
        onClose={() => setIsPresetModalOpen(false)}
        targetRole={resolvedRole}
        onSubmit={handleApplyPreset}
        isSaving={applyPresetMutation.isPending}
      />

      <CopyRolePermissionsModal
        isOpen={isCopyModalOpen}
        onClose={() => setIsCopyModalOpen(false)}
        targetRole={resolvedRole}
        roles={roles}
        onSubmit={handleCopyRolePermissions}
        isSaving={copyMutation.isPending}
      />
    </div>
  );
}
