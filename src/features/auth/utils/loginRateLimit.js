const STORAGE_KEY = "pooja_fashion_login_rate_limit_v1";

const DEFAULT_IP_POLICY = {
  maxAttempts: null,
  attemptsUsed: 0,
  remainingAttempts: null,
  isBlocked: false,
  resetAt: null,
  totalWaitSeconds: null,
};

export const INITIAL_LOGIN_SECURITY_STATE = {
  ip: null,
  accounts: {},
  localFailedCount: 0,
  lastIdentifier: "",
  lastStatus: null,
  lastCode: null,
  updatedAt: null,
};

const toNumberOrNull = (val) => {
  if (val === undefined || val === null || val === "") return null;
  const num = Number(val);
  return Number.isFinite(num) ? num : null;
};

const readHeaderValue = (headers, name) => {
  if (!headers || !name) return undefined;
  const lower = name.toLowerCase();

  if (typeof headers.get === "function") {
    const val = headers.get(name) ?? headers.get(lower);
    if (val !== undefined && val !== null && val !== "") return val;
  }

  const matchedKey = Object.keys(headers).find((k) => k.toLowerCase() === lower);
  return matchedKey ? headers[matchedKey] : undefined;
};

const parseDraft8Header = (headerVal) => {
  if (!headerVal || typeof headerVal !== "string") return null;

  const limitMatch =
    headerVal.match(/limit\s*=\s*(\d+)/i) || headerVal.match(/q\s*=\s*(\d+)/i);
  const remainingMatch =
    headerVal.match(/remaining\s*=\s*(\d+)/i) || headerVal.match(/r\s*=\s*(\d+)/i);
  const resetMatch =
    headerVal.match(/reset\s*=\s*(\d+)/i) || headerVal.match(/t\s*=\s*(\d+)/i);

  if (!limitMatch && !remainingMatch && !resetMatch) return null;

  return {
    maxAttempts: limitMatch ? Number(limitMatch[1]) : null,
    remainingAttempts: remainingMatch ? Number(remainingMatch[1]) : null,
    resetSeconds: resetMatch ? Number(resetMatch[1]) : null,
  };
};

const parseRetryAfterSeconds = (value) => {
  if (value === undefined || value === null || value === "") return null;
  const numeric = Number(value);
  if (Number.isFinite(numeric)) {
    return Math.max(0, Math.ceil(numeric));
  }
  const timestamp = Date.parse(String(value));
  if (Number.isFinite(timestamp)) {
    return Math.max(0, Math.ceil((timestamp - Date.now()) / 1000));
  }
  return null;
};

/**
 * Extract plain serializable rate-limit headers from an Axios response headers object.
 */
export const extractRateLimitHeadersFromAxios = (headers) => {
  if (!headers) return null;

  const limit = toNumberOrNull(readHeaderValue(headers, "x-auth-attempts-limit"));
  const used = toNumberOrNull(readHeaderValue(headers, "x-auth-attempts-used"));
  const remaining = toNumberOrNull(readHeaderValue(headers, "x-auth-attempts-remaining"));
  const resetAt = readHeaderValue(headers, "x-auth-attempts-reset") || null;
  const authRetryAfter = parseRetryAfterSeconds(
    readHeaderValue(headers, "x-auth-attempts-retry-after")
  );
  const retryAfter =
    parseRetryAfterSeconds(readHeaderValue(headers, "retry-after")) ?? authRetryAfter;
  const draft8 = parseDraft8Header(readHeaderValue(headers, "ratelimit"));

  if (
    limit === null &&
    used === null &&
    remaining === null &&
    !resetAt &&
    retryAfter === null &&
    !draft8
  ) {
    return null;
  }

  return {
    maxAttempts: limit ?? draft8?.maxAttempts ?? null,
    attemptsUsed: used,
    remainingAttempts: remaining ?? draft8?.remainingAttempts ?? null,
    resetAt: resetAt ? String(resetAt) : null,
    retryAfterSeconds: retryAfter ?? draft8?.resetSeconds ?? null,
  };
};

const isFutureIso = (isoString, nowMs = Date.now()) => {
  if (!isoString) return false;
  const ts = Date.parse(isoString);
  return Number.isFinite(ts) && ts > nowMs;
};

export const sanitizeSecurityState = (raw, nowMs = Date.now()) => {
  if (!raw || typeof raw !== "object") {
    return { ...INITIAL_LOGIN_SECURITY_STATE };
  }

  let nextIp = null;
  if (raw.ip && typeof raw.ip === "object") {
    const ipActive = isFutureIso(raw.ip.resetAt, nowMs);
    if (ipActive) {
      nextIp = { ...DEFAULT_IP_POLICY, ...raw.ip };
    }
  }

  const nextAccounts = {};
  if (raw.accounts && typeof raw.accounts === "object") {
    for (const [key, acc] of Object.entries(raw.accounts)) {
      if (!acc || typeof acc !== "object") continue;
      // Keep unexpired lockouts OR recent failed attempt records within 30 mins
      const hasActiveLock = Boolean(acc.isLocked && isFutureIso(acc.lockedUntil, nowMs));
      const isFreshAttempt =
        !acc.isLocked &&
        Number.isFinite(acc.updatedAt) &&
        nowMs - acc.updatedAt < 30 * 60 * 1000;

      if (hasActiveLock || isFreshAttempt) {
        nextAccounts[key] = acc;
      }
    }
  }

  const hasIp = Boolean(nextIp);
  const hasAccounts = Object.keys(nextAccounts).length > 0;
  const localFailedCount =
    hasIp || hasAccounts
      ? Number(raw.localFailedCount || 0)
      : Number.isFinite(raw.updatedAt) && nowMs - raw.updatedAt < 15 * 60 * 1000
      ? Number(raw.localFailedCount || 0)
      : 0;

  return {
    ip: nextIp,
    accounts: nextAccounts,
    localFailedCount,
    lastIdentifier: raw.lastIdentifier || "",
    lastStatus: raw.lastStatus ?? null,
    lastCode: raw.lastCode ?? null,
    updatedAt: raw.updatedAt ?? null,
  };
};

export const loadLoginSecurityState = () => {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (!stored) return { ...INITIAL_LOGIN_SECURITY_STATE };
    return sanitizeSecurityState(JSON.parse(stored));
  } catch {
    return { ...INITIAL_LOGIN_SECURITY_STATE };
  }
};

export const saveLoginSecurityState = (state) => {
  try {
    if (
      !state ||
      (!state.ip &&
        Object.keys(state.accounts || {}).length === 0 &&
        !state.localFailedCount)
    ) {
      localStorage.removeItem(STORAGE_KEY);
      return;
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
};

export const resetLoginSecurityState = () => {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
  return { ...INITIAL_LOGIN_SECURITY_STATE };
};

/**
 * Merge rejected login telemetry (rateLimit + loginAttempts + headers) into state.
 */
export const updateLoginSecurityState = (prevState, rejection) => {
  const nowMs = Date.now();
  const base = sanitizeSecurityState(prevState, nowMs);

  if (!rejection || rejection.isNetworkError) {
    return base;
  }

  const identifierKey = (rejection.identifier || "").trim().toLowerCase();
  const status = toNumberOrNull(rejection.status);
  const bodyRateLimit =
    rejection.rateLimit && typeof rejection.rateLimit === "object"
      ? rejection.rateLimit
      : null;
  const headerRateLimit =
    rejection.headers && typeof rejection.headers === "object"
      ? rejection.headers
      : null;
  const loginAttempts =
    rejection.loginAttempts && typeof rejection.loginAttempts === "object"
      ? rejection.loginAttempts
      : null;

  const isIpBlockedResponse =
    status === 429 ||
    rejection.code === "AUTH_RATE_LIMIT_EXCEEDED" ||
    Boolean(bodyRateLimit?.isLimitReached && bodyRateLimit?.requestAttempt);

  // 1. Update IP Rate Limiter Telemetry
  let nextIp = base.ip ? { ...base.ip } : null;
  if (bodyRateLimit || headerRateLimit || isIpBlockedResponse) {
    const maxAttempts =
      toNumberOrNull(bodyRateLimit?.maxAttempts) ??
      toNumberOrNull(headerRateLimit?.maxAttempts) ??
      nextIp?.maxAttempts ??
      null;

    let attemptsUsed =
      toNumberOrNull(bodyRateLimit?.attemptsUsed) ??
      toNumberOrNull(headerRateLimit?.attemptsUsed) ??
      null;

    let remainingAttempts = isIpBlockedResponse
      ? 0
      : toNumberOrNull(bodyRateLimit?.remainingAttempts) ??
        toNumberOrNull(headerRateLimit?.remainingAttempts) ??
        null;

    if (attemptsUsed === null && maxAttempts !== null && remainingAttempts !== null) {
      attemptsUsed = Math.max(0, maxAttempts - remainingAttempts);
    }
    if (remainingAttempts === null && maxAttempts !== null && attemptsUsed !== null) {
      remainingAttempts = Math.max(0, maxAttempts - attemptsUsed);
    }

    const rawRetryAfter =
      toNumberOrNull(rejection.retryAfter) ??
      toNumberOrNull(bodyRateLimit?.retryAfterSeconds) ??
      toNumberOrNull(headerRateLimit?.retryAfterSeconds) ??
      null;

    const rawResetAt = bodyRateLimit?.resetAt || headerRateLimit?.resetAt || null;
    const resetAt =
      rawResetAt && Number.isFinite(Date.parse(rawResetAt))
        ? new Date(Date.parse(rawResetAt)).toISOString()
        : rawRetryAfter !== null && rawRetryAfter > 0
        ? new Date(nowMs + rawRetryAfter * 1000).toISOString()
        : nextIp?.resetAt || null;

    const waitSecs =
      rawRetryAfter ??
      (resetAt ? Math.max(0, Math.ceil((Date.parse(resetAt) - nowMs) / 1000)) : null);

    nextIp = {
      maxAttempts,
      attemptsUsed: attemptsUsed ?? (nextIp ? nextIp.attemptsUsed + 1 : 1),
      remainingAttempts,
      isBlocked: Boolean(isIpBlockedResponse || nextIp?.isBlocked),
      resetAt,
      totalWaitSeconds:
        isIpBlockedResponse && !base.ip?.isBlocked
          ? Math.max(1, waitSecs || 60)
          : base.ip?.totalWaitSeconds ?? (waitSecs ? Math.max(1, waitSecs) : null),
    };
  }

  // 2. Update Account-Level Failed Attempts & Lockout Telemetry
  const nextAccounts = { ...base.accounts };
  if (loginAttempts && identifierKey) {
    const prevAcc = nextAccounts[identifierKey];
    const maxAttempts = toNumberOrNull(loginAttempts.maxAttempts) ?? 5;
    const failedAttempts = Math.max(0, toNumberOrNull(loginAttempts.failedAttempts) ?? 0);
    const remainingAttempts =
      toNumberOrNull(loginAttempts.remainingAttempts) ??
      Math.max(0, maxAttempts - failedAttempts);
    const isLocked = Boolean(loginAttempts.isLocked);

    const accRetrySecs =
      toNumberOrNull(loginAttempts.retryAfterSeconds) ??
      toNumberOrNull(rejection.retryAfter) ??
      null;

    const lockedUntil =
      loginAttempts.lockedUntil && Number.isFinite(Date.parse(loginAttempts.lockedUntil))
        ? new Date(Date.parse(loginAttempts.lockedUntil)).toISOString()
        : isLocked && accRetrySecs
        ? new Date(nowMs + accRetrySecs * 1000).toISOString()
        : null;

    nextAccounts[identifierKey] = {
      maxAttempts,
      failedAttempts,
      remainingAttempts,
      isLocked,
      lockedUntil,
      totalWaitSeconds:
        isLocked && !prevAcc?.isLocked
          ? Math.max(1, accRetrySecs || 900)
          : prevAcc?.totalWaitSeconds ?? (accRetrySecs ? Math.max(1, accRetrySecs) : null),
      updatedAt: nowMs,
    };
  }

  const nextState = {
    ip: nextIp,
    accounts: nextAccounts,
    localFailedCount: (base.localFailedCount || 0) + 1,
    lastIdentifier: identifierKey,
    lastStatus: status,
    lastCode: rejection.code || null,
    updatedAt: nowMs,
  };

  saveLoginSecurityState(nextState);
  return nextState;
};

/**
 * Format retry seconds as concise readable countdown ("42s" or "14m 52s").
 */
export const formatRetryDuration = (seconds) => {
  const secs = Math.max(0, Math.floor(Number(seconds || 0)));
  if (secs < 60) return `${secs}s`;
  const mins = Math.floor(secs / 60);
  const remSecs = secs % 60;
  return `${mins}m ${String(remSecs).padStart(2, "0")}s`;
};

/**
 * Derive live countdown and unified attempt telemetry for the active identifier.
 */
export const deriveLoginSecurityView = (security, currentIdentifier = "", nowMs = Date.now()) => {
  const ip = security?.ip || null;
  const idKey = (currentIdentifier || "").trim().toLowerCase();
  const rawAccount = idKey ? security?.accounts?.[idKey] || null : null;

  const ipResetMs = ip?.resetAt ? Date.parse(ip.resetAt) : NaN;
  const ipSecondsLeft = Number.isFinite(ipResetMs)
    ? Math.max(0, Math.ceil((ipResetMs - nowMs) / 1000))
    : 0;
  const isIpBlocked = Boolean(ip?.isBlocked && ipSecondsLeft > 0);
  const isIpActiveWindow = Boolean(ip && ipSecondsLeft > 0);
  const hadExpiredIpBlock = Boolean(ip?.isBlocked && Number.isFinite(ipResetMs) && ipResetMs <= nowMs);

  const accResetMs = rawAccount?.lockedUntil ? Date.parse(rawAccount.lockedUntil) : NaN;
  const accSecondsLeft = Number.isFinite(accResetMs)
    ? Math.max(0, Math.ceil((accResetMs - nowMs) / 1000))
    : 0;
  const isAccountLocked = Boolean(rawAccount?.isLocked && accSecondsLeft > 0);
  const hadExpiredAccountLock = Boolean(
    rawAccount?.isLocked && Number.isFinite(accResetMs) && accResetMs <= nowMs
  );

  // Treat expired temporary account lockouts as cleanly unlocked
  const account = hadExpiredAccountLock ? null : rawAccount;
  const hadExpiredLock = (hadExpiredIpBlock || hadExpiredAccountLock) && !isIpBlocked && !isAccountLocked;

  const isBlocked = isIpBlocked || isAccountLocked;
  const retrySeconds = isBlocked
    ? isIpBlocked && isAccountLocked
      ? Math.max(ipSecondsLeft, accSecondsLeft)
      : isIpBlocked
      ? ipSecondsLeft
      : accSecondsLeft
    : 0;

  const totalWaitSeconds = isIpBlocked
    ? ip?.totalWaitSeconds || Math.max(1, ipSecondsLeft)
    : isAccountLocked
    ? rawAccount?.totalWaitSeconds || Math.max(1, accSecondsLeft)
    : 0;

  // Pick effective rate-limit & attempt metrics
  const useIpPrimary = isIpBlocked || (!account && Boolean(isIpActiveWindow));
  const maxAttempts = useIpPrimary
    ? ip?.maxAttempts ?? 30
    : account?.maxAttempts ?? (hadExpiredIpBlock && ip?.maxAttempts ? ip.maxAttempts : 5);

  const hasNonIpLocalFallback = !ip && !rawAccount && Boolean(security?.localFailedCount);
  const failedAttempts = useIpPrimary
    ? ip?.attemptsUsed ?? 0
    : account
    ? account.failedAttempts
    : hasNonIpLocalFallback
    ? security.localFailedCount
    : 0;

  const ipRemaining = isIpBlocked
    ? 0
    : isIpActiveWindow && ip?.remainingAttempts !== null
    ? ip.remainingAttempts
    : null;

  const accountRemaining = isAccountLocked
    ? 0
    : account
    ? account.remainingAttempts
    : null;

  let availableAttempts = maxAttempts;
  if (isBlocked) {
    availableAttempts = 0;
  } else if (accountRemaining !== null && ipRemaining !== null) {
    availableAttempts = Math.min(accountRemaining, ipRemaining);
  } else if (accountRemaining !== null) {
    availableAttempts = accountRemaining;
  } else if (ipRemaining !== null) {
    availableAttempts = ipRemaining;
  } else if (maxAttempts !== null) {
    availableAttempts = Math.max(0, maxAttempts - failedAttempts);
  }

  let severity = "idle";
  if (isBlocked) {
    severity = "cooldown";
  } else if (hadExpiredLock) {
    severity = "ready";
  } else if (availableAttempts <= 1 && failedAttempts > 0) {
    severity = "danger";
  } else if (failedAttempts > 0) {
    severity = "warning";
  }

  const nextActiveExpiryMs = (() => {
    const timestamps = [];
    if (Number.isFinite(ipResetMs) && ipResetMs > nowMs) timestamps.push(ipResetMs);
    if (Number.isFinite(accResetMs) && accResetMs > nowMs) timestamps.push(accResetMs);
    return timestamps.length > 0 ? Math.min(...timestamps) : null;
  })();

  const showSecondaryIpQuota = Boolean(
    account &&
      !isIpBlocked &&
      isIpActiveWindow &&
      ip?.maxAttempts !== null &&
      ip?.maxAttempts !== account.maxAttempts
  );

  return {
    scope: isIpBlocked ? "ip" : account ? "account" : isIpActiveWindow ? "ip" : "policy",
    failedAttempts,
    maxAttempts,
    availableAttempts,
    retrySeconds,
    totalWaitSeconds,
    windowSeconds: isIpActiveWindow ? ipSecondsLeft : 0,
    isBlocked,
    isIpBlocked,
    isAccountLocked,
    hadExpiredLock,
    severity,
    nextActiveExpiryMs,
    hasActivity: failedAttempts > 0 || isBlocked || hadExpiredLock || isIpActiveWindow,
    ipStats:
      ip && isIpActiveWindow
        ? {
            used: ip.attemptsUsed,
            max: ip.maxAttempts,
            remaining: ip.remainingAttempts,
            resetSeconds: ipSecondsLeft,
          }
        : null,
    showSecondaryIpQuota,
  };
};
