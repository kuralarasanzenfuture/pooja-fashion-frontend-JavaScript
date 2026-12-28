import {
  User,
  ShieldCheck,
  Store,
  KeyRound,
  LogOut,
  ExternalLink,
  Laptop,
  CheckCircle2,
  Sparkles,
  Settings,
} from "lucide-react";
import { Link } from "react-router-dom";
import { ROUTES } from "../../../../constants/routes.js";
import { resolveMediaAssetUrl } from "../../../utils/assetUrl.js";

export default function ProfileMenuContent({
  user,
  session,
  displayName,
  userRole,
  storeName,
  onLogout,
  onClose,
}) {
  const email = user?.email || "No email added";
  const username = user?.username || "user";
  const sessionId = session?.id || localStorage.getItem("sessionId") || "sess_active_pos";
  const avatarSrc =
    resolveMediaAssetUrl(
      user?.profileImageUrl || user?.profile_image_url || user?.avatarUrl
    ) || "/images/pooja-fashion-logo.jpg";

  return (
    <div className="w-80 max-w-[90vw] bg-base-100/95 backdrop-blur-xl rounded-2xl shadow-[0_24px_60px_-15px_rgba(15,23,42,0.22)] border border-base-300/90 divide-y divide-base-200/80 overflow-hidden text-base-content animate-in fade-in zoom-in-95 duration-150">
      {/* User Header Profile Card */}
      <div className="p-4 bg-base-200/45">
        <div className="flex items-start gap-3">
          <div className="relative shrink-0">
            <div className="w-11 h-11 rounded-xl bg-base-200 ring-1 ring-base-content/10 overflow-hidden flex items-center justify-center text-sm font-bold tracking-wide shadow-sm relative">
              <img
                key={avatarSrc}
                src={avatarSrc}
                alt={displayName}
                className="w-full h-full object-cover"
                onError={(e) => {
                  e.currentTarget.style.display = "none";
                  if (e.currentTarget.nextElementSibling) {
                    e.currentTarget.nextElementSibling.style.display = "flex";
                  }
                }}
              />
              <span className="hidden w-full h-full items-center justify-center bg-primary text-primary-content font-bold text-sm">
                {displayName.slice(0, 2).toUpperCase()}
              </span>
            </div>
            <span
              className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full bg-emerald-500 ring-2 ring-base-100 shadow-[0_0_6px_rgba(16,185,129,0.5)]"
              title="Session Active"
            />
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-1.5">
              <h4 className="text-sm font-bold text-base-content truncate tracking-[-0.01em]">
                {displayName}
              </h4>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wider bg-primary/12 text-primary border border-primary/20 shrink-0">
                <ShieldCheck className="w-2.5 h-2.5" />
                {userRole}
              </span>
            </div>

            <p className="text-xs text-base-content/60 truncate mt-0.5">{email}</p>

            <div className="flex items-center gap-1.5 mt-2 text-[11px] text-base-content/70">
              <Store className="w-3.5 h-3.5 text-primary/85 shrink-0" />
              <span className="truncate font-medium">{storeName}</span>
            </div>
          </div>
        </div>

        {/* Session Status Row */}
        <div className="mt-3 pt-2.5 border-t border-base-300/70 flex items-center justify-between text-[11px]">
          <div className="flex items-center gap-1.5 text-base-content/60">
            <Laptop className="w-3 h-3 text-base-content/45" />
            <span className="font-mono text-[10px] text-base-content/65 truncate max-w-[130px]">
              {sessionId}
            </span>
          </div>
          <span className="flex items-center gap-1 text-[10px] font-semibold text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20">
            <CheckCircle2 className="w-2.5 h-2.5" /> Authenticated
          </span>
        </div>
      </div>

      {/* Navigation & Quick Actions */}
      <div className="p-2 space-y-0.5">
        <Link
          to={`${ROUTES.SETTINGS}?tab=fonts`}
          onClick={onClose}
          className="flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold text-base-content/85 hover:text-base-content hover:bg-base-200/80 transition-colors group cursor-pointer"
        >
          <div className="flex items-center gap-2.5">
            <Settings className="w-4 h-4 text-primary/85 group-hover:rotate-45 transition-transform duration-200" />
            <span>Typeset & Typography</span>
          </div>
          <span className="text-[10px] font-semibold text-primary bg-primary/8 px-2 py-0.5 rounded-md border border-primary/15">
            Studio
          </span>
        </Link>

        <Link
          to={`${ROUTES.SETTINGS}?tab=profile`}
          onClick={onClose}
          className="flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold text-base-content/80 hover:text-base-content hover:bg-base-200/80 transition-colors group cursor-pointer"
        >
          <div className="flex items-center gap-2.5">
            <User className="w-4 h-4 text-base-content/50 group-hover:text-primary transition-colors" />
            <span>Store Account & Profile</span>
          </div>
          <span className="text-[10px] text-base-content/50 font-mono">@{username}</span>
        </Link>

        <Link
          to={`${ROUTES.SETTINGS}?tab=themes`}
          onClick={onClose}
          className="flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold text-base-content/80 hover:text-base-content hover:bg-base-200/80 transition-colors group cursor-pointer"
        >
          <div className="flex items-center gap-2.5">
            <Sparkles className="w-4 h-4 text-base-content/50 group-hover:text-primary transition-colors" />
            <span>Theme Presets</span>
          </div>
          <span className="text-[10px] text-primary font-semibold tabular-nums">29 themes</span>
        </Link>

        <Link
          to={`${ROUTES.SETTINGS}?tab=store`}
          onClick={onClose}
          className="flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold text-base-content/80 hover:text-base-content hover:bg-base-200/80 transition-colors group cursor-pointer"
        >
          <div className="flex items-center gap-2.5">
            <Store className="w-4 h-4 text-base-content/50 group-hover:text-primary transition-colors" />
            <span>Store Branding & POS</span>
          </div>
          <ExternalLink className="w-3 h-3 text-base-content/45 opacity-0 group-hover:opacity-100 transition-opacity" />
        </Link>

        <Link
          to={`${ROUTES.SETTINGS}?tab=security`}
          onClick={onClose}
          className="flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold text-base-content/80 hover:text-base-content hover:bg-base-200/80 transition-colors group cursor-pointer"
        >
          <div className="flex items-center gap-2.5">
            <KeyRound className="w-4 h-4 text-base-content/50 group-hover:text-primary transition-colors" />
            <span>Security & Sessions</span>
          </div>
          <span className="text-[10px] font-medium text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-1.5 py-0.5 rounded-md">
            Cookie Auth
          </span>
        </Link>
      </div>

      {/* Logout Action */}
      <div className="p-2 bg-base-200/45">
        <button
          type="button"
          onClick={() => {
            onClose();
            onLogout();
          }}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-rose-500 bg-rose-500/8 hover:bg-rose-500/16 border border-rose-500/25 active:scale-[0.98] transition-all cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>Sign Out of POS Session</span>
        </button>
      </div>
    </div>
  );
}
