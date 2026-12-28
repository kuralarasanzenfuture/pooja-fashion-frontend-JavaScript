/**
 * Permissions & Access Control Helpers, Action Templates, and Tree Utilities
 * Mirrors backend modules/permissions/* (modules, moduleActions, rolePermissions, userPermissions).
 */

export const PROTECTED_ROLE_CODES = Object.freeze(["SUPERADMIN", "ADMIN", "SUPER_ADMIN"]);

export const ACTION_TEMPLATES = Object.freeze([
  { action_code: "VIEW", action_name: "View", description: "View records and details" },
  { action_code: "CREATE", action_name: "Create", description: "Create new records" },
  { action_code: "EDIT", action_name: "Edit", description: "Modify existing records" },
  { action_code: "DELETE", action_name: "Delete", description: "Delete records" },
  { action_code: "POST", action_name: "Post", description: "Finalize or post accounting/stock document" },
  { action_code: "CANCEL", action_name: "Cancel", description: "Cancel submitted document" },
  { action_code: "APPROVE", action_name: "Approve", description: "Approve workflow request" },
  { action_code: "VERIFY", action_name: "Verify", description: "Verify submitted data or documents" },
  { action_code: "PRINT", action_name: "Print", description: "Print receipts, invoices, or labels" },
  { action_code: "EXPORT", action_name: "Export", description: "Export reports or register CSV" },
  { action_code: "HOLD", action_name: "Hold", description: "Hold/park POS cart" },
  { action_code: "OPEN", action_name: "Open", description: "Open register shift session" },
  { action_code: "CLOSE", action_name: "Close", description: "Close register shift session" },
]);

export const ROLE_PRESET_OPTIONS = Object.freeze([
  {
    code: "STORE_MANAGER",
    label: "Store Manager",
    badge: "Full Retail Ops",
    description: "POS, sales, inventory transfers, purchases, HR attendance, and user permissions.",
  },
  {
    code: "CASHIER",
    label: "Cashier",
    badge: "POS Counter",
    description: "POS billing, sessions open/close, invoices, returns, exchanges, and customer receipts.",
  },
  {
    code: "SALES_EXECUTIVE",
    label: "Sales Executive",
    badge: "Showroom Floor",
    description: "POS cart hold/print, product & stock balance lookup, and customer profile handling.",
  },
  {
    code: "STORE_KEEPER",
    label: "Store Keeper",
    badge: "Inventory & GRN",
    description: "Goods receipts, stock transfers, counts, adjustments, and barcode label printing.",
  },
  {
    code: "ACCOUNTANT",
    label: "Accountant",
    badge: "Finance & Payroll",
    description: "Invoices, taxes, supplier/customer ledgers, salary history, and attendance reports.",
  },
]);

export function extractPayload(resp) {
  if (!resp) return null;
  if (resp.data !== undefined && resp.success !== undefined) return resp.data;
  return resp?.data ?? resp;
}

/**
 * Unwrap `/role-permissions/role/:id/tree` and `/user-permissions/user/:id/tree` responses.
 * Backend puts the tree array directly in `resp.data` and metadata `{ role | user, count }` in `resp.meta`.
 */
export function extractPermissionTreeResponse(resp, entityKey = "role") {
  if (!resp) return { tree: [], entity: null };
  if (Array.isArray(resp.data)) {
    return {
      tree: resp.data,
      entity: resp.meta?.[entityKey] || null,
    };
  }
  const payload = extractPayload(resp);
  if (Array.isArray(payload)) {
    return {
      tree: payload,
      entity: resp.meta?.[entityKey] || null,
    };
  }
  return {
    tree: Array.isArray(payload?.tree) ? payload.tree : [],
    entity: payload?.[entityKey] || resp.meta?.[entityKey] || null,
  };
}

/**
 * Unwrap `/permissions/me` and `/user-permissions/user/:id` flat effective access responses.
 */
export function extractEffectivePermissionsResponse(resp) {
  if (!resp) {
    return { user: null, permissions: [], allowed_codes: [], permissions_map: {} };
  }
  if (Array.isArray(resp.data)) {
    return {
      user: resp.meta?.user || null,
      permissions: resp.data,
      allowed_codes: resp.meta?.allowed_codes || [],
      permissions_map: resp.meta?.permissions_map || {},
    };
  }
  const payload = extractPayload(resp) || {};
  return {
    user: payload.user || resp.meta?.user || null,
    permissions: Array.isArray(payload.permissions) ? payload.permissions : [],
    allowed_codes: payload.allowed_codes || resp.meta?.allowed_codes || [],
    permissions_map: payload.permissions_map || resp.meta?.permissions_map || {},
  };
}

export function extractList(resp, candidateKeys = []) {
  if (!resp) return [];
  if (Array.isArray(resp)) return resp;
  const payload = resp.data !== undefined ? resp.data : resp;
  if (Array.isArray(payload)) return payload;
  for (const key of candidateKeys) {
    if (Array.isArray(payload?.[key])) return payload[key];
    if (Array.isArray(resp?.[key])) return resp[key];
  }
  return [];
}

export function extractError(err, fallback = "Operation failed. Please try again.") {
  return (
    err?.response?.data?.message ||
    err?.response?.data?.error ||
    err?.message ||
    fallback
  );
}

export function normalizePermissionCode(val = "") {
  return String(val)
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9_-]/g, "_")
    .replace(/_+/g, "_")
    .replace(/^_|_$/g, "");
}

export function isProtectedRole(role) {
  if (!role) return false;
  const code = String(role.role_code || role.roleCode || "")
    .trim()
    .toUpperCase();
  return Boolean(role.is_system_role ?? role.isSystemRole) || PROTECTED_ROLE_CODES.includes(code);
}

export function getRoleDisplayCode(role) {
  return String(role?.role_code || role?.roleCode || "").toUpperCase();
}

export function getRoleDisplayName(role) {
  return role?.role_name || role?.roleName || getRoleDisplayCode(role) || "Unnamed Role";
}

export function getActionBadgeClasses(actionCode = "") {
  const code = String(actionCode).toUpperCase();
  if (code === "VIEW") {
    return "bg-sky-500/10 text-sky-700 dark:text-sky-300 border-sky-500/20";
  }
  if (code === "CREATE" || code === "OPEN") {
    return "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/20";
  }
  if (code === "EDIT" || code === "HOLD") {
    return "bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 border-indigo-500/20";
  }
  if (code === "DELETE" || code === "CANCEL" || code === "CLOSE") {
    return "bg-rose-500/10 text-rose-700 dark:text-rose-300 border-rose-500/20";
  }
  if (code === "APPROVE" || code === "POST" || code === "VERIFY") {
    return "bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/20";
  }
  if (code === "PRINT" || code === "EXPORT") {
    return "bg-purple-500/10 text-purple-700 dark:text-purple-300 border-purple-500/20";
  }
  return "bg-base-200 text-base-content/75 border-base-300";
}

/**
 * Recursively collect all action IDs belonging to a module node and its children.
 */
export function collectNodeActionIds(node, getActionOverrideFn = null) {
  const ids = [];
  if (Array.isArray(node?.actions)) {
    for (const a of node.actions) {
      const id = Number(a.action_id ?? a.id);
      if (Number.isFinite(id) && id > 0) {
        if (!getActionOverrideFn || getActionOverrideFn(a)) {
          ids.push(id);
        }
      }
    }
  }
  if (Array.isArray(node?.children)) {
    for (const child of node.children) {
      ids.push(...collectNodeActionIds(child, getActionOverrideFn));
    }
  }
  return ids;
}

/**
 * Collect every action row in a permission tree, flattened with module context.
 */
export function collectTreeActions(tree = []) {
  const list = [];
  const walk = (nodes) => {
    for (const node of nodes || []) {
      if (Array.isArray(node.actions)) {
        for (const action of node.actions) {
          list.push({
            ...action,
            action_id: Number(action.action_id ?? action.id),
            module_id: node.id,
            module_name: node.name,
            module_code: node.code,
          });
        }
      }
      if (Array.isArray(node.children) && node.children.length > 0) {
        walk(node.children);
      }
    }
  };
  walk(tree);
  return list;
}

/**
 * Summarize recursive permission tree counts, optionally applying pending staged changes.
 */
export function summarizePermissionTree(tree = [], pendingStateMap = null) {
  let totalActions = 0;
  let allowedActions = 0;
  let overriddenActions = 0;
  let explicitGrants = 0;
  let explicitDenials = 0;

  const walk = (nodes) => {
    for (const node of nodes || []) {
      for (const act of node.actions || []) {
        const aid = Number(act.action_id ?? act.id);
        totalActions += 1;

        if (pendingStateMap && Object.prototype.hasOwnProperty.call(pendingStateMap, aid)) {
          const val = pendingStateMap[aid];
          if (val === true) {
            allowedActions += 1;
            overriddenActions += 1;
            explicitGrants += 1;
          } else if (val === false) {
            overriddenActions += 1;
            explicitDenials += 1;
          } else {
            // null -> inherit role
            if (act.role_allowed ?? act.is_allowed) {
              allowedActions += 1;
            }
          }
        } else {
          if (act.is_allowed) allowedActions += 1;
          if (act.user_override === true) {
            overriddenActions += 1;
            explicitGrants += 1;
          } else if (act.user_override === false) {
            overriddenActions += 1;
            explicitDenials += 1;
          }
        }
      }
      if (Array.isArray(node.children) && node.children.length > 0) {
        walk(node.children);
      }
    }
  };

  walk(tree);
  return {
    totalActions,
    allowedActions,
    deniedActions: Math.max(0, totalActions - allowedActions),
    overriddenActions,
    explicitGrants,
    explicitDenials,
  };
}

/**
 * Filter a module/permission tree recursively by search string and optional action state filter.
 * Keeps parent group nodes whenever their name/code matches OR any child/action matches.
 */
export function filterPermissionTree(tree = [], searchQuery = "", stateFilter = "all", pendingMap = null) {
  const q = searchQuery.trim().toLowerCase();

  const matchesActionState = (act) => {
    if (stateFilter === "all") return true;
    const aid = Number(act.action_id ?? act.id);
    const hasPending = pendingMap && Object.prototype.hasOwnProperty.call(pendingMap, aid);
    const effective = hasPending
      ? pendingMap[aid] === null
        ? Boolean(act.role_allowed)
        : Boolean(pendingMap[aid])
      : Boolean(act.is_allowed);
    const overrideVal = hasPending ? pendingMap[aid] : act.user_override;

    if (stateFilter === "allowed") return effective;
    if (stateFilter === "denied") return !effective;
    if (stateFilter === "overridden") return overrideVal === true || overrideVal === false;
    return true;
  };

  const filterNodes = (nodes) => {
    const out = [];
    for (const node of nodes || []) {
      const nodeMatchesText =
        !q ||
        String(node.name || "").toLowerCase().includes(q) ||
        String(node.code || "").toLowerCase().includes(q) ||
        String(node.description || "").toLowerCase().includes(q);

      const filteredActions = (node.actions || []).filter((act) => {
        if (!matchesActionState(act)) return false;
        if (!q || nodeMatchesText) return true;
        return (
          String(act.action_name || act.name || "").toLowerCase().includes(q) ||
          String(act.action_code || act.code || "").toLowerCase().includes(q) ||
          String(act.description || "").toLowerCase().includes(q)
        );
      });

      const filteredChildren = filterNodes(node.children || []);

      const hasMatchingLeaves = filteredActions.length > 0 || filteredChildren.length > 0;
      const keepEmptyNode = !q && stateFilter === "all";

      if (keepEmptyNode || hasMatchingLeaves || (q && nodeMatchesText && stateFilter === "all")) {
        out.push({
          ...node,
          actions: filteredActions,
          children: filteredChildren,
        });
      }
    }
    return out;
  };

  return filterNodes(tree);
}

/**
 * Flatten module tree into indented list rows for dropdowns / flat tree views.
 */
export function flattenModuleTree(tree = [], depth = 0, parentPath = "") {
  const rows = [];
  for (const node of tree || []) {
    const currentPath = parentPath ? `${parentPath} / ${node.name}` : node.name;
    rows.push({
      ...node,
      depth,
      breadcrumb: currentPath,
      hasChildren: Array.isArray(node.children) && node.children.length > 0,
      hasActions: Array.isArray(node.actions) && node.actions.length > 0,
    });
    if (Array.isArray(node.children) && node.children.length > 0) {
      rows.push(...flattenModuleTree(node.children, depth + 1, currentPath));
    }
  }
  return rows;
}
