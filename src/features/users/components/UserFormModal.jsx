import { useEffect, useMemo, useRef, useState } from "react";
import { useSelector } from "react-redux";
import {
  AlertCircle,
  Building,
  CheckCircle2,
  KeyRound,
  Lock,
  Mail,
  Phone,
  RefreshCw,
  Shield,
  User,
  X,
} from "lucide-react";
import { Button } from "../../../common/components/ui/buttons/index.js";
import { useModalAnimation } from "../../../common/hooks/useModalAnimation.js";
import { useRoles } from "../../roles/hooks/useRoles.js";
import { useCompanies } from "../../company/hooks/useCompanies.js";
import { useUsers } from "../hooks/useUsers.js";
import { CompanySelect } from "../../company/components/index.js";
import { RoleSelect } from "../../roles/components/index.js";
import StatusSelect from "./StatusSelect.jsx";
import PasswordFieldsGroup from "./PasswordFieldsGroup.jsx";
import {
  evaluatePasswordStrength,
  validatePasswordPolicy,
} from "../utils/passwordStrength.js";
import {
  checkEmailAvailability,
  checkUsernameAvailability,
} from "../services/userService.js";
import {
  selectCurrentUserCompanyId,
  selectIsAdmin,
  selectIsSuperAdmin,
} from "../../../redux/selectors/authSelectors.js";

const EMPTY_FORM = {
  username: "",
  email: "",
  phone: "",
  password: "",
  confirmPassword: "",
  role_id: "",
  branch_id: "",
  company_id: "",
  status: "active",
  two_factor_enabled: false,
};

function validateUserForm(values, isEdit = false, isPrivilegedAdmin = false) {
  const errors = {};
  const username = (values.username || "").trim();
  const email = (values.email || "").trim();
  const password = values.password || "";
  const confirmPassword = values.confirmPassword || "";

  if (!username) {
    errors.username = "Username is required.";
  } else if (username.length < 3) {
    errors.username = "Username must be at least 3 characters.";
  } else if (username.length > 100) {
    errors.username = "Username cannot exceed 100 characters.";
  } else if (!/^[a-zA-Z0-9_.-]+$/.test(username)) {
    errors.username = "Only letters, numbers, dots, hyphens, and underscores are allowed.";
  }

  if (!values.role_id) {
    errors.role_id = "Please select a system role.";
  }

  if (!isEdit && isPrivilegedAdmin && !values.company_id) {
    errors.company_id = "Target company is mandatory.";
  }

  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errors.email = "Please enter a valid email address.";
  }

  if (!isEdit) {
    const pwdErr = validatePasswordPolicy(password);
    if (pwdErr) errors.password = pwdErr;

    if (!confirmPassword) {
      errors.confirmPassword = "Please confirm the password.";
    } else if (confirmPassword !== password) {
      errors.confirmPassword = "Passwords do not match.";
    }
  }

  return errors;
}

function buildInitialUserForm(initialData, isEdit, userCompanyId) {
  if (isEdit && initialData) {
    return {
      username: initialData.username || "",
      email: initialData.email || "",
      phone: initialData.phone || "",
      password: "",
      confirmPassword: "",
      role_id: initialData.roleId ?? initialData.role_id ?? "",
      branch_id: initialData.branchId ?? initialData.branch_id ?? "",
      company_id: initialData.companyId ?? initialData.company_id ?? "",
      status: initialData.status || "active",
      two_factor_enabled: Boolean(
        initialData.twoFactorEnabled ?? initialData.two_factor_enabled
      ),
    };
  }
  return {
    ...EMPTY_FORM,
    company_id: userCompanyId ? String(userCompanyId) : "",
  };
}

/**
 * Single-tab wide Add / Edit User Modal combining credentials, password confirmation,
 * 5-tier strength indicator, system role selection, company scope, and 2FA security in one view.
 */
export default function UserFormModal({
  open,
  isOpen = false,
  mode = "add",
  initialData = null,
  existingUsers = null,
  saving = false,
  onClose,
  onSubmit,
}) {
  const isModalOpen = open ?? isOpen ?? false;
  const { isRendered, handleClose, backdropClasses, cardClasses } = useModalAnimation(
    isModalOpen,
    onClose
  );

  if (!isRendered) return null;

  const instanceKey = `${mode}:${initialData?.id ?? "new"}`;

  return (
    <UserFormModalContent
      key={instanceKey}
      mode={mode}
      initialData={initialData}
      existingUsers={existingUsers}
      saving={saving}
      onSubmit={onSubmit}
      handleClose={handleClose}
      backdropClasses={backdropClasses}
      cardClasses={cardClasses}
    />
  );
}

function UserFormModalContent({
  mode = "add",
  initialData = null,
  existingUsers = null,
  saving = false,
  onSubmit,
  handleClose,
  backdropClasses,
  cardClasses,
}) {
  const isSuperAdmin = useSelector(selectIsSuperAdmin);
  const isAdmin = useSelector(selectIsAdmin);
  const userCompanyId = useSelector(selectCurrentUserCompanyId);
  const isPrivilegedAdmin = isSuperAdmin || isAdmin;
  const usernameInputRef = useRef(null);

  const isEdit = mode === "edit";

  const [form, setForm] = useState(() =>
    buildInitialUserForm(initialData, isEdit, userCompanyId)
  );
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});

  const [checkingUsername, setCheckingUsername] = useState(false);
  const [usernameAvailable, setUsernameAvailable] = useState(null);
  const [checkingEmail, setCheckingEmail] = useState(false);
  const [emailAvailable, setEmailAvailable] = useState(null);

  const usernameTimerRef = useRef(null);
  const emailTimerRef = useRef(null);

  const isEditingSystemRoleUser =
    isEdit &&
    (Boolean(initialData?.isSystemRole) ||
      Boolean(initialData?.is_system_role) ||
      Boolean(initialData?.role?.is_system_role) ||
      Boolean(initialData?.role?.isSystemRole) ||
      ["SUPERADMIN", "ADMIN"].includes(
        String(initialData?.roleCode || initialData?.role?.role_code || "").toUpperCase()
      ) ||
      Boolean(initialData?.isSuperAdmin));

  const { data: rolesResponse } = useRoles({ limit: 100, is_active: "true" });
  const availableRoles = useMemo(() => {
    const rawRoles = rolesResponse?.data || rolesResponse?.roles || [];
    return rawRoles.filter((r) => r.isActive !== false && r.is_active !== false);
  }, [rolesResponse]);

  const { data: usersResponse } = useUsers({ limit: 100 });
  const allUsersList = useMemo(
    () => existingUsers || usersResponse?.data?.users || usersResponse?.data || [],
    [existingUsers, usersResponse]
  );

  const { data: companiesResponse } = useCompanies({ limit: 100, status: "active" });
  const companies = useMemo(() => companiesResponse?.data || [], [companiesResponse]);

  const effectiveCompanyId =
    form.company_id || (!isEdit && companies.length === 1 ? String(companies[0].id) : "");

  const occupiedSystemRoleIds = useMemo(() => {
    const occupied = [];
    const targetCompanyId = effectiveCompanyId || userCompanyId;

    availableRoles.forEach((role) => {
      const isSystem =
        Boolean(role.isSystemRole || role.is_system_role) ||
        ["SUPERADMIN", "ADMIN"].includes(
          String(role.roleCode || role.role_code || "").toUpperCase()
        );

      if (isSystem) {
        const isSuperAdminRole =
          String(role.roleCode || role.role_code || "").toUpperCase() === "SUPERADMIN";

        const hasUser = allUsersList.some((u) => {
          if (isEdit && String(u.id) === String(initialData?.id)) return false;

          const matchesRole =
            String(u.roleId || u.role_id) === String(role.id) ||
            String(u.roleCode || u.role?.role_code || "").toUpperCase() ===
              String(role.roleCode || role.role_code || "").toUpperCase();

          if (!matchesRole) return false;
          if (isSuperAdminRole) return true;
          if (!targetCompanyId || !u.companyId) return true;
          return String(u.companyId || u.company_id) === String(targetCompanyId);
        });

        if (hasUser) occupied.push(role.id);
      }
    });

    return occupied;
  }, [availableRoles, allUsersList, effectiveCompanyId, userCompanyId, isEdit, initialData]);

  useEffect(() => {
    const focusTimer = setTimeout(() => {
      usernameInputRef.current?.focus();
    }, 150);

    return () => {
      clearTimeout(focusTimer);
      if (usernameTimerRef.current) clearTimeout(usernameTimerRef.current);
      if (emailTimerRef.current) clearTimeout(emailTimerRef.current);
    };
  }, []);

  const pwdStrength = useMemo(() => evaluatePasswordStrength(form.password), [form.password]);

  const handleChange = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }

    if (field === "password" && errors.confirmPassword && value === form.confirmPassword) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next.confirmPassword;
        return next;
      });
    }

    if (field === "username") {
      setUsernameAvailable(null);
      if (usernameTimerRef.current) clearTimeout(usernameTimerRef.current);
      const clean = (value || "").trim();
      if (clean.length >= 3 && /^[a-zA-Z0-9_.-]+$/.test(clean)) {
        if (
          isEdit &&
          initialData?.username &&
          initialData.username.toLowerCase() === clean.toLowerCase()
        ) {
          setUsernameAvailable(true);
          return;
        }
        setCheckingUsername(true);
        usernameTimerRef.current = setTimeout(async () => {
          try {
            const res = await checkUsernameAvailability({
              username: clean,
              company_id: effectiveCompanyId || undefined,
              exclude_id: initialData?.id || undefined,
            });
            const exists = Boolean(res?.data?.exists ?? res?.exists);
            if (exists) {
              setErrors((prev) => ({
                ...prev,
                username: res?.data?.message || res?.message || "Username is already taken.",
              }));
              setUsernameAvailable(false);
            } else {
              setUsernameAvailable(true);
            }
          } catch {
            // Graceful fallback
          } finally {
            setCheckingUsername(false);
          }
        }, 350);
      }
    }

    if (field === "email") {
      setEmailAvailable(null);
      if (emailTimerRef.current) clearTimeout(emailTimerRef.current);
      const clean = (value || "").trim().toLowerCase();
      if (clean && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean)) {
        if (isEdit && initialData?.email && initialData.email.toLowerCase() === clean) {
          setEmailAvailable(true);
          return;
        }
        setCheckingEmail(true);
        emailTimerRef.current = setTimeout(async () => {
          try {
            const res = await checkEmailAvailability({
              email: clean,
              exclude_id: initialData?.id || undefined,
            });
            const exists = Boolean(res?.data?.exists ?? res?.exists);
            if (exists) {
              setErrors((prev) => ({
                ...prev,
                email: res?.data?.message || res?.message || "Email address is already registered.",
              }));
              setEmailAvailable(false);
            } else {
              setEmailAvailable(true);
            }
          } catch {
            // Graceful fallback
          } finally {
            setCheckingEmail(false);
          }
        }, 350);
      }
    }
  };

  const handleBlur = (field) => {
    setTouched((prev) => ({ ...prev, [field]: true }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (checkingUsername || checkingEmail) return;

    const validationErrors = validateUserForm(
      { ...form, company_id: effectiveCompanyId },
      isEdit,
      isPrivilegedAdmin
    );
    if (errors.username) validationErrors.username = errors.username;
    if (errors.email) validationErrors.email = errors.email;

    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      setTouched({
        username: true,
        email: true,
        password: true,
        confirmPassword: true,
        role_id: true,
        company_id: true,
      });
      return;
    }

    const payload = {
      username: form.username.trim(),
      email: form.email.trim() ? form.email.trim().toLowerCase() : null,
      phone: form.phone.trim() ? form.phone.trim() : null,
      role_id: form.role_id ? Number(form.role_id) : null,
      branch_id: form.branch_id ? Number(form.branch_id) : null,
      two_factor_enabled: Boolean(form.two_factor_enabled),
    };

    if (!isEdit) {
      payload.password = form.password;
      payload.status = form.status;
      if (isPrivilegedAdmin && effectiveCompanyId) {
        payload.company_id = Number(effectiveCompanyId);
      } else if (!isPrivilegedAdmin && userCompanyId) {
        payload.company_id = Number(userCompanyId);
      }
    }

    onSubmit(payload);
  };

  const hasPasswordMismatch =
    !isEdit && Boolean(form.confirmPassword) && form.password !== form.confirmPassword;

  return (
    <div className={backdropClasses} onClick={handleClose} role="dialog" aria-modal="true">
      <div
        className={`relative w-full max-w-4xl bg-base-100 rounded-3xl shadow-[0_25px_60px_-15px_rgba(0,0,0,0.22)] border border-base-300 overflow-hidden flex flex-col max-h-[92vh] ${cardClasses}`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-base-200/80 bg-base-100 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary shadow-xs">
              <User className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-base-content tracking-tight">
                {isEdit ? "Edit User Account" : "Create New User"}
              </h2>
              <p className="text-xs text-base-content/60">
                {isEdit
                  ? `Update ${form.username || "user profile"}, role scope & security settings`
                  : "Provision staff login credentials, password strength, role assignment & access scope"}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="w-8 h-8 rounded-full flex items-center justify-center text-base-content/50 hover:text-base-content hover:bg-base-200 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Single-Tab Spacious Form */}
        <form onSubmit={handleSubmit} className="flex flex-col flex-1 overflow-hidden">
          <div className="p-6 pb-14 flex-1 overflow-y-auto">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Left Column: Account Identity & Password */}
              <div className="lg:col-span-6 space-y-4">
                <div className="flex items-center gap-2 pb-1.5 border-b border-base-200 text-xs font-extrabold uppercase tracking-wider text-base-content/70">
                  <KeyRound className="w-3.5 h-3.5 text-primary" />
                  <span>Login &amp; Password Credentials</span>
                </div>

                {/* Username */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label className="block text-xs font-semibold uppercase tracking-wider text-base-content/70">
                      Username <span className="text-rose-500">*</span>
                    </label>
                    {checkingUsername && (
                      <span className="text-[11px] text-primary flex items-center gap-1 font-medium animate-pulse">
                        <RefreshCw className="w-3 h-3 animate-spin" /> Checking...
                      </span>
                    )}
                  </div>
                  <div className="relative">
                    <User className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-base-content/40" />
                    <input
                      ref={usernameInputRef}
                      type="text"
                      value={form.username}
                      onChange={(e) => handleChange("username", e.target.value)}
                      onBlur={() => handleBlur("username")}
                      placeholder="e.g. kural_admin, pooja_staff"
                      className={`w-full pl-10 pr-9 py-2.5 text-sm rounded-xl border bg-base-100 text-base-content placeholder:text-base-content/40 focus:outline-none focus:ring-2 focus:ring-primary/20 transition-all ${
                        errors.username && touched.username
                          ? "border-rose-500 focus:border-rose-500 ring-rose-500/20"
                          : usernameAvailable && form.username.length >= 3
                          ? "border-emerald-500 focus:border-emerald-500 ring-emerald-500/20"
                          : "border-base-300 focus:border-primary"
                      }`}
                      disabled={saving}
                    />
                    {usernameAvailable && !errors.username && form.username.length >= 3 && (
                      <CheckCircle2 className="w-4 h-4 text-emerald-500 absolute right-3 top-1/2 -translate-y-1/2 shrink-0" />
                    )}
                  </div>
                  {errors.username && touched.username ? (
                    <p className="text-[11px] text-rose-500 font-medium flex items-center gap-1">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                      {errors.username}
                    </p>
                  ) : usernameAvailable && form.username.length >= 3 ? (
                    <p className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                      Username is available
                    </p>
                  ) : null}
                </div>

                {/* Email & Phone side by side */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-1">
                      <label className="block text-xs font-semibold uppercase tracking-wider text-base-content/70 truncate">
                        Email Address
                      </label>
                      {checkingEmail && (
                        <RefreshCw className="w-3 h-3 text-primary animate-spin shrink-0" />
                      )}
                    </div>
                    <div className="relative">
                      <Mail className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-base-content/40" />
                      <input
                        type="email"
                        value={form.email}
                        onChange={(e) => handleChange("email", e.target.value)}
                        onBlur={() => handleBlur("email")}
                        placeholder="user@poojafashion.com"
                        className={`w-full pl-10 pr-8 py-2.5 text-sm rounded-xl border bg-base-100 text-base-content placeholder:text-base-content/40 focus:outline-none focus:ring-2 focus:ring-primary/20 transition-all ${
                          errors.email && touched.email
                            ? "border-rose-500 focus:border-rose-500 ring-rose-500/20"
                            : emailAvailable && form.email
                            ? "border-emerald-500 focus:border-emerald-500 ring-emerald-500/20"
                            : "border-base-300 focus:border-primary"
                        }`}
                        disabled={saving}
                      />
                      {emailAvailable && !errors.email && form.email && (
                        <CheckCircle2 className="w-4 h-4 text-emerald-500 absolute right-2.5 top-1/2 -translate-y-1/2 shrink-0" />
                      )}
                    </div>
                    {errors.email && touched.email && (
                      <p className="text-[11px] text-rose-500 font-medium flex items-center gap-1">
                        <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                        {errors.email}
                      </p>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-xs font-semibold uppercase tracking-wider text-base-content/70">
                      Phone Number
                    </label>
                    <div className="relative">
                      <Phone className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-base-content/40" />
                      <input
                        type="text"
                        value={form.phone}
                        onChange={(e) => handleChange("phone", e.target.value)}
                        placeholder="+91 98765 43210"
                        className="w-full pl-10 pr-3.5 py-2.5 text-sm rounded-xl border border-base-300 bg-base-100 text-base-content placeholder:text-base-content/40 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
                        disabled={saving}
                      />
                    </div>
                  </div>
                </div>

                {/* Password + Strength Meter + Confirm Password on Create */}
                {!isEdit ? (
                  <PasswordFieldsGroup
                    password={form.password}
                    confirmPassword={form.confirmPassword}
                    onChangePassword={(v) => handleChange("password", v)}
                    onChangeConfirmPassword={(v) => handleChange("confirmPassword", v)}
                    onBlurPassword={() => handleBlur("password")}
                    onBlurConfirmPassword={() => handleBlur("confirmPassword")}
                    passwordError={touched.password ? errors.password : ""}
                    confirmError={touched.confirmPassword ? errors.confirmPassword : ""}
                    disabled={saving}
                  />
                ) : (
                  <div className="p-4 rounded-2xl bg-base-200/45 border border-base-300/70 text-xs text-base-content/70 flex items-start gap-2.5">
                    <Lock className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                    <div className="space-y-0.5">
                      <div className="font-bold text-base-content">Password Managed Separately</div>
                      <p className="text-[11px] text-base-content/60 leading-relaxed">
                        For security auditing and password history tracking, update this user&apos;s
                        password from the Reset Password action in the user directory.
                      </p>
                    </div>
                  </div>
                )}
              </div>

              {/* Right Column: Role Selection, Company, Status & 2FA */}
              <div className="lg:col-span-6 space-y-4">
                <div className="flex items-center gap-2 pb-1.5 border-b border-base-200 text-xs font-extrabold uppercase tracking-wider text-base-content/70">
                  <Shield className="w-3.5 h-3.5 text-primary" />
                  <span>Role Assignment &amp; Access Control</span>
                </div>

                {isEditingSystemRoleUser && (
                  <div className="p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/20 flex items-start gap-2.5 text-xs text-amber-800 dark:text-amber-300">
                    <Lock className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                    <div>
                      <span className="font-bold">System Role Protected:</span>
                      <p className="text-[11px] mt-0.5 text-amber-700 dark:text-amber-400 leading-relaxed">
                        This account is assigned to a core system role (
                        {initialData?.roleName || initialData?.roleCode || "Administrator"}). System
                        roles are permanently bound and cannot be reassigned.
                      </p>
                    </div>
                  </div>
                )}

                <RoleSelect
                  value={form.role_id}
                  onChange={(roleId) => handleChange("role_id", roleId)}
                  onBlur={() => handleBlur("role_id")}
                  roles={availableRoles}
                  disabledRoleIds={occupiedSystemRoleIds}
                  error={touched.role_id ? errors.role_id : null}
                  disabled={saving || isEditingSystemRoleUser}
                  helperText={
                    isEditingSystemRoleUser
                      ? "System role is permanently assigned to this account and cannot be modified."
                      : "Determines user permissions, access scopes, and module visibility."
                  }
                  required
                />

                {!isEdit &&
                  (isPrivilegedAdmin ? (
                    <CompanySelect
                      value={effectiveCompanyId}
                      onChange={(companyId) => {
                        handleChange("company_id", companyId);
                        if (errors.company_id) {
                          setErrors((prev) => {
                            const next = { ...prev };
                            delete next.company_id;
                            return next;
                          });
                        }
                      }}
                      onBlur={() => handleBlur("company_id")}
                      error={touched.company_id ? errors.company_id : null}
                      disabled={saving}
                      label="Target Company"
                      required={true}
                      placeholder="-- Select Target Company (Mandatory) --"
                      helperText="Target company assignment is mandatory for staff login and store access."
                    />
                  ) : (
                    <div className="p-3.5 rounded-2xl bg-base-200/40 border border-base-200 flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2">
                        <Building className="w-4 h-4 text-primary" />
                        <span className="text-base-content/70 font-medium">
                          Assigned Company Scope:
                        </span>
                      </div>
                      <span className="font-semibold text-base-content font-mono">
                        {userCompanyId ? `Company #${userCompanyId}` : "Company Bound"}
                      </span>
                    </div>
                  ))}

                {!isEdit && (
                  <StatusSelect
                    value={form.status}
                    onChange={(newStatus) => handleChange("status", newStatus)}
                    disabled={saving}
                    helperText="Controls whether this user account can immediately sign in."
                  />
                )}

                <div className="flex items-center justify-between p-3.5 rounded-2xl bg-base-200/40 border border-base-200">
                  <div className="space-y-0.5 pr-3">
                    <span className="text-xs font-semibold text-base-content">
                      Two-Factor Authentication (2FA)
                    </span>
                    <p className="text-[11px] text-base-content/60">
                      Require OTP verification upon signing in
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={form.two_factor_enabled}
                    onChange={(e) => handleChange("two_factor_enabled", e.target.checked)}
                    className="toggle toggle-primary toggle-sm shrink-0"
                    disabled={saving}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Modal Footer */}
          <div className="px-6 py-4 border-t border-base-200 flex flex-wrap items-center justify-between gap-3 bg-base-100 shrink-0">
            <div className="text-xs text-base-content/60">
              {!isEdit && form.password ? (
                <span className="inline-flex items-center gap-1.5 font-medium">
                  Strength:{" "}
                  <strong className={pwdStrength.textColor}>{pwdStrength.label}</strong>
                  {form.confirmPassword && (
                    <span>
                      •{" "}
                      {hasPasswordMismatch ? (
                        <strong className="text-rose-500">Mismatch</strong>
                      ) : (
                        <strong className="text-emerald-600">Matched</strong>
                      )}
                    </span>
                  )}
                </span>
              ) : (
                <span>All role and account details are configured on this screen.</span>
              )}
            </div>

            <div className="flex items-center gap-2.5 ml-auto">
              <Button
                type="button"
                variant="outline"
                size="md"
                onClick={handleClose}
                disabled={saving}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                variant="clip-six"
                size="md"
                loading={saving}
                disabled={
                  saving ||
                  checkingUsername ||
                  checkingEmail ||
                  hasPasswordMismatch ||
                  Boolean(errors.username) ||
                  Boolean(errors.email)
                }
              >
                {isEdit ? "Update User" : "Create User"}
              </Button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
