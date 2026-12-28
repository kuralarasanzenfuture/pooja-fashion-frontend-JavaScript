import { Fragment, useMemo, useState } from "react";
import {
  Plus,
  Search,
  ChevronDown,
  ChevronRight,
  Edit2,
  Trash2,
  FolderPlus,
  KeyRound,
  X,
  Database,
} from "lucide-react";
import { Button } from "../../../common/components/ui/buttons/index.js";
import { toast } from "../../../common/components/toast/index.js";
import {
  useAllModules,
  useModuleTree,
  useModuleStats,
  useModuleActionStats,
  useSeedDefaultModules,
  useCreateModule,
  useUpdateModule,
  useUpdateModuleStatus,
  useDeleteModule,
  useCreateModuleAction,
  useBulkUpsertModuleActions,
  useUpdateModuleAction,
  useUpdateModuleActionStatus,
  useDeleteModuleAction,
} from "../hooks/usePermissions.js";
import {
  extractError,
  extractList,
  extractPayload,
  filterPermissionTree,
} from "../utils/permissionHelper.js";
import {
  ActionFormModal,
  BulkActionsModal,
  ConfirmPermissionActionModal,
  ModuleFormModal,
} from "./PermissionModals.jsx";
import SlidingVerticalRail from "./SlidingVerticalRail.jsx";
import CopyCodeBadge from "../../../common/components/CopyCodeBadge.jsx";

function CatalogTableRows({
  node,
  depth = 0,
  collapsedIds,
  forceExpand,
  onToggleExpand,
  onToggleModuleStatus,
  onEditModule,
  onAddSubModule,
  onDeleteModule,
  onAddAction,
  onBulkActions,
  onToggleActionStatus,
  onEditAction,
  onDeleteAction,
}) {
  const isExpanded = forceExpand || !collapsedIds.has(node.id);
  const hasChildren = Array.isArray(node.children) && node.children.length > 0;
  const hasActions = Array.isArray(node.actions) && node.actions.length > 0;
  const isLeaf = !hasChildren;
  const isGroupHeader = hasChildren && !hasActions;

  return (
    <Fragment>
      <tr
        className={`border-b border-base-200/80 transition-colors ${
          isGroupHeader ? "bg-base-200/45" : "hover:bg-base-200/20"
        }`}
      >
        <td className="py-3 px-4 text-center font-mono text-sm text-base-content/55 tabular-nums w-16 align-top">
          {node.sort_order ?? 0}
        </td>

        <td className="py-3 px-4 align-top w-64">
          <div
            className={`flex items-start gap-2 ${
              depth > 0 ? "pl-4 border-l border-base-300" : ""
            }`}
          >
            {hasChildren ? (
              <button
                type="button"
                onClick={() => onToggleExpand(node.id)}
                className="mt-0.5 p-0.5 text-base-content/50 hover:text-base-content cursor-pointer shrink-0"
                aria-label={isExpanded ? "Collapse" : "Expand"}
              >
                {isExpanded ? (
                  <ChevronDown className="w-4 h-4" />
                ) : (
                  <ChevronRight className="w-4 h-4" />
                )}
              </button>
            ) : (
              <span className="w-4 shrink-0" />
            )}

            <div className="min-w-0">
              <div
                className={`text-[0.9375rem] ${
                  isGroupHeader ? "font-semibold text-base-content" : "font-medium text-base-content"
                }`}
              >
                {node.name}
              </div>
              <div className="mt-1">
                <CopyCodeBadge code={node.code} size="xs" />
              </div>
            </div>
          </div>
        </td>

        <td className="py-3 px-4 align-top">
          {isGroupHeader ? (
            <div className="flex items-center gap-3 text-sm text-base-content/60">
              <span>{node.children.length} sub-modules</span>
              <button
                type="button"
                onClick={() => onAddSubModule(node)}
                className="text-primary hover:underline font-medium cursor-pointer"
              >
                + Add sub-module
              </button>
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-1.5">
              {(node.actions || []).map((act) => {
                const code = act.action_code || act.code;
                const name = act.action_name || act.name;
                return (
                  <span
                    key={act.id}
                    className={`group inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-[0.8125rem] sm:text-sm ${
                      act.is_active
                        ? "bg-base-100 border-base-300 text-base-content"
                        : "bg-base-200/60 border-base-300/60 text-base-content/45 line-through"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => onToggleActionStatus(act)}
                      title={act.is_active ? "Active (click to disable)" : "Inactive (click to enable)"}
                      className={`w-2 h-2 rounded-full cursor-pointer ${
                        act.is_active ? "bg-emerald-500" : "bg-base-content/30"
                      }`}
                    />
                    <span className="font-medium">{name}</span>
                    <span className="font-mono text-xs text-base-content/50">{code}</span>
                    <button
                      type="button"
                      onClick={() => onEditAction(act, node)}
                      className="text-base-content/40 hover:text-primary cursor-pointer"
                      title="Edit action"
                    >
                      <Edit2 className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteAction(act)}
                      className="text-base-content/40 hover:text-rose-500 cursor-pointer"
                      title="Delete action"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </span>
                );
              })}

              {isLeaf && (
                <div className="inline-flex items-center gap-2.5 ml-1 text-[0.8125rem] sm:text-sm">
                  <button
                    type="button"
                    onClick={() => onBulkActions(node)}
                    className="font-medium text-primary hover:underline cursor-pointer"
                  >
                    + Batch sync
                  </button>
                  <button
                    type="button"
                    onClick={() => onAddAction(node)}
                    className="font-medium text-base-content/60 hover:text-base-content hover:underline cursor-pointer"
                  >
                    + Action
                  </button>
                </div>
              )}
            </div>
          )}
        </td>

        <td className="py-2.5 px-4 align-top whitespace-nowrap w-24">
          <input
            type="checkbox"
            checked={Boolean(node.is_active)}
            onChange={() => onToggleModuleStatus(node)}
            className="toggle toggle-success toggle-xs"
            title={node.is_active ? "Active module" : "Inactive module"}
          />
        </td>

        <td className="py-2.5 px-4 sm:px-5 align-top text-right whitespace-nowrap w-28">
          <div className="inline-flex items-center gap-1">
            {!hasActions && (
              <button
                type="button"
                onClick={() => onAddSubModule(node)}
                className="p-1.5 rounded-md text-base-content/50 hover:text-primary hover:bg-base-200 cursor-pointer"
                title="Add child module"
              >
                <FolderPlus className="w-3.5 h-3.5" />
              </button>
            )}
            <button
              type="button"
              onClick={() => onEditModule(node)}
              className="p-1.5 rounded-md text-base-content/50 hover:text-primary hover:bg-base-200 cursor-pointer"
              title="Edit module"
            >
              <Edit2 className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onDeleteModule(node)}
              className="p-1.5 rounded-md text-base-content/50 hover:text-rose-500 hover:bg-rose-500/10 cursor-pointer"
              title="Delete module"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </td>
      </tr>

      {hasChildren &&
        isExpanded &&
        node.children.map((child) => (
          <CatalogTableRows
            key={child.id}
            node={child}
            depth={isGroupHeader ? depth : depth + 1}
            collapsedIds={collapsedIds}
            forceExpand={forceExpand}
            onToggleExpand={onToggleExpand}
            onToggleModuleStatus={onToggleModuleStatus}
            onEditModule={onEditModule}
            onAddSubModule={onAddSubModule}
            onDeleteModule={onDeleteModule}
            onAddAction={onAddAction}
            onBulkActions={onBulkActions}
            onToggleActionStatus={onToggleActionStatus}
            onEditAction={onEditAction}
            onDeleteAction={onDeleteAction}
          />
        ))}
    </Fragment>
  );
}

export default function ModulesActionsCatalogTab() {
  const [groupListQuery, setGroupListQuery] = useState("");
  const [selectedGroupId, setSelectedGroupId] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [collapsedIds, setCollapsedIds] = useState(() => new Set());

  const [moduleModal, setModuleModal] = useState({ open: false, mode: "add", data: null });
  const [actionModal, setActionModal] = useState({ open: false, mode: "add", data: null });
  const [bulkActionsTarget, setBulkActionsTarget] = useState(null);
  const [confirmState, setConfirmState] = useState({ open: false, type: null, item: null });

  const treeParams = useMemo(() => {
    const p = { include_actions: "true" };
    if (statusFilter !== "") p.is_active = statusFilter;
    return p;
  }, [statusFilter]);

  const { data: treeResp, isLoading } = useModuleTree(treeParams);
  const { data: allModulesResp } = useAllModules({});
  const { data: moduleStatsResp } = useModuleStats();
  const { data: actionStatsResp } = useModuleActionStats();

  const rawTree = useMemo(() => extractList(treeResp, ["tree", "modules"]), [treeResp]);
  const allModules = useMemo(() => extractList(allModulesResp, ["modules"]), [allModulesResp]);
  const moduleStats = useMemo(() => extractPayload(moduleStatsResp) || {}, [moduleStatsResp]);
  const actionStats = useMemo(() => extractPayload(actionStatsResp) || {}, [actionStatsResp]);

  const groupRailItems = useMemo(() => {
    const q = groupListQuery.trim().toLowerCase();
    const base = [
      { id: "all", label: "All modules", meta: rawTree.length },
      ...rawTree.map((root) => ({
        id: String(root.id),
        label: root.name,
        meta: root.children?.length || root.actions?.length || 0,
      })),
    ];
    if (!q) return base;
    return base.filter((it) => it.label.toLowerCase().includes(q));
  }, [rawTree, groupListQuery]);

  const effectiveGroupId = useMemo(() => {
    if (selectedGroupId === "all") return "all";
    if (rawTree.some((r) => String(r.id) === String(selectedGroupId))) return selectedGroupId;
    return "all";
  }, [rawTree, selectedGroupId]);

  const scopedTree = useMemo(() => {
    if (effectiveGroupId === "all") return rawTree;
    return rawTree.filter((r) => String(r.id) === String(effectiveGroupId));
  }, [rawTree, effectiveGroupId]);

  const filteredTree = useMemo(
    () => filterPermissionTree(scopedTree, searchQuery, "all"),
    [scopedTree, searchQuery]
  );

  const parentModuleOptions = useMemo(
    () =>
      allModules
        .filter(
          (m) =>
            Number(m.actions_count || 0) === 0 && Number(m.id) !== Number(moduleModal.data?.id)
        )
        .map((m) => ({
          value: String(m.id),
          label: m.name,
          badge: m.code,
        })),
    [allModules, moduleModal.data?.id]
  );

  const leafModuleOptions = useMemo(
    () =>
      allModules
        .filter((m) => Number(m.children_count || 0) === 0)
        .map((m) => ({
          value: String(m.id),
          label: m.name,
          badge: m.code,
        })),
    [allModules]
  );

  const seedMutation = useSeedDefaultModules();
  const createModuleMutation = useCreateModule();
  const updateModuleMutation = useUpdateModule();
  const toggleModuleStatusMutation = useUpdateModuleStatus();
  const deleteModuleMutation = useDeleteModule();
  const createActionMutation = useCreateModuleAction();
  const bulkActionsMutation = useBulkUpsertModuleActions();
  const updateActionMutation = useUpdateModuleAction();
  const toggleActionStatusMutation = useUpdateModuleActionStatus();
  const deleteActionMutation = useDeleteModuleAction();

  const handleToggleExpand = (id) => {
    setCollapsedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleModuleSubmit = async (formData) => {
    try {
      if (moduleModal.mode === "edit" && moduleModal.data?.id) {
        await updateModuleMutation.mutateAsync({ id: moduleModal.data.id, data: formData });
        toast.success(`Module "${formData.name}" updated.`);
      } else {
        await createModuleMutation.mutateAsync(formData);
        toast.success(`Module "${formData.name}" created.`);
      }
      setModuleModal({ open: false, mode: "add", data: null });
    } catch (err) {
      toast.error(extractError(err, "Failed to save module."));
    }
  };

  const handleToggleModuleStatus = async (node) => {
    try {
      await toggleModuleStatusMutation.mutateAsync({ id: node.id, isActive: !node.is_active });
      toast.success(`Module "${node.name}" ${!node.is_active ? "activated" : "deactivated"}.`);
    } catch (err) {
      toast.error(extractError(err, "Failed to toggle module status."));
    }
  };

  const handleActionSubmit = async (formData) => {
    try {
      if (actionModal.mode === "edit" && actionModal.data?.id) {
        await updateActionMutation.mutateAsync({ id: actionModal.data.id, data: formData });
        toast.success(`Action "${formData.action_code}" updated.`);
      } else {
        await createActionMutation.mutateAsync(formData);
        toast.success(`Action "${formData.action_code}" created.`);
      }
      setActionModal({ open: false, mode: "add", data: null });
    } catch (err) {
      toast.error(extractError(err, "Failed to save module action."));
    }
  };

  const handleBulkActionsSubmit = async (payload) => {
    try {
      const res = await bulkActionsMutation.mutateAsync(payload);
      const data = extractPayload(res);
      toast.success(`Synced ${data?.count ?? payload.actions.length} action(s) on module.`);
      setBulkActionsTarget(null);
    } catch (err) {
      toast.error(extractError(err, "Failed to sync module actions."));
    }
  };

  const handleToggleActionStatus = async (act) => {
    try {
      await toggleActionStatusMutation.mutateAsync({ id: act.id, isActive: !act.is_active });
      toast.success(
        `Action "${act.action_code || act.code}" ${!act.is_active ? "activated" : "deactivated"}.`
      );
    } catch (err) {
      toast.error(extractError(err, "Failed to toggle action status."));
    }
  };

  const handleConfirmAction = async () => {
    const { type, item } = confirmState;
    try {
      if (type === "seed") {
        await seedMutation.mutateAsync();
        toast.success("Default ERP modules and actions synced cleanly.");
      } else if (type === "delete-module" && item?.id) {
        await deleteModuleMutation.mutateAsync(item.id);
        toast.success(`Module "${item.name}" deleted.`);
      } else if (type === "delete-action" && item?.id) {
        await deleteActionMutation.mutateAsync(item.id);
        toast.success(`Action "${item.action_code || item.code}" deleted.`);
      }
      setConfirmState({ open: false, type: null, item: null });
    } catch (err) {
      toast.error(extractError(err, "Action could not be completed."));
    }
  };

  const expandAll = () => setCollapsedIds(new Set());
  const collapseAll = () => {
    const ids = new Set();
    const walk = (nodes) => {
      for (const n of nodes || []) {
        ids.add(n.id);
        if (n.children) walk(n.children);
      }
    };
    walk(scopedTree);
    setCollapsedIds(ids);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[260px_minmax(0,1fr)] divide-y lg:divide-y-0 divide-base-300">
      {/* Left Module Group Category Rail with Sliding Arrow Pointer */}
      <SlidingVerticalRail
        items={groupRailItems}
        activeId={effectiveGroupId}
        onSelect={setSelectedGroupId}
        isLoading={isLoading}
        emptyText="No module groups."
        ariaLabel="Module groups directory"
        header={
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-base-content/45" />
            <input
              type="text"
              value={groupListQuery}
              onChange={(e) => setGroupListQuery(e.target.value)}
              placeholder="Filter module groups..."
              className="w-full pl-9 pr-8 py-2 text-sm rounded-lg border border-base-300 bg-base-100 text-base-content placeholder:text-base-content/45 focus:outline-none focus:border-primary"
            />
            {groupListQuery && (
              <button
                type="button"
                onClick={() => setGroupListQuery("")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-base-content/45 hover:text-base-content"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        }
      />

      {/* Right Catalog Table */}
      <section className="min-w-0 flex flex-col">
        <div key={effectiveGroupId} className="pf-panel-slide flex-1 flex flex-col">
          <div className="px-5 py-3.5 border-b border-base-300 flex flex-col xl:flex-row xl:items-center justify-between gap-3 bg-base-100">
            <div className="flex flex-wrap items-center gap-3">
              <div className="relative min-w-[220px]">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-base-content/45" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Filter modules or actions..."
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

              <div className="inline-flex items-center rounded-lg border border-base-300 bg-base-100 p-0.5 text-sm">
                {[
                  { id: "", label: "All" },
                  { id: "true", label: "Active" },
                  { id: "false", label: "Inactive" },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setStatusFilter(opt.id)}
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

              <span className="text-sm text-base-content/60 tabular-nums">
                {moduleStats.active_modules ?? 0}/{moduleStats.total_modules ?? allModules.length} modules ·{" "}
                {actionStats.active_actions ?? moduleStats.active_actions ?? 0} actions
              </span>

              <div className="flex items-center gap-2 text-sm text-base-content/65">
                <button type="button" onClick={expandAll} className="hover:text-primary cursor-pointer">
                  Expand all
                </button>
                <span>·</span>
                <button type="button" onClick={collapseAll} className="hover:text-primary cursor-pointer">
                  Collapse
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setConfirmState({ open: true, type: "seed", item: null })}
              >
                <Database className="w-3.5 h-3.5 mr-1.5" />
                Seed defaults
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setActionModal({ open: true, mode: "add", data: null })}
              >
                <KeyRound className="w-3.5 h-3.5 mr-1.5" />
                Add action
              </Button>
              <Button
                type="button"
                variant="clip-six"
                size="sm"
                onClick={() =>
                  setModuleModal({
                    open: true,
                    mode: "add",
                    data:
                      effectiveGroupId !== "all"
                        ? { defaultParentId: Number(effectiveGroupId) }
                        : null,
                  })
                }
              >
                <Plus className="w-3.5 h-3.5 mr-1.5" />
                New module
              </Button>
            </div>
          </div>

          <div className="overflow-x-auto flex-1">
            {isLoading ? (
              <div className="p-8 space-y-2.5">
                {[...Array(6)].map((_, i) => (
                  <div key={i} className="h-10 rounded-lg bg-base-200/70 animate-pulse" />
                ))}
              </div>
            ) : filteredTree.length === 0 ? (
              <div className="p-12 text-center space-y-3">
                <p className="text-sm sm:text-base font-medium text-base-content">No modules registered yet.</p>
                <Button
                  type="button"
                  variant="clip-six"
                  size="sm"
                  onClick={() => setConfirmState({ open: true, type: "seed", item: null })}
                >
                  Seed default catalog
                </Button>
              </div>
            ) : (
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-base-300 bg-base-200/35 text-[0.8125rem] sm:text-sm font-semibold text-base-content/70">
                    <th className="py-3 px-4 text-center w-16">Order</th>
                    <th className="py-3 px-4 w-64">Module</th>
                    <th className="py-3 px-4">Registered capabilities</th>
                    <th className="py-3 px-4 w-24">Active</th>
                    <th className="py-3 px-4 sm:px-5 text-right w-28">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredTree.map((node) => (
                    <CatalogTableRows
                      key={node.id}
                      node={node}
                      collapsedIds={collapsedIds}
                      forceExpand={Boolean(searchQuery.trim() || effectiveGroupId !== "all")}
                      onToggleExpand={handleToggleExpand}
                      onToggleModuleStatus={handleToggleModuleStatus}
                      onEditModule={(m) => setModuleModal({ open: true, mode: "edit", data: m })}
                      onAddSubModule={(parent) =>
                        setModuleModal({ open: true, mode: "add", data: { defaultParentId: parent.id } })
                      }
                      onDeleteModule={(m) =>
                        setConfirmState({ open: true, type: "delete-module", item: m })
                      }
                      onAddAction={(leaf) =>
                        setActionModal({ open: true, mode: "add", data: { defaultModuleId: leaf.id } })
                      }
                      onBulkActions={(leaf) => setBulkActionsTarget(leaf)}
                      onToggleActionStatus={handleToggleActionStatus}
                      onEditAction={(act, leaf) =>
                        setActionModal({
                          open: true,
                          mode: "edit",
                          data: { ...act, module_id: act.module_id || leaf.id },
                        })
                      }
                      onDeleteAction={(act) =>
                        setConfirmState({ open: true, type: "delete-action", item: act })
                      }
                    />
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </section>

      <ModuleFormModal
        isOpen={moduleModal.open}
        onClose={() => setModuleModal({ open: false, mode: "add", data: null })}
        mode={moduleModal.mode}
        initialData={moduleModal.data}
        parentOptions={parentModuleOptions}
        onSubmit={handleModuleSubmit}
        isSaving={createModuleMutation.isPending || updateModuleMutation.isPending}
      />

      <ActionFormModal
        isOpen={actionModal.open}
        onClose={() => setActionModal({ open: false, mode: "add", data: null })}
        mode={actionModal.mode}
        initialData={actionModal.data}
        moduleOptions={leafModuleOptions}
        onSubmit={handleActionSubmit}
        isSaving={createActionMutation.isPending || updateActionMutation.isPending}
      />

      <BulkActionsModal
        isOpen={Boolean(bulkActionsTarget)}
        onClose={() => setBulkActionsTarget(null)}
        targetModule={bulkActionsTarget}
        onSubmit={handleBulkActionsSubmit}
        isSaving={bulkActionsMutation.isPending}
      />

      <ConfirmPermissionActionModal
        isOpen={confirmState.open}
        onClose={() => setConfirmState({ open: false, type: null, item: null })}
        title={
          confirmState.type === "seed"
            ? "Seed default ERP catalog"
            : confirmState.type === "delete-module"
              ? `Delete module "${confirmState.item?.name}"`
              : `Delete action "${confirmState.item?.action_code || confirmState.item?.code}"`
        }
        description={
          confirmState.type === "seed"
            ? "Insert standard Pooja Fashion ERP module groups, leaf screens, and permission actions without overwriting existing customizations."
            : confirmState.type === "delete-module"
              ? "Delete this module permanently? Modules containing sub-modules or actions cannot be deleted."
              : "Delete this action permanently? Actions currently referenced by role or user overrides cannot be deleted."
        }
        confirmLabel={confirmState.type === "seed" ? "Seed catalog" : "Delete"}
        tone={confirmState.type === "seed" ? "primary" : "danger"}
        onConfirm={handleConfirmAction}
        isProcessing={
          seedMutation.isPending || deleteModuleMutation.isPending || deleteActionMutation.isPending
        }
      />
    </div>
  );
}
