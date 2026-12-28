import { useEffect, useState } from "react";
import {
  X,
  FolderPlus,
  Layers,
  CheckCircle2,
  AlertCircle,
  Copy,
  Sparkles,
  Trash2,
  KeyRound,
  Plus,
  AlertTriangle,
  ShieldCheck,
} from "lucide-react";
import { Button } from "../../../common/components/ui/buttons/index.js";
import DropdownSelect from "../../../common/components/ui/select/DropdownSelect.jsx";
import { useModalAnimation } from "../../../common/hooks/useModalAnimation.js";
import { checkModuleCode } from "../services/permissionService.js";
import {
  ACTION_TEMPLATES,
  ROLE_PRESET_OPTIONS,
  getRoleDisplayCode,
  getRoleDisplayName,
  normalizePermissionCode,
} from "../utils/permissionHelper.js";

function ModuleFormBody({
  mode,
  initialData,
  parentOptions,
  onSubmit,
  onClose,
  isSaving,
}) {
  const isEdit = mode === "edit" && Boolean(initialData);
  const [name, setName] = useState(isEdit ? initialData.name || "" : "");
  const [code, setCode] = useState(isEdit ? initialData.code || "" : "");
  const [description, setDescription] = useState(isEdit ? initialData.description || "" : "");
  const [parentId, setParentId] = useState(
    isEdit
      ? initialData.parent_id
        ? String(initialData.parent_id)
        : ""
      : initialData?.defaultParentId
        ? String(initialData.defaultParentId)
        : ""
  );
  const [sortOrder, setSortOrder] = useState(isEdit ? String(initialData.sort_order ?? 100) : "100");
  const [isActive, setIsActive] = useState(isEdit ? Boolean(initialData.is_active ?? true) : true);
  const [codeStatus, setCodeStatus] = useState({ available: null, checkedCode: "" });
  const [error, setError] = useState("");

  useEffect(() => {
    const normalized = normalizePermissionCode(code);
    if (!normalized || normalized.length < 2) return;

    let cancelled = false;
    const timer = setTimeout(async () => {
      try {
        const resp = await checkModuleCode({
          code: normalized,
          exclude_id: isEdit ? initialData?.id : undefined,
        });
        const payload = resp?.data || resp;
        if (!cancelled) {
          setCodeStatus({
            available: Boolean(payload?.available),
            checkedCode: normalized,
          });
        }
      } catch {
        if (!cancelled) setCodeStatus({ available: null, checkedCode: normalized });
      }
    }, 350);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [code, isEdit, initialData?.id]);

  const normalizedCurrentCode = normalizePermissionCode(code);
  const effectiveCodeAvailable =
    normalizedCurrentCode.length >= 2 && codeStatus.checkedCode === normalizedCurrentCode
      ? codeStatus.available
      : null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    const cleanName = name.trim();
    const cleanCode = normalizePermissionCode(code || cleanName);
    if (!cleanName) {
      setError("Module name is required.");
      return;
    }
    if (!cleanCode) {
      setError("Module code is required.");
      return;
    }
    if (effectiveCodeAvailable === false) {
      setError(`Module code "${cleanCode}" is already in use.`);
      return;
    }
    setError("");
    await onSubmit?.({
      name: cleanName,
      code: cleanCode,
      description: description.trim() || null,
      parent_id: parentId ? Number(parentId) : null,
      sort_order: Number.isFinite(Number(sortOrder)) ? Number(sortOrder) : 0,
      is_active: Boolean(isActive),
    });
  };

  return (
    <form onSubmit={handleSubmit} className="p-6 space-y-4">
      {error && (
        <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-600 dark:text-rose-400 text-xs font-medium flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-semibold text-base-content/70 mb-1">
            Module Name <span className="text-rose-500">*</span>
          </label>
          <input
            type="text"
            value={name}
            onChange={(e) => {
              const val = e.target.value;
              setName(val);
              if (mode === "add" && !initialData?.lockCode) {
                setCode(normalizePermissionCode(val));
              }
            }}
            placeholder="e.g. Sales Returns"
            className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-base-300 bg-base-100 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-base-content/70 mb-1">
            Module Code <span className="text-rose-500">*</span>
          </label>
          <div className="relative">
            <input
              type="text"
              value={code}
              onChange={(e) => setCode(normalizePermissionCode(e.target.value))}
              placeholder="SALES_RETURNS"
              className="w-full px-3.5 py-2.5 pr-9 text-sm font-mono uppercase rounded-xl border border-base-300 bg-base-100 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
            />
            {effectiveCodeAvailable === true && (
              <CheckCircle2 className="w-4 h-4 text-emerald-500 absolute right-3 top-1/2 -translate-y-1/2" />
            )}
            {effectiveCodeAvailable === false && (
              <AlertCircle className="w-4 h-4 text-rose-500 absolute right-3 top-1/2 -translate-y-1/2" />
            )}
          </div>
          {effectiveCodeAvailable === false && (
            <p className="text-[11px] text-rose-500 mt-1">Code already exists</p>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <DropdownSelect
          label="Parent Group"
          value={parentId}
          onChange={(e) => setParentId(e.target.value)}
          options={[{ value: "", label: "Root (Top-level group)" }, ...parentOptions]}
          placeholder="Select parent module"
        />

        <div>
          <label className="block text-xs font-semibold text-base-content/70 mb-1">
            Sort Order
          </label>
          <input
            type="number"
            min={0}
            value={sortOrder}
            onChange={(e) => setSortOrder(e.target.value)}
            className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-base-300 bg-base-100 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
          />
        </div>
      </div>

      <div>
        <label className="block text-xs font-semibold text-base-content/70 mb-1">
          Description
        </label>
        <textarea
          rows={2}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Brief module purpose..."
          className="w-full px-3.5 py-2 text-sm rounded-xl border border-base-300 bg-base-100 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
        />
      </div>

      <label className="flex items-center justify-between p-3 rounded-2xl bg-base-200/50 border border-base-300 cursor-pointer">
        <div>
          <span className="text-xs font-bold text-base-content block">Active Module</span>
          <span className="text-[11px] text-base-content/60">
            Inactive modules are hidden from active permission assignment matrices
          </span>
        </div>
        <input
          type="checkbox"
          checked={isActive}
          onChange={(e) => setIsActive(e.target.checked)}
          className="toggle toggle-success toggle-sm"
        />
      </label>

      <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-base-200">
        <Button type="button" variant="outline" size="md" onClick={onClose} disabled={isSaving}>
          Cancel
        </Button>
        <Button type="submit" variant="clip-six" size="md" disabled={isSaving}>
          {isSaving ? "Saving..." : mode === "edit" ? "Update Module" : "Create Module"}
        </Button>
      </div>
    </form>
  );
}

/**
 * Create / Edit System Module Modal
 */
export function ModuleFormModal({
  isOpen = false,
  onClose,
  mode = "add",
  initialData = null,
  parentOptions = [],
  onSubmit,
  isSaving = false,
}) {
  const { isRendered, handleClose, backdropClasses, cardClasses } = useModalAnimation(isOpen, onClose);
  if (!isRendered) return null;

  return (
    <div className={backdropClasses} onClick={handleClose} role="dialog" aria-modal="true">
      <div
        className={`relative w-full max-w-lg bg-base-100 rounded-3xl shadow-2xl border border-base-300 overflow-hidden ${cardClasses}`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-base-200">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary">
              <FolderPlus className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-base-content">
                {mode === "edit" ? "Edit System Module" : "New System Module"}
              </h3>
              <p className="text-xs text-base-content/60">
                Configure module metadata, hierarchy parent, and active availability
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="p-1.5 rounded-xl hover:bg-base-200 text-base-content/50 hover:text-base-content transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <ModuleFormBody
          key={`${mode}-${initialData?.id ?? initialData?.defaultParentId ?? "new"}-${isOpen}`}
          mode={mode}
          initialData={initialData}
          parentOptions={parentOptions}
          onSubmit={onSubmit}
          onClose={handleClose}
          isSaving={isSaving}
        />
      </div>
    </div>
  );
}

function ActionFormBody({
  mode,
  initialData,
  moduleOptions,
  onSubmit,
  onClose,
  isSaving,
}) {
  const isEdit = mode === "edit" && Boolean(initialData);
  const [moduleId, setModuleId] = useState(
    isEdit
      ? String(initialData.module_id || "")
      : initialData?.defaultModuleId
        ? String(initialData.defaultModuleId)
        : ""
  );
  const [actionCode, setActionCode] = useState(
    isEdit ? initialData.action_code || initialData.code || "" : "VIEW"
  );
  const [actionName, setActionName] = useState(
    isEdit ? initialData.action_name || initialData.name || "" : "View"
  );
  const [description, setDescription] = useState(
    isEdit ? initialData.description || "" : "View records and details"
  );
  const [isActive, setIsActive] = useState(isEdit ? Boolean(initialData.is_active ?? true) : true);
  const [error, setError] = useState("");

  const handleApplyTemplate = (tpl) => {
    setActionCode(tpl.action_code);
    setActionName(tpl.action_name);
    setDescription(tpl.description);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!moduleId) {
      setError("Please select a leaf module.");
      return;
    }
    const cleanCode = normalizePermissionCode(actionCode);
    const cleanName = actionName.trim();
    if (!cleanCode || !cleanName) {
      setError("Action code and action name are required.");
      return;
    }
    setError("");
    await onSubmit?.({
      module_id: Number(moduleId),
      action_code: cleanCode,
      action_name: cleanName,
      description: description.trim() || null,
      is_active: Boolean(isActive),
    });
  };

  return (
    <form onSubmit={handleSubmit} className="p-6 space-y-4">
      {error && (
        <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-600 dark:text-rose-400 text-xs font-medium flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {mode === "add" && (
        <div>
          <span className="block text-[11px] font-bold uppercase tracking-wider text-base-content/50 mb-1.5">
            Quick Templates
          </span>
          <div className="flex flex-wrap gap-1.5">
            {ACTION_TEMPLATES.map((tpl) => {
              const selected = actionCode === tpl.action_code;
              return (
                <button
                  key={tpl.action_code}
                  type="button"
                  onClick={() => handleApplyTemplate(tpl)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-mono font-bold border transition-all ${
                    selected
                      ? "bg-primary text-primary-content border-primary"
                      : "bg-base-200/70 text-base-content/75 border-base-300 hover:border-primary/40"
                  }`}
                >
                  {tpl.action_code}
                </button>
              );
            })}
          </div>
        </div>
      )}

      <DropdownSelect
        label="Target Leaf Module"
        required
        value={moduleId}
        onChange={(e) => setModuleId(e.target.value)}
        options={moduleOptions}
        placeholder="Select leaf module"
        disabled={mode === "edit" && Boolean(initialData?.lockModule)}
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-semibold text-base-content/70 mb-1">
            Action Code <span className="text-rose-500">*</span>
          </label>
          <input
            type="text"
            value={actionCode}
            onChange={(e) => setActionCode(normalizePermissionCode(e.target.value))}
            placeholder="VIEW"
            className="w-full px-3.5 py-2.5 text-sm font-mono uppercase rounded-xl border border-base-300 bg-base-100 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-base-content/70 mb-1">
            Action Name <span className="text-rose-500">*</span>
          </label>
          <input
            type="text"
            value={actionName}
            onChange={(e) => setActionName(e.target.value)}
            placeholder="View"
            className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-base-300 bg-base-100 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
          />
        </div>
      </div>

      <div>
        <label className="block text-xs font-semibold text-base-content/70 mb-1">
          Description
        </label>
        <input
          type="text"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Optional description of what this action authorizes..."
          className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-base-300 bg-base-100 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
        />
      </div>

      <label className="flex items-center justify-between p-3 rounded-2xl bg-base-200/50 border border-base-300 cursor-pointer">
        <span className="text-xs font-bold text-base-content">Active Action</span>
        <input
          type="checkbox"
          checked={isActive}
          onChange={(e) => setIsActive(e.target.checked)}
          className="toggle toggle-success toggle-sm"
        />
      </label>

      <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-base-200">
        <Button type="button" variant="outline" size="md" onClick={onClose} disabled={isSaving}>
          Cancel
        </Button>
        <Button type="submit" variant="clip-six" size="md" disabled={isSaving}>
          {isSaving ? "Saving..." : mode === "edit" ? "Update Action" : "Create Action"}
        </Button>
      </div>
    </form>
  );
}

/**
 * Single Create / Edit Module Action Modal
 */
export function ActionFormModal({
  isOpen = false,
  onClose,
  mode = "add",
  initialData = null,
  moduleOptions = [],
  onSubmit,
  isSaving = false,
}) {
  const { isRendered, handleClose, backdropClasses, cardClasses } = useModalAnimation(isOpen, onClose);
  if (!isRendered) return null;

  return (
    <div className={backdropClasses} onClick={handleClose} role="dialog" aria-modal="true">
      <div
        className={`relative w-full max-w-lg bg-base-100 rounded-3xl shadow-2xl border border-base-300 overflow-hidden ${cardClasses}`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-base-200">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-600">
              <KeyRound className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-base-content">
                {mode === "edit" ? "Edit Module Action" : "Add Module Action"}
              </h3>
              <p className="text-xs text-base-content/60">
                Actions can only be registered on leaf modules without sub-modules
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="p-1.5 rounded-xl hover:bg-base-200 text-base-content/50 hover:text-base-content transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <ActionFormBody
          key={`${mode}-${initialData?.id ?? initialData?.defaultModuleId ?? "new"}-${isOpen}`}
          mode={mode}
          initialData={initialData}
          moduleOptions={moduleOptions}
          onSubmit={onSubmit}
          onClose={handleClose}
          isSaving={isSaving}
        />
      </div>
    </div>
  );
}

function BulkActionsBody({ targetModule, onSubmit, onClose, isSaving }) {
  const existingCodes = (targetModule?.actions || []).map((a) =>
    String(a.action_code || a.code).toUpperCase()
  );
  const [selectedCodes, setSelectedCodes] = useState(
    existingCodes.length > 0 ? existingCodes : ["VIEW", "CREATE", "EDIT", "DELETE"]
  );

  const toggleCode = (code) => {
    setSelectedCodes((prev) =>
      prev.includes(code) ? prev.filter((c) => c !== code) : [...prev, code]
    );
  };

  const handleSave = async () => {
    if (selectedCodes.length === 0) return;
    const actions = ACTION_TEMPLATES.filter((t) => selectedCodes.includes(t.action_code)).map((t) => ({
      action_code: t.action_code,
      action_name: t.action_name,
      description: t.description,
      is_active: true,
    }));
    await onSubmit?.({
      module_id: targetModule.id,
      actions,
    });
  };

  return (
    <div className="p-6 space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-80 overflow-y-auto pr-1">
        {ACTION_TEMPLATES.map((tpl) => {
          const checked = selectedCodes.includes(tpl.action_code);
          return (
            <button
              key={tpl.action_code}
              type="button"
              onClick={() => toggleCode(tpl.action_code)}
              className={`flex items-start gap-3 p-3 rounded-2xl border text-left transition-all cursor-pointer ${
                checked
                  ? "bg-primary/10 border-primary/40 shadow-2xs"
                  : "bg-base-100 border-base-300 hover:border-base-content/30"
              }`}
            >
              <input
                type="checkbox"
                checked={checked}
                readOnly
                className="checkbox checkbox-primary checkbox-xs mt-0.5 pointer-events-none"
              />
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-bold text-base-content">{tpl.action_name}</span>
                  <code className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-base-200 text-base-content/75">
                    {tpl.action_code}
                  </code>
                </div>
                <p className="text-[11px] text-base-content/55 mt-0.5 line-clamp-1">
                  {tpl.description}
                </p>
              </div>
            </button>
          );
        })}
      </div>

      <div className="flex items-center justify-between pt-3 border-t border-base-200">
        <span className="text-xs text-base-content/60 font-medium">
          {selectedCodes.length} action template{selectedCodes.length === 1 ? "" : "s"} selected
        </span>
        <div className="flex items-center gap-2">
          <Button type="button" variant="outline" size="md" onClick={onClose} disabled={isSaving}>
            Cancel
          </Button>
          <Button
            type="button"
            variant="clip-six"
            size="md"
            onClick={handleSave}
            disabled={isSaving || selectedCodes.length === 0}
          >
            <Plus className="w-4 h-4 mr-1" />
            {isSaving ? "Syncing..." : "Apply Selected Actions"}
          </Button>
        </div>
      </div>
    </div>
  );
}

/**
 * Bulk Upsert Actions on a Leaf Module Modal
 */
export function BulkActionsModal({
  isOpen = false,
  onClose,
  targetModule = null,
  onSubmit,
  isSaving = false,
}) {
  const { isRendered, handleClose, backdropClasses, cardClasses } = useModalAnimation(
    isOpen && Boolean(targetModule),
    onClose
  );
  if (!isRendered || !targetModule) return null;

  return (
    <div className={backdropClasses} onClick={handleClose} role="dialog" aria-modal="true">
      <div
        className={`relative w-full max-w-xl bg-base-100 rounded-3xl shadow-2xl border border-base-300 overflow-hidden ${cardClasses}`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-base-200">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary">
              <Layers className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-base-content">
                Batch Actions — {targetModule.name}
              </h3>
              <p className="text-xs text-base-content/60">
                Select standard permissions to register on{" "}
                <code className="font-mono font-bold text-primary">{targetModule.code}</code>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="p-1.5 rounded-xl hover:bg-base-200 text-base-content/50"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <BulkActionsBody
          key={`${targetModule.id}-${isOpen}`}
          targetModule={targetModule}
          onSubmit={onSubmit}
          onClose={handleClose}
          isSaving={isSaving}
        />
      </div>
    </div>
  );
}

function ApplyPresetBody({ targetRole, onSubmit, onClose, isSaving }) {
  const roleCode = getRoleDisplayCode(targetRole);
  const matching = ROLE_PRESET_OPTIONS.find((p) => p.code === roleCode);
  const [selectedPreset, setSelectedPreset] = useState(matching ? matching.code : "CASHIER");

  return (
    <div className="p-6 space-y-4">
      <div className="p-3 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-xs text-amber-700 dark:text-amber-300 flex items-start gap-2">
        <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
        <span>
          Applying a preset replaces this role's current explicit permissions with the curated
          standard set below.
        </span>
      </div>

      <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
        {ROLE_PRESET_OPTIONS.map((preset) => {
          const active = selectedPreset === preset.code;
          return (
            <button
              key={preset.code}
              type="button"
              onClick={() => setSelectedPreset(preset.code)}
              className={`w-full p-3.5 rounded-2xl border text-left transition-all cursor-pointer ${
                active
                  ? "bg-primary/10 border-primary shadow-xs"
                  : "bg-base-100 border-base-300 hover:border-base-content/30"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-bold text-base-content">{preset.label}</span>
                  <code className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-base-200 text-base-content/70">
                    {preset.code}
                  </code>
                </div>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-500/10 text-indigo-600 dark:text-indigo-300 border border-indigo-500/20">
                  {preset.badge}
                </span>
              </div>
              <p className="text-xs text-base-content/60 mt-1">{preset.description}</p>
            </button>
          );
        })}
      </div>

      <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-base-200">
        <Button type="button" variant="outline" size="md" onClick={onClose} disabled={isSaving}>
          Cancel
        </Button>
        <Button
          type="button"
          variant="clip-six"
          size="md"
          onClick={() => onSubmit?.(selectedPreset)}
          disabled={isSaving || !selectedPreset}
        >
          <Sparkles className="w-4 h-4 mr-1.5" />
          {isSaving ? "Applying..." : "Apply Preset"}
        </Button>
      </div>
    </div>
  );
}

/**
 * Apply ERP Role Permission Preset Modal
 */
export function ApplyPresetModal({
  isOpen = false,
  onClose,
  targetRole = null,
  onSubmit,
  isSaving = false,
}) {
  const { isRendered, handleClose, backdropClasses, cardClasses } = useModalAnimation(
    isOpen && Boolean(targetRole),
    onClose
  );
  if (!isRendered || !targetRole) return null;

  return (
    <div className={backdropClasses} onClick={handleClose} role="dialog" aria-modal="true">
      <div
        className={`relative w-full max-w-lg bg-base-100 rounded-3xl shadow-2xl border border-base-300 overflow-hidden ${cardClasses}`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-base-200">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-600">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-base-content">Apply ERP Role Preset</h3>
              <p className="text-xs text-base-content/60">
                Target role:{" "}
                <span className="font-bold text-primary">{getRoleDisplayName(targetRole)}</span>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="p-1.5 rounded-xl hover:bg-base-200 text-base-content/50"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <ApplyPresetBody
          key={`${targetRole.id}-${isOpen}`}
          targetRole={targetRole}
          onSubmit={onSubmit}
          onClose={handleClose}
          isSaving={isSaving}
        />
      </div>
    </div>
  );
}

function CopyRolePermissionsBody({ targetRole, sourceOptions, onSubmit, onClose, isSaving }) {
  const [sourceRoleId, setSourceRoleId] = useState(sourceOptions[0]?.value || "");
  const [overwrite, setOverwrite] = useState(true);

  return (
    <div className="p-6 space-y-4">
      <DropdownSelect
        label="Source Role"
        required
        value={sourceRoleId}
        onChange={(e) => setSourceRoleId(e.target.value)}
        options={sourceOptions}
        placeholder="Select source role to copy from"
      />

      <label className="flex items-center justify-between p-3.5 rounded-2xl bg-base-200/50 border border-base-300 cursor-pointer">
        <div>
          <span className="text-xs font-bold text-base-content block">
            Overwrite existing grants
          </span>
          <span className="text-[11px] text-base-content/60">
            Clear target permissions before copying source entries
          </span>
        </div>
        <input
          type="checkbox"
          checked={overwrite}
          onChange={(e) => setOverwrite(e.target.checked)}
          className="toggle toggle-primary toggle-sm"
        />
      </label>

      <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-base-200">
        <Button type="button" variant="outline" size="md" onClick={onClose} disabled={isSaving}>
          Cancel
        </Button>
        <Button
          type="button"
          variant="clip-six"
          size="md"
          disabled={isSaving || !sourceRoleId}
          onClick={() =>
            onSubmit?.({
              source_role_id: Number(sourceRoleId),
              target_role_id: Number(targetRole.id),
              overwrite,
            })
          }
        >
          <Copy className="w-4 h-4 mr-1.5" />
          {isSaving ? "Copying..." : "Copy Permissions"}
        </Button>
      </div>
    </div>
  );
}

/**
 * Copy Role Permissions From Source Role Modal
 */
export function CopyRolePermissionsModal({
  isOpen = false,
  onClose,
  targetRole = null,
  roles = [],
  onSubmit,
  isSaving = false,
}) {
  const { isRendered, handleClose, backdropClasses, cardClasses } = useModalAnimation(
    isOpen && Boolean(targetRole),
    onClose
  );
  if (!isRendered || !targetRole) return null;

  const sourceOptions = roles
    .filter((r) => Number(r.id) !== Number(targetRole?.id))
    .map((r) => ({
      value: String(r.id),
      label: getRoleDisplayName(r),
      badge: getRoleDisplayCode(r),
      description:
        r.company_name || r.companyName || (r.company_id ? `Company #${r.company_id}` : "Global Role"),
    }));

  return (
    <div className={backdropClasses} onClick={handleClose} role="dialog" aria-modal="true">
      <div
        className={`relative w-full max-w-md bg-base-100 rounded-3xl shadow-2xl border border-base-300 overflow-hidden ${cardClasses}`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-base-200">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-600">
              <Copy className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-base-content">Copy Role Permissions</h3>
              <p className="text-xs text-base-content/60">
                Clone matrix into{" "}
                <span className="font-bold text-primary">{getRoleDisplayName(targetRole)}</span>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="p-1.5 rounded-xl hover:bg-base-200 text-base-content/50"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <CopyRolePermissionsBody
          key={`${targetRole.id}-${isOpen}`}
          targetRole={targetRole}
          sourceOptions={sourceOptions}
          onSubmit={onSubmit}
          onClose={handleClose}
          isSaving={isSaving}
        />
      </div>
    </div>
  );
}

/**
 * Reusable Confirmation Dialog for Delete / Reset Overrides / Seed Catalog
 */
export function ConfirmPermissionActionModal({
  isOpen = false,
  onClose,
  title = "Confirm Action",
  description = "",
  confirmLabel = "Confirm",
  tone = "danger",
  onConfirm,
  isProcessing = false,
}) {
  const { isRendered, handleClose, backdropClasses, cardClasses } = useModalAnimation(isOpen, onClose);
  if (!isRendered) return null;

  const iconWrap =
    tone === "amber"
      ? "bg-amber-500/10 border-amber-500/20 text-amber-600"
      : tone === "primary"
        ? "bg-primary/10 border-primary/20 text-primary"
        : "bg-rose-500/10 border-rose-500/20 text-rose-600";

  return (
    <div className={backdropClasses} onClick={handleClose} role="dialog" aria-modal="true">
      <div
        className={`relative w-full max-w-md bg-base-100 rounded-3xl shadow-2xl border border-base-300 overflow-hidden ${cardClasses}`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-6 space-y-4">
          <div className="flex items-start gap-3.5">
            <div className={`w-11 h-11 rounded-2xl border flex items-center justify-center shrink-0 ${iconWrap}`}>
              {tone === "danger" ? (
                <Trash2 className="w-5 h-5" />
              ) : tone === "amber" ? (
                <Sparkles className="w-5 h-5" />
              ) : (
                <ShieldCheck className="w-5 h-5" />
              )}
            </div>
            <div>
              <h3 className="text-base font-bold text-base-content">{title}</h3>
              <p className="text-xs text-base-content/70 mt-1 leading-relaxed">{description}</p>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-base-200">
            <Button type="button" variant="outline" size="md" onClick={handleClose} disabled={isProcessing}>
              Cancel
            </Button>
            <Button
              type="button"
              variant={tone === "danger" ? "danger" : "clip-six"}
              size="md"
              onClick={onConfirm}
              disabled={isProcessing}
            >
              {isProcessing ? "Processing..." : confirmLabel}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
