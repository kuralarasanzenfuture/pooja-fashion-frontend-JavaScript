import { useMemo, useState } from "react";
import { Search, User, Copy, Check, X } from "lucide-react";
import MasterFilterDropdown from "../../../common/components/ui/dropdown/MasterFilterDropdown.jsx";
import { toast } from "../../../common/components/toast/index.js";
import { useUsers } from "../../users/hooks/useUsers.js";
import { useMyPermissions, useUserPermissionsFlat } from "../hooks/usePermissions.js";
import {
  extractEffectivePermissionsResponse,
  extractList,
} from "../utils/permissionHelper.js";

export default function EffectiveAccessInspectorTab({
  canSelectCompany = false,
  userCompanyId = "",
}) {
  const [scopeMode, setScopeMode] = useState("me");
  const [selectedUserId, setSelectedUserId] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [copiedCode, setCopiedCode] = useState(null);

  const userQueryParams = useMemo(() => {
    const p = { limit: 100 };
    if (!canSelectCompany && userCompanyId) p.companyId = Number(userCompanyId);
    return p;
  }, [canSelectCompany, userCompanyId]);

  const { data: usersResp } = useUsers(userQueryParams, { enabled: scopeMode === "user" });
  const users = useMemo(() => extractList(usersResp, ["users"]), [usersResp]);

  const resolvedUserId = selectedUserId || (users[0]?.id ? String(users[0].id) : "");

  const myQuery = useMyPermissions({}, { enabled: scopeMode === "me" });
  const targetQuery = useUserPermissionsFlat(
    resolvedUserId,
    {},
    { enabled: scopeMode === "user" && Boolean(resolvedUserId) }
  );

  const activeQuery = scopeMode === "me" ? myQuery : targetQuery;
  const payload = useMemo(
    () => extractEffectivePermissionsResponse(activeQuery.data),
    [activeQuery.data]
  );
  const targetUser = payload.user;
  const allowedCodes = payload.allowed_codes;
  const permissionsMap = payload.permissions_map;

  const filteredModules = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return Object.entries(permissionsMap)
      .map(([moduleCode, actionsObj]) => {
        const actions = Object.entries(actionsObj || {});
        const allowedCount = actions.filter(([, ok]) => Boolean(ok)).length;
        return {
          moduleCode,
          actions,
          allowedCount,
        };
      })
      .filter(({ moduleCode, actions }) => {
        if (!q) return true;
        if (moduleCode.toLowerCase().includes(q)) return true;
        return actions.some(([act]) => `${moduleCode}:${act}`.toLowerCase().includes(q));
      });
  }, [permissionsMap, searchQuery]);

  const handleCopyCode = (code) => {
    navigator.clipboard.writeText(code);
    setCopiedCode(code);
    toast.success(`Copied ${code}`);
    setTimeout(() => setCopiedCode(null), 1200);
  };

  const userOptions = useMemo(
    () =>
      users.map((u) => ({
        value: String(u.id),
        label: u.username,
        badge: u.roleCode || u.role?.role_code || "USER",
        icon: User,
      })),
    [users]
  );

  return (
    <div>
      {/* Inspector Header Bar */}
      <div className="px-5 py-3.5 border-b border-base-300 flex flex-col lg:flex-row lg:items-center justify-between gap-3 bg-base-100">
        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex items-center rounded-lg border border-base-300 bg-base-100 p-0.5 text-sm">
            {[
              { id: "me", label: "My access" },
              { id: "user", label: "Inspect user" },
            ].map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setScopeMode(opt.id)}
                className={`px-3 py-1 rounded-md font-medium transition-colors cursor-pointer ${
                  scopeMode === opt.id
                    ? "bg-base-200 text-base-content font-semibold"
                    : "text-base-content/60 hover:text-base-content"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {scopeMode === "user" && (
            <MasterFilterDropdown
              label="Select user"
              value={resolvedUserId}
              options={userOptions}
              onChange={setSelectedUserId}
              icon={User}
              minWidth="min-w-[200px]"
              searchable={true}
            />
          )}

          <div className="relative min-w-[240px]">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-base-content/45" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter MODULE:ACTION..."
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
        </div>

        {targetUser && (
          <div className="flex flex-wrap items-center gap-2 text-sm text-base-content/70">
            <span className="font-semibold text-base-content">@{targetUser.username}</span>
            <span>·</span>
            <span className="tabular-nums">{allowedCodes.length} granted codes</span>
            {targetUser.is_admin_bypass && (
              <>
                <span>·</span>
                <span className="text-amber-700 dark:text-amber-400 font-medium">Admin bypass</span>
              </>
            )}
          </div>
        )}
      </div>

      {/* Effective Lookup Table */}
      <div className="overflow-x-auto">
        {activeQuery.isLoading ? (
          <div className="p-8 space-y-2.5">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="h-10 rounded-lg bg-base-200/70 animate-pulse" />
            ))}
          </div>
        ) : filteredModules.length === 0 ? (
          <div className="p-12 text-center text-sm sm:text-base text-base-content/60">
            No permission codes match your filter.
          </div>
        ) : (
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-base-300 bg-base-200/35 text-[0.8125rem] sm:text-sm font-semibold text-base-content/70">
                <th className="py-3 px-5 w-60">Module code</th>
                <th className="py-3 px-4">Capabilities (click to copy)</th>
                <th className="py-3 px-5 text-right w-28">Granted</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-base-200/80 text-sm">
              {filteredModules.map(({ moduleCode, actions, allowedCount }) => (
                <tr key={moduleCode} className="hover:bg-base-200/20 transition-colors">
                  <td className="py-3 px-5 align-top font-mono text-[0.9375rem] font-semibold text-base-content">
                    {moduleCode}
                  </td>
                  <td className="py-3 px-4 align-top">
                    <div className="flex flex-wrap gap-1.5">
                      {actions.map(([actCode, ok]) => {
                        const fullCode = `${moduleCode}:${actCode}`;
                        const isCopied = copiedCode === fullCode;
                        return (
                          <button
                            key={actCode}
                            type="button"
                            onClick={() => handleCopyCode(fullCode)}
                            title={`Copy ${fullCode}`}
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md font-mono text-[0.8125rem] border transition-colors cursor-pointer ${
                              ok
                                ? "bg-emerald-500/8 text-emerald-700 dark:text-emerald-300 border-emerald-500/25 hover:border-emerald-500"
                                : "bg-base-200/40 text-base-content/40 border-base-300/60 line-through"
                            }`}
                          >
                            <span>{actCode}</span>
                            {isCopied ? (
                              <Check className="w-3 h-3 text-emerald-500" />
                            ) : (
                              <Copy className="w-3 h-3 opacity-40" />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </td>
                  <td className="py-3 px-5 align-top text-right font-medium text-base-content/65 tabular-nums">
                    {allowedCount} / {actions.length}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
