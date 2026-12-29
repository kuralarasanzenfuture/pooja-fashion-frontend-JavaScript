import { useState } from "react";
import { useSelector } from "react-redux";
import { Lock, Eye, EyeOff, X, KeyRound, AlertCircle } from "lucide-react";
import { Button } from "../../../common/components/ui/buttons/index.js";
import { useModalAnimation } from "../../../common/hooks/useModalAnimation.js";
import { selectCurrentUser } from "../../../redux/selectors/authSelectors.js";
import { extractUserApiError } from "../hooks/useUsers.js";
import PasswordFieldsGroup from "./PasswordFieldsGroup.jsx";
import { validatePasswordPolicy } from "../utils/passwordStrength.js";

/**
 * User Password Reset Modal with live 5-tier strength indicator and password confirmation.
 */
export default function UserPasswordModal({
  isOpen = false,
  onClose,
  user = null,
  onConfirm,
  isChanging = false,
}) {
  const loggedInUser = useSelector(selectCurrentUser);
  const isSelf = Boolean(
    loggedInUser?.id && user?.id && Number(loggedInUser.id) === Number(user.id)
  );

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showCurrent, setShowCurrent] = useState(false);
  const [error, setError] = useState("");

  const resetForm = () => {
    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
    setShowCurrent(false);
    setError("");
  };

  const { isRendered, handleClose: animateClose, backdropClasses, cardClasses } = useModalAnimation(
    isOpen && Boolean(user),
    () => {
      resetForm();
      onClose?.();
    }
  );

  if (!isRendered || !user) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSelf && !currentPassword) {
      setError("Current password is required to update your own account.");
      return;
    }

    const pwdErr = validatePasswordPolicy(newPassword);
    if (pwdErr) {
      setError(pwdErr);
      return;
    }
    if (!confirmPassword) {
      setError("Please confirm the new password.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setError("");
    const payload = isSelf
      ? { current_password: currentPassword, new_password: newPassword }
      : { new_password: newPassword };

    try {
      await onConfirm?.(user.id, payload);
      resetForm();
    } catch (err) {
      setError(extractUserApiError(err, "Failed to update password."));
    }
  };

  return (
    <div className={backdropClasses} onClick={animateClose} role="dialog" aria-modal="true">
      <div
        className={`relative w-full max-w-lg bg-base-100 rounded-3xl shadow-2xl border border-base-300 overflow-hidden ${cardClasses}`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-5 border-b border-base-200">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-600 dark:text-amber-400 shadow-xs">
              <KeyRound className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-base-content tracking-tight">
                {isSelf ? "Change Your Password" : "Reset Password"}
              </h2>
              <p className="text-xs text-base-content/60">
                Update credentials for <strong>{user.username}</strong>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={animateClose}
            className="w-8 h-8 rounded-full flex items-center justify-center text-base-content/50 hover:text-base-content hover:bg-base-200 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="p-6 space-y-4 max-h-[75vh] overflow-y-auto">
            {isSelf && (
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold uppercase tracking-wider text-base-content/70">
                  Current Password <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-base-content/40" />
                  <input
                    type={showCurrent ? "text" : "password"}
                    value={currentPassword}
                    onChange={(e) => {
                      setCurrentPassword(e.target.value);
                      if (error) setError("");
                    }}
                    placeholder="Enter current password"
                    className="w-full pl-10 pr-10 py-2.5 text-sm rounded-xl border border-base-300 bg-base-100 text-base-content placeholder:text-base-content/40 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
                    disabled={isChanging}
                  />
                  <button
                    type="button"
                    onClick={() => setShowCurrent((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-base-content/45 hover:text-base-content cursor-pointer"
                  >
                    {showCurrent ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            )}

            <PasswordFieldsGroup
              password={newPassword}
              confirmPassword={confirmPassword}
              onChangePassword={(v) => {
                setNewPassword(v);
                if (error) setError("");
              }}
              onChangeConfirmPassword={(v) => {
                setConfirmPassword(v);
                if (error) setError("");
              }}
              passwordLabel="New Password"
              confirmLabel="Confirm New Password"
              disabled={isChanging}
            />

            {error && (
              <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-xs text-rose-600 dark:text-rose-400 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}
          </div>

          <div className="px-6 py-4 border-t border-base-200 flex items-center justify-end gap-2.5 bg-base-100">
            <Button variant="outline" size="md" onClick={animateClose} disabled={isChanging}>
              Cancel
            </Button>
            <Button
              variant="clip-six"
              size="md"
              type="submit"
              loading={isChanging}
              disabled={
                isChanging ||
                (Boolean(confirmPassword) && newPassword !== confirmPassword)
              }
            >
              Update Password
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
