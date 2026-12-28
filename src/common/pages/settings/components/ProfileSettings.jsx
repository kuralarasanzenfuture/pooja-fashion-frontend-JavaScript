import { useState, useRef, useMemo } from "react";
import { useSelector, useDispatch } from "react-redux";
import { useNavigate } from "react-router-dom";
import {
  User,
  Mail,
  Phone,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  Camera,
  UploadCloud,
  Eye,
  Maximize2,
  Trash2,
  Sparkles,
  Building,
  MapPin,
  Briefcase,
  Clock,
  KeyRound,
  RefreshCw,
  BadgeCheck,
} from "lucide-react";
import { selectCurrentUser } from "../../../../redux/selectors/authSelectors.js";
import { fetchCurrentUser, updateAuthUser } from "../../../../redux/auth/authSlice.js";
import {
  useMyProfile,
  useUpdateMyProfile,
  extractUserApiError,
} from "../../../../features/users/hooks/useUsers.js";
import { formatTimestampDual } from "../../../../features/users/utils/securityHelpers.js";
import { resolveMediaAssetUrl } from "../../../utils/assetUrl.js";
import { ROUTES } from "../../../../constants/routes.js";
import { toast } from "../../../components/toast/index.js";
import { Button } from "../../../../common/components/ui/buttons/index.js";
import ImageViewerModal from "../../../../common/components/ui/ImageViewerModal.jsx";

const BOUTIQUE_EMBLEM_URL = "/images/pooja-fashion-logo.jpg";

export default function ProfileSettings() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const reduxUser = useSelector(selectCurrentUser);

  const {
    data: profileResp,
    isLoading,
    isError,
    error,
    refetch,
  } = useMyProfile();

  const updateProfileMutation = useUpdateMyProfile();

  const profile = useMemo(
    () => profileResp?.data || reduxUser || null,
    [profileResp, reduxUser]
  );

  const initialEmail = profile?.email || "";
  const initialPhone = profile?.phone || "";
  const initialAvatarUrl =
    profile?.profile_image_url ||
    profile?.profileImageUrl ||
    profile?.avatarUrl ||
    "";

  const [email, setEmail] = useState(initialEmail);
  const [phone, setPhone] = useState(initialPhone);
  const [avatarUrlInput, setAvatarUrlInput] = useState(initialAvatarUrl);
  const [pendingFile, setPendingFile] = useState(null);
  const [previewObjectUrl, setPreviewObjectUrl] = useState("");
  const [formError, setFormError] = useState("");
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [isImageViewerOpen, setIsImageViewerOpen] = useState(false);
  const fileInputRef = useRef(null);

  const serverSnapshotKey = `${profile?.id ?? ""}|${initialEmail}|${initialPhone}|${initialAvatarUrl}`;
  const [syncedKey, setSyncedKey] = useState(serverSnapshotKey);
  if (serverSnapshotKey !== syncedKey) {
    setSyncedKey(serverSnapshotKey);
    setEmail(initialEmail);
    setPhone(initialPhone);
    setAvatarUrlInput(initialAvatarUrl);
    setPendingFile(null);
    setPreviewObjectUrl("");
    setFormError("");
  }

  const displayName =
    profile?.displayName ||
    profile?.name ||
    profile?.fullName ||
    profile?.employee?.display_name ||
    profile?.username ||
    "User";

  const username = profile?.username || "—";
  const roleLabel =
    profile?.roleName ||
    profile?.role?.role_name ||
    profile?.roleCode ||
    profile?.role ||
    "USER";
  const accountStatus = (profile?.status || "active").toUpperCase();
  const companyName =
    profile?.companyName || profile?.company?.company_name || "Global / System Scope";
  const branchName =
    profile?.branchName || profile?.branch?.branch_name || "All Branches";
  const employeeCode =
    profile?.employeeCode || profile?.employee?.employee_code || null;
  const departmentName =
    profile?.departmentName || profile?.employee?.department_name || null;
  const designationName =
    profile?.designationName || profile?.employee?.designation_name || null;
  const lastLogin = formatTimestampDual(profile?.lastLoginAt || profile?.last_login_at);
  const memberSince = profile?.createdAt || profile?.created_at
    ? new Date(profile.createdAt || profile.created_at).toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      })
    : "—";

  const resolvedAvatarSrc = previewObjectUrl || resolveMediaAssetUrl(avatarUrlInput) || "";
  const initials = displayName
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => w[0])
    .slice(0, 2)
    .join("")
    .toUpperCase() || "U";

  const isDirty =
    email.trim() !== initialEmail.trim() ||
    phone.trim() !== initialPhone.trim() ||
    avatarUrlInput !== initialAvatarUrl ||
    Boolean(pendingFile);

  const handleImageFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setFormError("Please select a valid image file (JPEG, PNG, WebP, or GIF).");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setFormError("Profile photo must be 5 MB or smaller.");
      return;
    }

    if (previewObjectUrl) {
      URL.revokeObjectURL(previewObjectUrl);
    }

    const objUrl = URL.createObjectURL(file);
    setPendingFile(file);
    setPreviewObjectUrl(objUrl);
    setFormError("");
    setSavedSuccess(false);
    e.target.value = "";
  };

  const handleUseEmblem = () => {
    if (previewObjectUrl) {
      URL.revokeObjectURL(previewObjectUrl);
    }
    setPendingFile(null);
    setPreviewObjectUrl("");
    setAvatarUrlInput(BOUTIQUE_EMBLEM_URL);
    setFormError("");
    setSavedSuccess(false);
  };

  const handleRemoveAvatar = () => {
    if (previewObjectUrl) {
      URL.revokeObjectURL(previewObjectUrl);
    }
    setPendingFile(null);
    setPreviewObjectUrl("");
    setAvatarUrlInput("");
    setFormError("");
    setSavedSuccess(false);
  };

  const handleResetChanges = () => {
    if (previewObjectUrl) {
      URL.revokeObjectURL(previewObjectUrl);
    }
    setEmail(initialEmail);
    setPhone(initialPhone);
    setAvatarUrlInput(initialAvatarUrl);
    setPendingFile(null);
    setPreviewObjectUrl("");
    setFormError("");
    setSavedSuccess(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError("");
    setSavedSuccess(false);

    const trimmedEmail = email.trim();
    const trimmedPhone = phone.trim();

    if (trimmedEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setFormError("Please enter a valid email address.");
      return;
    }
    if (trimmedPhone && trimmedPhone.length > 20) {
      setFormError("Contact phone cannot exceed 20 characters.");
      return;
    }

    try {
      let payload;
      if (pendingFile) {
        const fd = new FormData();
        fd.append("email", trimmedEmail);
        fd.append("phone", trimmedPhone);
        fd.append("profile_image", pendingFile);
        payload = fd;
      } else {
        payload = {
          email: trimmedEmail || null,
          phone: trimmedPhone || null,
          ...(avatarUrlInput !== initialAvatarUrl
            ? { profile_image_url: avatarUrlInput || null }
            : {}),
        };
      }

      const res = await updateProfileMutation.mutateAsync(payload);
      const savedUser = res?.data || res;

      if (previewObjectUrl) {
        URL.revokeObjectURL(previewObjectUrl);
      }
      setPendingFile(null);
      setPreviewObjectUrl("");

      if (savedUser) {
        dispatch(
          updateAuthUser({
            email: savedUser.email,
            phone: savedUser.phone,
            profileImageUrl: savedUser.profileImageUrl || savedUser.profile_image_url || null,
            avatarUrl: savedUser.avatarUrl || savedUser.profile_image_url || null,
            name: savedUser.name || savedUser.displayName || displayName,
            displayName: savedUser.displayName || displayName,
          })
        );
      }
      dispatch(fetchCurrentUser());

      setSavedSuccess(true);
      toast.success("Profile updated and saved to your account.");
    } catch (err) {
      const msg = extractUserApiError(err, "Failed to update profile details.");
      setFormError(msg);
      toast.error(msg);
    }
  };

  const labelClass = "block text-xs sm:text-[13px] font-bold text-base-content/80 mb-1.5";
  const inputClass =
    "w-full px-3.5 py-2.5 text-sm font-medium rounded-xl border border-base-300 bg-base-100 text-base-content placeholder:text-base-content/40 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-colors";
  const readOnlyInputClass =
    "w-full px-3.5 py-2.5 text-sm font-semibold rounded-xl border border-base-300/80 bg-base-200/60 text-base-content/75 cursor-not-allowed";

  if (isLoading && !profile) {
    return (
      <div className="space-y-5">
        <div className="h-12 w-64 rounded-xl bg-base-200/70 animate-pulse" />
        <div className="h-28 rounded-2xl bg-base-200/70 animate-pulse" />
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="h-14 rounded-xl bg-base-200/70 animate-pulse" />
          <div className="h-14 rounded-xl bg-base-200/70 animate-pulse" />
          <div className="h-14 rounded-xl bg-base-200/70 animate-pulse" />
          <div className="h-14 rounded-xl bg-base-200/70 animate-pulse" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="pb-5 border-b border-base-300 flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center border border-primary/20">
              <User className="w-4 h-4" />
            </div>
            <h3 className="text-base sm:text-lg font-bold text-base-content font-display">
              Personal Profile & Store Role
            </h3>
          </div>
          <p className="text-xs sm:text-sm text-base-content/60 mt-1 max-w-xl">
            Manage your staff identity, profile photo, and verified contact details linked to your POS account.
          </p>
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => navigate(`${ROUTES.SETTINGS}?tab=security`)}
        >
          <KeyRound className="w-3.5 h-3.5 mr-1.5" />
          Security & Sessions
        </Button>
      </div>

      {isError && (
        <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/25 text-xs sm:text-sm text-rose-600 dark:text-rose-400 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>
              {error?.response?.data?.message ||
                error?.message ||
                "Could not refresh your latest account profile."}
            </span>
          </div>
          <button
            type="button"
            onClick={() => refetch()}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-base-100 border border-base-300 font-semibold text-base-content hover:bg-base-200 cursor-pointer shrink-0"
          >
            <RefreshCw className="w-3 h-3" />
            Retry
          </button>
        </div>
      )}

      {/* Avatar & Identity Summary Card */}
      <div className="flex flex-col sm:flex-row items-center gap-4 p-5 rounded-2xl bg-base-200/50 border border-base-300">
        <div className="relative group shrink-0">
          <div
            onClick={() => resolvedAvatarSrc && setIsImageViewerOpen(true)}
            title={resolvedAvatarSrc ? "Click to inspect full image" : displayName}
            className={`w-20 h-20 rounded-2xl bg-base-100 border-2 border-primary/25 shadow-sm overflow-hidden flex items-center justify-center relative transition-all ${
              resolvedAvatarSrc ? "cursor-pointer hover:border-primary" : ""
            }`}
          >
            {resolvedAvatarSrc ? (
              <img
                key={resolvedAvatarSrc}
                src={resolvedAvatarSrc}
                alt={displayName}
                className="w-full h-full object-cover transition-transform duration-200 group-hover:scale-105"
              />
            ) : (
              <span className="w-full h-full flex items-center justify-center bg-primary/12 text-primary font-bold text-xl select-none">
                {initials}
              </span>
            )}

            {resolvedAvatarSrc && (
              <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center text-white">
                <Maximize2 className="w-5 h-5 text-amber-300" />
                <span className="text-[10px] font-bold mt-0.5">View HD</span>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            title="Upload custom avatar image"
            className="absolute -bottom-1 -right-1 p-1.5 rounded-full bg-primary text-primary-content shadow-md hover:scale-110 active:scale-95 transition-all cursor-pointer border-2 border-base-100 z-10"
          >
            <Camera className="w-3.5 h-3.5" />
          </button>
        </div>

        <input
          type="file"
          ref={fileInputRef}
          onChange={handleImageFileChange}
          accept="image/jpeg,image/png,image/webp,image/gif"
          className="hidden"
        />

        <div className="flex-1 min-w-0 text-center sm:text-left space-y-1.5">
          <div className="flex items-center justify-center sm:justify-start gap-2 flex-wrap">
            <h4 className="text-base sm:text-lg font-bold text-base-content truncate">
              {displayName}
            </h4>
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider bg-primary/12 text-primary border border-primary/25">
              <ShieldCheck className="w-3 h-3" /> {roleLabel}
            </span>
            <span
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold uppercase border ${
                accountStatus === "ACTIVE"
                  ? "bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-500/25"
                  : "bg-amber-500/12 text-amber-700 dark:text-amber-300 border-amber-500/25"
              }`}
            >
              {accountStatus}
            </span>
          </div>

          <p className="text-xs sm:text-sm text-base-content/65 truncate">
            @{username}
            {profile?.email ? ` · ${profile.email}` : ""}
            {employeeCode ? ` · ${employeeCode}` : ""}
          </p>

          <div className="flex items-center justify-center sm:justify-start flex-wrap gap-3 pt-1">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 text-xs sm:text-[13px] text-primary hover:underline font-semibold cursor-pointer"
            >
              <UploadCloud className="w-3.5 h-3.5" />
              {pendingFile ? `Selected: ${pendingFile.name}` : "Upload Photo"}
            </button>
            <span className="text-base-content/30">•</span>
            <button
              type="button"
              onClick={handleUseEmblem}
              className="inline-flex items-center gap-1 text-xs sm:text-[13px] text-base-content/70 hover:text-base-content font-medium cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-500" />
              Use Boutique Emblem
            </button>
            {resolvedAvatarSrc && (
              <>
                <span className="text-base-content/30">•</span>
                <button
                  type="button"
                  onClick={() => setIsImageViewerOpen(true)}
                  className="inline-flex items-center gap-1 text-xs sm:text-[13px] text-base-content/70 hover:text-base-content font-medium cursor-pointer"
                >
                  <Eye className="w-3.5 h-3.5" />
                  Inspect
                </button>
                <span className="text-base-content/30">•</span>
                <button
                  type="button"
                  onClick={handleRemoveAvatar}
                  className="inline-flex items-center gap-1 text-xs sm:text-[13px] text-rose-600 dark:text-rose-400 hover:underline font-medium cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Remove
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Organization & Account Details Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="p-3.5 rounded-xl border border-base-300 bg-base-100">
          <div className="flex items-center gap-1.5 text-xs text-base-content/55 font-medium">
            <Building className="w-3.5 h-3.5 text-primary" />
            Company
          </div>
          <div className="text-sm font-semibold text-base-content truncate mt-1">
            {companyName}
          </div>
        </div>

        <div className="p-3.5 rounded-xl border border-base-300 bg-base-100">
          <div className="flex items-center gap-1.5 text-xs text-base-content/55 font-medium">
            <MapPin className="w-3.5 h-3.5 text-primary" />
            Branch Scope
          </div>
          <div className="text-sm font-semibold text-base-content truncate mt-1">
            {branchName}
          </div>
        </div>

        <div className="p-3.5 rounded-xl border border-base-300 bg-base-100">
          <div className="flex items-center gap-1.5 text-xs text-base-content/55 font-medium">
            <Briefcase className="w-3.5 h-3.5 text-primary" />
            Designation & Dept
          </div>
          <div className="text-sm font-semibold text-base-content truncate mt-1">
            {[designationName, departmentName].filter(Boolean).join(" · ") || roleLabel}
          </div>
        </div>

        <div className="p-3.5 rounded-xl border border-base-300 bg-base-100">
          <div className="flex items-center gap-1.5 text-xs text-base-content/55 font-medium">
            <Clock className="w-3.5 h-3.5 text-primary" />
            Last Sign-In
          </div>
          <div className="text-xs sm:text-[13px] font-semibold text-base-content truncate mt-1 tabular-nums">
            {lastLogin.date !== "—" ? `${lastLogin.date} · ${lastLogin.time12}` : `Joined ${memberSince}`}
          </div>
        </div>
      </div>

      {/* Editable Form */}
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className={labelClass} htmlFor="profile-display-name">
              Display / Staff Name
            </label>
            <div className="relative">
              <User className="w-4 h-4 text-base-content/40 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="profile-display-name"
                type="text"
                value={displayName}
                readOnly
                disabled
                className={`${readOnlyInputClass} pl-10`}
              />
            </div>
            <p className="text-[11px] text-base-content/50 mt-1">
              {employeeCode
                ? `Synced from linked Employee record (${employeeCode})`
                : "Derived from your user account"}
            </p>
          </div>

          <div>
            <label className={labelClass} htmlFor="profile-username">
              Username / Login ID
            </label>
            <div className="relative">
              <span className="text-base-content/45 absolute left-3.5 top-1/2 -translate-y-1/2 text-xs font-mono">
                @
              </span>
              <input
                id="profile-username"
                type="text"
                value={username}
                readOnly
                disabled
                className={`${readOnlyInputClass} pl-9`}
              />
            </div>
            <p className="text-[11px] text-base-content/50 mt-1">
              System login identifier (immutable)
            </p>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs sm:text-[13px] font-bold text-base-content/80" htmlFor="profile-email">
                Email Address
              </label>
              {profile?.isEmailVerified || profile?.is_email_verified ? (
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                  <BadgeCheck className="w-3.5 h-3.5" /> Verified
                </span>
              ) : null}
            </div>
            <div className="relative">
              <Mail className="w-4 h-4 text-base-content/40 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="profile-email"
                name="email"
                type="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setFormError("");
                  setSavedSuccess(false);
                }}
                placeholder="staff@poojafashion.com"
                className={`${inputClass} pl-10`}
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs sm:text-[13px] font-bold text-base-content/80" htmlFor="profile-phone">
                Contact Phone
              </label>
              {profile?.isPhoneVerified || profile?.is_phone_verified ? (
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                  <BadgeCheck className="w-3.5 h-3.5" /> Verified
                </span>
              ) : null}
            </div>
            <div className="relative">
              <Phone className="w-4 h-4 text-base-content/40 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="profile-phone"
                name="phone"
                type="text"
                value={phone}
                onChange={(e) => {
                  setPhone(e.target.value);
                  setFormError("");
                  setSavedSuccess(false);
                }}
                placeholder="+91 98765 43210"
                className={`${inputClass} pl-10`}
              />
            </div>
          </div>
        </div>

        {formError && (
          <div className="p-3 bg-rose-500/10 border border-rose-500/25 text-rose-600 dark:text-rose-400 text-xs sm:text-sm font-semibold rounded-xl flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{formError}</span>
          </div>
        )}

        {savedSuccess && (
          <div className="p-3 bg-emerald-500/12 border border-emerald-500/30 text-emerald-700 dark:text-emerald-300 text-xs sm:text-sm font-semibold rounded-xl flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>Your profile changes have been saved to your account.</span>
          </div>
        )}

        <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-base-300">
          {isDirty && (
            <Button
              type="button"
              variant="outline"
              size="md"
              onClick={handleResetChanges}
              disabled={updateProfileMutation.isPending}
            >
              Discard Changes
            </Button>
          )}
          <Button
            type="submit"
            variant="clip-six"
            size="md"
            loading={updateProfileMutation.isPending}
            disabled={!isDirty && !updateProfileMutation.isPending}
          >
            Save Profile Changes
          </Button>
        </div>
      </form>

      {/* Lightbox Modal */}
      <ImageViewerModal
        isOpen={isImageViewerOpen}
        onClose={() => setIsImageViewerOpen(false)}
        src={resolvedAvatarSrc}
        title={displayName}
        subtitle={`${roleLabel} • Profile Photo`}
      />
    </div>
  );
}
