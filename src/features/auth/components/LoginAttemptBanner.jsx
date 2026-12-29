import { AlertCircle, CheckCircle2, Clock, Lock } from "lucide-react";
import { formatRetryDuration } from "../utils/loginRateLimit.js";

/**
 * Contextual, human-readable login attempt & rate-limit notice.
 * Hidden on initial load; appears smoothly only after a failed attempt or active lockout.
 */
export default function LoginAttemptBanner({ securityView, authError }) {
  const {
    failedAttempts,
    maxAttempts,
    availableAttempts,
    retrySeconds,
    totalWaitSeconds,
    windowSeconds,
    isBlocked,
    isIpBlocked,
    isAccountLocked,
    hadExpiredLock,
    severity,
    hasActivity,
    ipStats,
    showSecondaryIpQuota,
  } = securityView;

  // Keep the default login screen clean until an error, failed attempt, or cooldown exists
  if (!authError && !hasActivity) {
    return null;
  }

  // Pure connection/validation error without attempt tracking (e.g. network offline)
  if (failedAttempts === 0 && !isBlocked && !hadExpiredLock) {
    return (
      <div className="pf-auth-notice pf-auth-notice--lock" role="alert">
        <div className="pf-auth-notice__body">
          <div className="pf-auth-notice__head">
            <span className="pf-auth-notice__title-wrap">
              <AlertCircle className="pf-auth-notice__icon" />
              <span className="pf-auth-notice__title">Sign-in error</span>
            </span>
          </div>
          <p className="pf-auth-notice__desc">{authError}</p>
        </div>
      </div>
    );
  }

  const toneClass = isBlocked
    ? "pf-auth-notice--lock"
    : hadExpiredLock
    ? "pf-auth-notice--ready"
    : severity === "danger"
    ? "pf-auth-notice--lock"
    : "pf-auth-notice--warn";

  const consumedPct =
    maxAttempts > 0
      ? Math.min(100, Math.round((failedAttempts / maxAttempts) * 100))
      : 0;

  const cooldownPct =
    isBlocked && totalWaitSeconds > 0
      ? Math.max(0, Math.min(100, Math.round((retrySeconds / totalWaitSeconds) * 100)))
      : 0;

  const headline = isIpBlocked
    ? "Too many login attempts"
    : isAccountLocked
    ? "Account temporarily locked"
    : hadExpiredLock
    ? "Cooldown ended — ready to try again"
    : availableAttempts <= 1
    ? "Last attempt remaining"
    : "Incorrect login credentials";

  const description = isIpBlocked
    ? "Sign-in is paused briefly for this device. Wait for the timer to finish."
    : isAccountLocked
    ? "Too many wrong passwords entered. Wait for the cooldown or sign in with another account."
    : hadExpiredLock
    ? "Your temporary wait period has cleared. Enter your password to continue."
    : authError || "Check your username or password before your account locks.";

  const StatusIcon = isIpBlocked
    ? Clock
    : isAccountLocked
    ? Lock
    : hadExpiredLock
    ? CheckCircle2
    : AlertCircle;

  return (
    <div
      className={`pf-auth-notice ${toneClass}`}
      role={isBlocked || authError ? "alert" : "status"}
      aria-live={isBlocked ? "polite" : "off"}
    >
      <div className="pf-auth-notice__body">
        <div className="pf-auth-notice__head">
          <span className="pf-auth-notice__title-wrap">
            <StatusIcon className="pf-auth-notice__icon" />
            <span className="pf-auth-notice__title">{headline}</span>
          </span>

          {isBlocked ? (
            <span className="pf-auth-notice__badge pf-auth-notice__badge--lock">
              {formatRetryDuration(retrySeconds)}
            </span>
          ) : hadExpiredLock ? (
            <span className="pf-auth-notice__badge pf-auth-notice__badge--ready">
              Unlocked
            </span>
          ) : (
            <span className="pf-auth-notice__badge">
              {availableAttempts} left
            </span>
          )}
        </div>

        <p className="pf-auth-notice__desc">{description}</p>

        {!hadExpiredLock && (
          <div className="pf-auth-notice__track" aria-hidden="true">
            <div
              className="pf-auth-notice__fill"
              style={{ width: `${isBlocked ? cooldownPct : consumedPct}%` }}
            />
          </div>
        )}

        <div className="pf-auth-notice__stats">
          <span className="pf-auth-notice__stat">
            <span className="pf-auth-notice__stat-k">Failed</span>
            <strong className="pf-auth-notice__stat-v">{failedAttempts}</strong>
          </span>

          <span className="pf-auth-notice__dot" aria-hidden="true" />

          <span className="pf-auth-notice__stat">
            <span className="pf-auth-notice__stat-k">Available</span>
            <strong
              className={`pf-auth-notice__stat-v ${
                availableAttempts === 0
                  ? "pf-auth-notice__stat-v--danger"
                  : availableAttempts <= 1
                  ? "pf-auth-notice__stat-v--warn"
                  : ""
              }`}
            >
              {availableAttempts}/{maxAttempts}
            </strong>
          </span>

          <span className="pf-auth-notice__dot" aria-hidden="true" />

          <span className="pf-auth-notice__stat">
            <span className="pf-auth-notice__stat-k">Rate Limit</span>
            <strong className="pf-auth-notice__stat-v">{maxAttempts}</strong>
          </span>

          <span className="pf-auth-notice__dot" aria-hidden="true" />

          <span className="pf-auth-notice__stat">
            <span className="pf-auth-notice__stat-k">Retry</span>
            <strong
              className={`pf-auth-notice__stat-v ${
                isBlocked ? "pf-auth-notice__stat-v--danger" : ""
              }`}
            >
              {retrySeconds}s
            </strong>
          </span>
        </div>

        {(showSecondaryIpQuota || (windowSeconds > 0 && !isBlocked)) && ipStats && (
          <div className="pf-auth-notice__meta">
            <span>
              Device window: {ipStats.used}/{ipStats.max} used ({ipStats.remaining} left)
            </span>
            {windowSeconds > 0 && <span>Resets in {formatRetryDuration(windowSeconds)}</span>}
          </div>
        )}
      </div>
    </div>
  );
}
