const STORAGE_URL_KEY = "pf_local_print_service_url";
const STORAGE_TOKEN_KEY = "pf_local_print_pairing_token";
const STORAGE_DEFAULT_PRINTER_KEY = "pf_local_default_printer_id";

export const DEFAULT_LOCAL_PRINT_SERVICE_URL = "http://127.0.0.1:17890";

export const getStoredPrintServiceConfig = () => {
  try {
    return {
      url: (localStorage.getItem(STORAGE_URL_KEY) || DEFAULT_LOCAL_PRINT_SERVICE_URL).replace(
        /\/+$/,
        ""
      ),
      token: localStorage.getItem(STORAGE_TOKEN_KEY) || "",
      defaultPrinterId: localStorage.getItem(STORAGE_DEFAULT_PRINTER_KEY) || "",
    };
  } catch {
    return {
      url: DEFAULT_LOCAL_PRINT_SERVICE_URL,
      token: "",
      defaultPrinterId: "",
    };
  }
};

export const saveStoredPrintServiceConfig = ({ url, token, defaultPrinterId } = {}) => {
  try {
    if (url !== undefined) {
      const cleaned = String(url || DEFAULT_LOCAL_PRINT_SERVICE_URL).trim().replace(/\/+$/, "");
      localStorage.setItem(STORAGE_URL_KEY, cleaned || DEFAULT_LOCAL_PRINT_SERVICE_URL);
    }
    if (token !== undefined) {
      localStorage.setItem(STORAGE_TOKEN_KEY, String(token || "").trim());
    }
    if (defaultPrinterId !== undefined) {
      if (defaultPrinterId) {
        localStorage.setItem(STORAGE_DEFAULT_PRINTER_KEY, String(defaultPrinterId));
      } else {
        localStorage.removeItem(STORAGE_DEFAULT_PRINTER_KEY);
      }
    }
  } catch {
    // ignore storage quota failures
  }
  return getStoredPrintServiceConfig();
};

export class LocalPrintServiceError extends Error {
  constructor(message, { code = "SERVICE_ERROR", status = 0, data = null } = {}) {
    super(message);
    this.name = "LocalPrintServiceError";
    this.code = code;
    this.status = status;
    this.data = data;
  }
}

const requestService = async (
  path,
  { method = "GET", body = null, timeoutMs = 6000, overrideUrl = null, overrideToken = null } = {}
) => {
  const cfg = getStoredPrintServiceConfig();
  const baseUrl = (overrideUrl || cfg.url || DEFAULT_LOCAL_PRINT_SERVICE_URL).replace(/\/+$/, "");
  const token = overrideToken !== null ? overrideToken : cfg.token;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const headers = {
      ...(body ? { "Content-Type": "application/json" } : {}),
      ...(token ? { "X-Print-Service-Token": token } : {}),
    };

    const res = await fetch(`${baseUrl}${path}`, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });

    const text = await res.text();
    let json = null;
    try {
      json = text ? JSON.parse(text) : null;
    } catch {
      json = null;
    }

    if (!res.ok) {
      const code =
        res.status === 401
          ? "UNAUTHORIZED"
          : res.status === 403
          ? "ORIGIN_BLOCKED"
          : "HTTP_ERROR";
      const fallbackMsg =
        res.status === 401
          ? "Local Print Service pairing token is missing or invalid. Click Service Settings to pair."
          : res.status === 403
          ? "This ERP origin is blocked by the Local Print Service allowlist. Authorize this URL in configure-origins.ps1."
          : json?.message || `Local Print Service returned HTTP ${res.status}.`;
      throw new LocalPrintServiceError(json?.message || fallbackMsg, {
        code,
        status: res.status,
        data: json,
      });
    }

    return json;
  } catch (err) {
    if (err instanceof LocalPrintServiceError) throw err;
    if (err?.name === "AbortError") {
      throw new LocalPrintServiceError(
        "Local Print Service request timed out while communicating with the printer.",
        { code: "TIMEOUT", status: 0 }
      );
    }
    throw new LocalPrintServiceError(
      "Local Print Service is not running. Please start the service on this computer.",
      { code: "SERVICE_OFFLINE", status: 0 }
    );
  } finally {
    clearTimeout(timer);
  }
};

export const checkPrintServiceHealth = async (overrideUrl = null, overrideToken = null) =>
  requestService("/health", {
    method: "GET",
    timeoutMs: 2500,
    overrideUrl,
    overrideToken,
  });

export const verifyPrintServicePairing = async (token, overrideUrl = null) =>
  requestService("/pair/verify", {
    method: "POST",
    body: { token },
    timeoutMs: 4000,
    overrideUrl,
    overrideToken: token,
  });

export const discoverLocalPrinters = async ({ probe = true } = {}) =>
  requestService(`/printers?probe=${probe ? "true" : "false"}`, {
    method: "GET",
    timeoutMs: 12000,
  });

export const getLocalPrinterStatus = async (printerId) =>
  requestService(`/printers/${encodeURIComponent(printerId)}/status`, {
    method: "GET",
    timeoutMs: 8000,
  });

export const addNetworkLanPrinter = async (payload) =>
  requestService("/printers/network", {
    method: "POST",
    body: payload,
    timeoutMs: 8000,
  });

export const removeNetworkLanPrinter = async (printerId) =>
  requestService(`/printers/network/${encodeURIComponent(printerId)}`, {
    method: "DELETE",
    timeoutMs: 5000,
  });

export const setLocalDefaultPrinter = async (printerId) =>
  requestService("/printers/default", {
    method: "POST",
    body: { printerId: printerId || null },
    timeoutMs: 5000,
  });

export const testLocalPrinterConnection = async (printerId) =>
  requestService(`/printers/${encodeURIComponent(printerId)}/test`, {
    method: "POST",
    timeoutMs: 8000,
  });

export const sendLocalTestPrint = async (printerId, layoutCfg = {}) =>
  requestService(`/printers/${encodeURIComponent(printerId)}/test-print`, {
    method: "POST",
    body: layoutCfg,
    timeoutMs: 15000,
  });

export const submitDirectPrintJob = async ({
  printerId,
  items,
  layoutCfg,
  commandLanguage = "AUTO",
  dryRun = false,
}) =>
  requestService("/print-jobs", {
    method: "POST",
    body: {
      printerId,
      items,
      layoutCfg,
      commandLanguage,
      dryRun,
    },
    timeoutMs: 15000,
  });

export const getLocalPrintJob = async (jobId) =>
  requestService(`/print-jobs/${encodeURIComponent(jobId)}`, {
    method: "GET",
    timeoutMs: 5000,
  });

export const cancelLocalPrintJob = async (jobId) =>
  requestService(`/print-jobs/${encodeURIComponent(jobId)}/cancel`, {
    method: "POST",
    timeoutMs: 6000,
  });

/**
 * Streams live direct print job progress over SSE, with clean polling fallback.
 */
export const subscribePrintJobEvents = (jobId, { onUpdate, onError } = {}) => {
  const cfg = getStoredPrintServiceConfig();
  const baseUrl = (cfg.url || DEFAULT_LOCAL_PRINT_SERVICE_URL).replace(/\/+$/, "");
  const sseUrl = `${baseUrl}/print-jobs/${encodeURIComponent(jobId)}/events?token=${encodeURIComponent(
    cfg.token || ""
  )}`;

  let closed = false;
  let es = null;
  let pollTimer = null;

  const terminalStatuses = new Set([
    "SUBMITTED",
    "COMPLETED",
    "PARTIALLY_COMPLETED",
    "FAILED",
    "CANCELLED",
  ]);

  const cleanup = () => {
    closed = true;
    if (es) {
      es.close();
      es = null;
    }
    if (pollTimer) {
      clearInterval(pollTimer);
      pollTimer = null;
    }
  };

  const handleJob = (job) => {
    if (!job || closed) return;
    onUpdate?.(job);
    // Keep SSE open briefly on SUBMITTED only if active printing continues, or stop once terminal endTime exists
    if (terminalStatuses.has(job.status) && job.endTime) {
      cleanup();
    }
  };

  const startPollingFallback = () => {
    if (closed || pollTimer) return;
    pollTimer = setInterval(async () => {
      try {
        const res = await getLocalPrintJob(jobId);
        if (res?.job) handleJob(res.job);
      } catch (err) {
        onError?.(err);
      }
    }, 800);
  };

  if (typeof EventSource !== "undefined") {
    try {
      es = new EventSource(sseUrl);
      es.addEventListener("status", (evt) => {
        try {
          const parsed = JSON.parse(evt.data);
          handleJob(parsed);
        } catch {
          // ignore malformed SSE frame
        }
      });
      es.onerror = () => {
        if (es) {
          es.close();
          es = null;
        }
        if (!closed) startPollingFallback();
      };
    } catch {
      startPollingFallback();
    }
  } else {
    startPollingFallback();
  }

  return cleanup;
};
