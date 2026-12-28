import { useNavigate } from "react-router-dom";
import {
  Shield,
  ShieldCheck,
  Building,
  Eye,
  Edit2,
  Trash2,
  Lock,
  KeyRound,
  Sparkles,
  Plus,
} from "lucide-react";
import { Button } from "../../../common/components/ui/buttons/index.js";
import CopyCodeBadge from "../../../common/components/CopyCodeBadge.jsx";
import { getRoleTheme } from "../utils/roleConstants.js";

/**
 * RolesTable - Structured Table component matching Pooja Fashion master tables.
 * Clicking a role row navigates directly to that role's permissions matrix.
 */
export default function RolesTable({
  roles = [],
  onOpenDetails,
  onOpenEdit,
  onOpenDelete,
  onToggleStatus,
  getRoleCompanyName,
  onOpenSeedModal,
  onOpenAddModal,
}) {
  const navigate = useNavigate();

  const handleOpenRolePermissions = (role) => {
    navigate(`/users/permissions?tab=role-matrix&roleId=${role.id}`);
  };

  return (
    <div className="bg-base-100 rounded-2xl border border-base-300 overflow-hidden shadow-xs">
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-base-200 bg-base-200/50 text-[11px] font-bold uppercase tracking-wider text-base-content/60 select-none">
              <th className="py-3.5 px-4 text-center w-16 whitespace-nowrap">ID</th>
              <th className="py-3.5 px-4 whitespace-nowrap">Code</th>
              <th className="py-3.5 px-4 min-w-[260px]">Role Name & Description</th>
              <th className="py-3.5 px-4 whitespace-nowrap">Scope / Company</th>
              <th className="py-3.5 px-4 w-36 whitespace-nowrap">Status</th>
              <th className="py-3.5 px-4 text-right w-40 whitespace-nowrap">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-base-200/80 text-xs sm:text-sm">
            {roles.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-12 px-4 text-center">
                  <div className="max-w-md mx-auto space-y-3">
                    <div className="w-12 h-12 rounded-2xl bg-base-200 border border-base-300 mx-auto flex items-center justify-center text-base-content/40">
                      <Shield className="w-6 h-6" />
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-base-content">No roles found</h3>
                      <p className="text-xs text-base-content/60 mt-1">
                        Seed the standard business roles (COMPANY_ADMIN, MANAGER, CASHIER, etc.) or create a custom role.
                      </p>
                    </div>
                    <div className="flex items-center justify-center gap-2 pt-1">
                      {onOpenSeedModal && (
                        <Button variant="outline" size="sm" onClick={onOpenSeedModal}>
                          <Sparkles className="w-3.5 h-3.5 mr-1.5 text-amber-500" />
                          Seed Default Roles
                        </Button>
                      )}
                      {onOpenAddModal && (
                        <Button variant="clip-six" size="sm" onClick={onOpenAddModal}>
                          <Plus className="w-3.5 h-3.5 mr-1.5" />
                          Add Role
                        </Button>
                      )}
                    </div>
                  </div>
                </td>
              </tr>
            ) : (
              roles.map((role, idx) => {
                const roleCode = String(role.roleCode || role.role_code || "").toUpperCase();
                const roleName = role.roleName || role.role_name || "—";
                const isSystem = Boolean(
                  role.isSystemRole ||
                    role.is_system_role ||
                    ["SUPERADMIN", "ADMIN"].includes(roleCode)
                );
                const isActive = Boolean(role.isActive ?? role.is_active);
                const companyDisplayName = getRoleCompanyName
                  ? getRoleCompanyName(role)
                  : role.companyName ||
                    role.company_name ||
                    (role.companyId ? `Company #${role.companyId}` : "Company Custom");
                const theme = getRoleTheme(roleCode);

                return (
                  <tr
                    key={role.id}
                    onClick={() => handleOpenRolePermissions(role)}
                    title={`Click to manage permissions for ${roleName}`}
                    className="hover:bg-base-200/45 transition-colors cursor-pointer group animate-in fade-in-50 duration-150"
                    style={{ animationDelay: `${Math.min(idx * 15, 120)}ms` }}
                  >
                    {/* ID */}
                    <td className="py-3.5 px-4 text-center whitespace-nowrap">
                      <span className="font-mono text-xs font-semibold text-base-content/60 bg-base-200 px-2 py-0.5 rounded-md tabular-nums">
                        #{role.id}
                      </span>
                    </td>

                    {/* Clickable Code Badge (1-Click Copy) */}
                    <td
                      className="py-3.5 px-4 whitespace-nowrap"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <CopyCodeBadge code={roleCode} badgeClass={theme.badge} />
                    </td>

                    {/* Role Name & Description */}
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-3">
                        <div
                          className={`w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 ${theme.iconBox}`}
                        >
                          {isSystem ? (
                            <ShieldCheck className="w-4 h-4" />
                          ) : (
                            <Shield className="w-4 h-4" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <div className="font-bold text-base-content group-hover:text-primary transition-colors flex items-center gap-1.5">
                            <span>{roleName}</span>
                          </div>
                          <p
                            className="text-xs text-base-content/60 line-clamp-2 max-w-lg mt-0.5 leading-snug"
                            title={role.description || ""}
                          >
                            {role.description || "Custom business role"}
                          </p>
                        </div>
                      </div>
                    </td>

                    {/* Scope / Company */}
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      {isSystem ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-amber-500/10 text-amber-700 dark:text-amber-300 border border-amber-500/20">
                          <ShieldCheck className="w-3 h-3 text-amber-600 shrink-0" />
                          System Global
                        </span>
                      ) : (
                        <span
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 border border-indigo-500/20 max-w-[200px]"
                          title={companyDisplayName}
                        >
                          <Building className="w-3 h-3 text-indigo-600 shrink-0" />
                          <span className="truncate">{companyDisplayName}</span>
                        </span>
                      )}
                    </td>

                    {/* Status Toggle */}
                    <td
                      className="py-3.5 px-4 whitespace-nowrap"
                      onClick={(e) => e.stopPropagation()}
                    >
                      {isSystem ? (
                        <div
                          className="inline-flex items-center gap-1.5 opacity-75 cursor-not-allowed"
                          title="System roles are permanent and cannot be deactivated"
                        >
                          <input
                            type="checkbox"
                            checked={true}
                            disabled={true}
                            readOnly
                            className="toggle toggle-success toggle-sm cursor-not-allowed opacity-60"
                          />
                          <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                            Active
                            <Lock className="w-3 h-3 text-base-content/40" />
                          </span>
                        </div>
                      ) : (
                        <div className="inline-flex items-center gap-2">
                          <input
                            type="checkbox"
                            checked={isActive}
                            onChange={(e) => onToggleStatus?.(role, e)}
                            onClick={(e) => e.stopPropagation()}
                            className="toggle toggle-success toggle-sm cursor-pointer"
                            title={isActive ? "Active - click to deactivate" : "Inactive - click to activate"}
                          />
                          <span
                            className={`text-xs font-semibold hidden sm:inline ${
                              isActive
                                ? "text-emerald-600 dark:text-emerald-400"
                                : "text-base-content/45"
                            }`}
                          >
                            {isActive ? "Active" : "Inactive"}
                          </span>
                        </div>
                      )}
                    </td>

                    {/* Actions */}
                    <td
                      className="py-3.5 px-4 text-right whitespace-nowrap"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="flex items-center justify-end gap-1">
                        <div className="tooltip tooltip-left" data-tip="Configure Permissions">
                          <button
                            type="button"
                            onClick={() => handleOpenRolePermissions(role)}
                            className="p-1.5 rounded-xl text-base-content/55 hover:text-primary hover:bg-primary/10 transition-colors cursor-pointer"
                            aria-label="Configure Role Permissions"
                          >
                            <KeyRound className="w-4 h-4" />
                          </button>
                        </div>

                        <div className="tooltip tooltip-left" data-tip="View Details">
                          <button
                            type="button"
                            onClick={(e) => onOpenDetails?.(role, e)}
                            className="p-1.5 rounded-xl text-base-content/55 hover:text-base-content hover:bg-base-200 transition-colors cursor-pointer"
                            aria-label="View Role Details"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                        </div>

                        {isSystem ? (
                          <span
                            className="p-1.5 text-base-content/30 cursor-not-allowed"
                            title="System roles are protected and cannot be edited or deleted"
                          >
                            <Lock className="w-4 h-4" />
                          </span>
                        ) : (
                          <>
                            <div className="tooltip tooltip-left" data-tip="Edit Role">
                              <button
                                type="button"
                                onClick={(e) => onOpenEdit?.(role, e)}
                                className="p-1.5 rounded-xl text-base-content/55 hover:text-primary hover:bg-primary/10 transition-colors cursor-pointer"
                                aria-label="Edit Role"
                              >
                                <Edit2 className="w-4 h-4" />
                              </button>
                            </div>
                            <div className="tooltip tooltip-left tooltip-error" data-tip="Delete Role">
                              <button
                                type="button"
                                onClick={(e) => onOpenDelete?.(role, e)}
                                className="p-1.5 rounded-xl text-base-content/55 hover:text-rose-600 hover:bg-rose-500/10 transition-colors cursor-pointer"
                                aria-label="Delete Role"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
