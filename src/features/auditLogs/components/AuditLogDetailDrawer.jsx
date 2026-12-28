import { useMemo, useState } from "react";
import { createPortal } from "react-dom";
import {
  X,
  User,
  Globe,
  Monitor,
  Clock,
  FileDiff,
  Braces,
  History,
  Copy,
  Check,
  AlertCircle,
  ArrowRight,
  Building,
  RefreshCw,
} from "lucide-react";
import { SlidingTabs } from "../../../common/components/tabs/index.js";
import CopyCodeBadge from "../../../common/components/CopyCodeBadge.jsx";
import { useModalAnimation } from "../../../common/hooks/useModalAnimation.js";
import { useAuditLogDetail, useEntityAuditHistory } from "../hooks/useAuditLogs.js";
import {
  extractAuditLogsResponse,
  formatRelativeTime,
  formatTimestampDual,
  getActionMeta,
  humanizeModuleName,
  normalizeAuditChanges,
} from "../utils/auditLogHelpers.js";

function JsonSnapshotCard({ title, data, tone = "neutral" }) {
  const [copied, setCopied] = useState(false);
  const formatted = useMemo(() => {
    if (!data) return null;
    try {
      return JSON.stringify(data, null, 2);
    } catch {
      return String(data);
    }
  }, [data]);

  const handleCopy = async () => {
    if (!formatted) return;
    try {
      await navigator.clipboard.writeText(formatted);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  };

  const borderCls =
    tone === "old"
      ? "border-rose-500/25 bg-rose-500/4"
      : tone === "new"
        ? "border-emerald-500/25 bg-emerald-500/4"
        : "border-base-300 bg-base-200/35";

  return (
    <div className={`rounded-xl border overflow-hidden ${borderCls}`}>
      <div className="px-3.5 py-2.5 border-b border-base-300/70 flex items-center justify-between bg-base-100/80">
        <span className="text-xs sm:text-sm font-semibold text-base-content">{title}</span>
        {formatted && (
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1 text-xs font-medium text-base-content/65 hover:text-primary cursor-pointer"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-500" />
                Copied
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                Copy JSON
              </>
            )}
          </button>
        )}
      </div>
      {formatted ? (
        <pre className="p-3.5 text-xs font-mono text-base-content/85 overflow-x-auto max-h-72 leading-relaxed">
          {formatted}
        </pre>
      ) : (
        <div className="p-4 text-sm text-base-content/50 italic">No snapshot captured</div>
      )}
    </div>
  );
}

export default function AuditLogDetailDrawer({
  isOpen = false,
  auditLogId = null,
  initialLog = null,
  onClose,
  onSelectAuditLogId,
}) {
  const [innerTab, setInnerTab] = useState("changes");
  const [prevDrawerKey, setPrevDrawerKey] = useState(`${isOpen}:${auditLogId ?? ""}`);
  const currentDrawerKey = `${isOpen}:${auditLogId ?? ""}`;
  if (currentDrawerKey !== prevDrawerKey) {
    setPrevDrawerKey(currentDrawerKey);
    if (isOpen) {
      setInnerTab("changes");
    }
  }

  const { isRendered, isVisible, handleClose } = useModalAnimation(isOpen, onClose);

  const {
    data: detailResp,
    isLoading,
    isError: isDetailError,
    error: detailError,
    refetch: refetchDetail,
  } = useAuditLogDetail(auditLogId, {
    enabled: isOpen && Boolean(auditLogId),
  });

  const detail = detailResp?.data || initialLog || null;
  const entityType = detail?.entityType || detail?.entity_type;
  const entityId = detail?.entityId || detail?.entity_id;

  const {
    data: entityResp,
    isLoading: entityLoading,
    isError: isEntityError,
    error: entityError,
    refetch: refetchEntity,
  } = useEntityAuditHistory(
    entityType,
    entityId,
    { limit: 30 },
    { enabled: isOpen && innerTab === "timeline" && Boolean(entityType && entityId) }
  );

  const entityTimeline = useMemo(
    () => extractAuditLogsResponse(entityResp).logs,
    [entityResp]
  );

  const changes = useMemo(() => normalizeAuditChanges(detail), [detail]);

  if (!isRendered) return null;

  const actionMeta = getActionMeta(detail?.action);
  const ts = formatTimestampDual(detail?.createdAt || detail?.created_at);
  const isFailed = detail?.status === "failed";
  const reqMethod = detail?.requestMethod || detail?.request_method;
  const reqUrl = detail?.requestUrl || detail?.request_url;
  const reqId = detail?.requestId || detail?.request_id;
  const ipAddress = detail?.ipAddress || detail?.ip_address;

  return createPortal(
    <div
      className={`fixed inset-0 z-50 flex justify-end ${
        isVisible ? "pointer-events-auto" : "pointer-events-none"
      }`}
      role="dialog"
      aria-modal="true"
    >
      {/* Crystal-clear unblurred backdrop matching HeaderNotifications & SearchModal */}
      <div
        onClick={handleClose}
        className={`fixed inset-0 bg-black/35 transition-opacity duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          isVisible ? "opacity-100" : "opacity-0"
        }`}
        aria-hidden="true"
      />

      <aside
        className={`relative z-10 w-[calc(100%-1.5rem)] sm:w-full max-w-2xl h-dvh bg-base-100 text-base-content rounded-l-2xl sm:rounded-l-3xl border-l border-base-300 shadow-[-24px_0_60px_-15px_color-mix(in_oklab,var(--color-base-content)_18%,transparent)] flex flex-col overflow-hidden will-change-transform transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          isVisible ? "translate-x-0" : "translate-x-full"
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Drawer Header */}
        <div className="px-6 py-4 border-b border-base-300 flex items-start justify-between gap-4 bg-base-100 shrink-0">
          <div className="min-w-0 space-y-1.5">
            <div className="flex items-center gap-2 flex-wrap">
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border text-xs sm:text-[0.8125rem] font-semibold ${actionMeta.pill}`}
              >
                <span className={`w-1.5 h-1.5 rounded-full ${actionMeta.dot}`} />
                {detail?.action || actionMeta.label}
              </span>

              <span
                className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs sm:text-[0.8125rem] font-semibold border ${
                  isFailed
                    ? "bg-rose-500/12 text-rose-700 dark:text-rose-300 border-rose-500/25"
                    : "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/25"
                }`}
              >
                {isFailed ? "Failed" : "Success"}
              </span>

              <span className="text-xs sm:text-[0.8125rem] font-mono text-base-content/55">
                #{detail?.id || auditLogId}
              </span>
            </div>

            <h2 className="text-base sm:text-lg font-bold text-base-content truncate">
              {humanizeModuleName(detail?.module)} · {entityType || "Record"}
              {entityId ? ` #${entityId}` : ""}
              {detail?.entityName || detail?.entity_name
                ? ` — ${detail.entityName || detail.entity_name}`
                : ""}
            </h2>

            {detail?.description && (
              <p className="text-sm text-base-content/75 leading-snug">{detail.description}</p>
            )}
          </div>

          <button
            type="button"
            onClick={handleClose}
            className="w-8 h-8 rounded-full flex items-center justify-center text-base-content/55 hover:text-base-content hover:bg-base-200 transition-colors shrink-0 cursor-pointer"
            aria-label="Close details"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Metadata Summary Band */}
        <div className="px-6 py-3.5 border-b border-base-200 bg-base-200/25 grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
          <div className="flex items-start gap-2.5">
            <User className="w-4 h-4 text-primary mt-0.5 shrink-0" />
            <div className="min-w-0">
              <div className="font-semibold text-base-content truncate">
                {detail?.actorName || detail?.actor_name || detail?.username || detail?.userEmail || detail?.user_email || "System"}
              </div>
              <div className="text-xs sm:text-[0.8125rem] text-base-content/60 truncate">
                {[detail?.roleName || detail?.role_name, detail?.userEmail || detail?.user_email]
                  .filter(Boolean)
                  .join(" · ") || "Automated / Anonymous context"}
              </div>
            </div>
          </div>

          <div className="flex items-start gap-2.5">
            <Clock className="w-4 h-4 text-primary mt-0.5 shrink-0" />
            <div>
              <div className="font-semibold text-base-content">
                {ts.date} · {ts.time12} ({ts.time24})
              </div>
              <div className="text-xs sm:text-[0.8125rem] text-base-content/60">
                {formatRelativeTime(detail?.createdAt || detail?.created_at)}
              </div>
            </div>
          </div>

          <div className="flex items-start gap-2.5">
            <Building className="w-4 h-4 text-base-content/55 mt-0.5 shrink-0" />
            <div className="min-w-0">
              <div className="font-medium text-base-content truncate">
                {detail?.companyName || detail?.company_name || "Global / System Scope"}
              </div>
              <div className="text-xs sm:text-[0.8125rem] text-base-content/60 truncate">
                {detail?.branchName || detail?.branch_name || "All branches"}
              </div>
            </div>
          </div>

          <div className="flex items-start gap-2.5">
            <Monitor className="w-4 h-4 text-base-content/55 mt-0.5 shrink-0" />
            <div className="min-w-0 space-y-1">
              <div className="flex items-center gap-1.5 flex-wrap">
                {ipAddress ? (
                  <CopyCodeBadge code={ipAddress} size="xs" />
                ) : (
                  <span className="text-xs text-base-content/50">No IP</span>
                )}
                {detail?.browser && (
                  <span className="text-xs text-base-content/65">
                    {detail.browser} · {detail.operatingSystem || detail.operating_system || "OS"}
                  </span>
                )}
              </div>
            </div>
          </div>

          {(reqUrl || reqId) && (
            <div className="sm:col-span-2 pt-2 border-t border-base-300/60 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2 min-w-0">
                <Globe className="w-3.5 h-3.5 text-base-content/45 shrink-0" />
                {reqMethod && (
                  <span className="px-1.5 py-0.5 rounded bg-base-300/70 font-mono font-semibold text-base-content">
                    {reqMethod}
                  </span>
                )}
                {reqUrl && (
                  <span className="font-mono text-base-content/75 truncate max-w-md">{reqUrl}</span>
                )}
              </div>
              {reqId && <CopyCodeBadge code={reqId} size="xs" />}
            </div>
          )}
        </div>

        {/* Failure Error Banner */}
        {(detail?.errorMessage || detail?.error_message) && (
          <div className="mx-6 mt-4 p-3 rounded-xl bg-rose-500/10 border border-rose-500/25 text-sm text-rose-700 dark:text-rose-300 flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <div>
              <div className="font-semibold">Failure Detail</div>
              <div className="text-xs sm:text-sm opacity-90 mt-0.5">
                {detail.errorMessage || detail.error_message}
              </div>
            </div>
          </div>
        )}

        {/* Inner Tabs */}
        <div className="px-6 pt-2 border-b border-base-300 bg-base-100">
          <SlidingTabs
            tabs={[
              { id: "changes", label: "Field Changes", icon: FileDiff, badge: changes.length },
              { id: "snapshots", label: "JSON Snapshots", icon: Braces },
              ...(entityType && entityId
                ? [{ id: "timeline", label: "Record History", icon: History }]
                : []),
            ]}
            activeTab={innerTab}
            onChange={setInnerTab}
            variant="underline"
            size="md"
            className="!border-b-0"
          />
        </div>

        {/* Drawer Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {isLoading && !detail ? (
            <div className="space-y-3">
              {[...Array(5)].map((_, i) => (
                <div key={i} className="h-12 rounded-xl bg-base-200/70 animate-pulse" />
              ))}
            </div>
          ) : isDetailError && !detailResp?.data ? (
            <div className="p-8 rounded-2xl border border-rose-500/25 bg-rose-500/6 text-center space-y-3">
              <AlertCircle className="w-7 h-7 mx-auto text-rose-500" />
              <div className="space-y-1">
                <p className="text-base font-semibold text-base-content">
                  Failed to load audit entry details
                </p>
                <p className="text-sm text-base-content/65">
                  {detailError?.response?.data?.message ||
                    detailError?.message ||
                    "Could not fetch detailed field changes."}
                </p>
              </div>
              <button
                type="button"
                onClick={() => refetchDetail()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-base-300 bg-base-100 text-xs font-semibold hover:bg-base-200 cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Retry
              </button>
            </div>
          ) : innerTab === "changes" ? (
            isLoading && changes.length === 0 ? (
              <div className="space-y-2.5">
                {[...Array(3)].map((_, i) => (
                  <div key={i} className="h-11 rounded-xl bg-base-200/70 animate-pulse" />
                ))}
              </div>
            ) : changes.length === 0 ? (
              <div className="p-8 rounded-2xl border border-base-300 bg-base-200/20 text-center space-y-1.5">
                <FileDiff className="w-7 h-7 mx-auto text-base-content/40" />
                <p className="text-base font-semibold text-base-content">No field-level diffs recorded</p>
                <p className="text-sm text-base-content/60">
                  Check the JSON Snapshots tab to inspect raw before/after payloads for this event.
                </p>
              </div>
            ) : (
              <div className="rounded-xl border border-base-300 overflow-hidden">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-base-300 bg-base-200/40 text-xs sm:text-sm font-semibold text-base-content/70">
                      <th className="py-2.5 px-4">Field</th>
                      <th className="py-2.5 px-3">Before</th>
                      <th className="py-2.5 px-1 w-6" />
                      <th className="py-2.5 px-4">After</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-base-200 text-sm">
                    {changes.map((chg) => (
                      <tr key={`${chg.fieldName}-${chg.id}`} className="hover:bg-base-200/15">
                        <td className="py-3 px-4 align-top">
                          <div className="font-semibold text-base-content">{chg.fieldLabel}</div>
                          <div className="text-xs font-mono text-base-content/50 mt-0.5">
                            {chg.fieldName}
                            {chg.dataType ? ` · ${chg.dataType}` : ""}
                          </div>
                        </td>
                        <td className="py-3 px-3 align-top break-all max-w-[190px]">
                          {chg.oldValue === null ? (
                            <span className="text-xs italic text-base-content/40">null</span>
                          ) : (
                            <span className="inline-block px-2 py-0.5 rounded bg-rose-500/10 text-rose-700 dark:text-rose-300 font-mono text-xs sm:text-[0.8125rem]">
                              {chg.oldValue}
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-1 align-top text-base-content/35">
                          <ArrowRight className="w-3.5 h-3.5 mt-1" />
                        </td>
                        <td className="py-3 px-4 align-top break-all max-w-[190px]">
                          {chg.newValue === null ? (
                            <span className="text-xs italic text-base-content/40">null</span>
                          ) : (
                            <span className="inline-block px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 font-mono text-xs sm:text-[0.8125rem]">
                              {chg.newValue}
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )
          ) : innerTab === "snapshots" ? (
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-4">
                <JsonSnapshotCard
                  title="Before (old_data)"
                  data={detail?.oldData || detail?.old_data}
                  tone="old"
                />
                <JsonSnapshotCard
                  title="After (new_data)"
                  data={detail?.newData || detail?.new_data}
                  tone="new"
                />
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              {entityLoading ? (
                <div className="space-y-2.5">
                  {[...Array(4)].map((_, i) => (
                    <div key={i} className="h-14 rounded-xl bg-base-200/70 animate-pulse" />
                  ))}
                </div>
              ) : isEntityError ? (
                <div className="p-6 rounded-xl border border-rose-500/25 bg-rose-500/6 text-center space-y-2">
                  <AlertCircle className="w-6 h-6 mx-auto text-rose-500" />
                  <p className="text-sm font-semibold text-base-content">
                    Unable to load record history
                  </p>
                  <p className="text-xs text-base-content/65">
                    {entityError?.response?.data?.message || entityError?.message || "Request failed."}
                  </p>
                  <button
                    type="button"
                    onClick={() => refetchEntity()}
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg border border-base-300 bg-base-100 text-xs font-semibold hover:bg-base-200 cursor-pointer"
                  >
                    <RefreshCw className="w-3 h-3" />
                    Retry
                  </button>
                </div>
              ) : entityTimeline.length === 0 ? (
                <div className="p-8 text-center text-sm text-base-content/60">
                  No additional audit records found for {entityType} #{entityId}.
                </div>
              ) : (
                entityTimeline.map((item) => {
                  const metaItem = getActionMeta(item.action);
                  const itemTs = formatTimestampDual(item.createdAt || item.created_at);
                  const isCurrent = Number(item.id) === Number(detail?.id);

                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => onSelectAuditLogId?.(item.id)}
                      className={`w-full text-left p-3.5 rounded-xl border transition-colors cursor-pointer ${
                        isCurrent
                          ? "border-primary/45 bg-primary/6"
                          : "border-base-300 bg-base-100 hover:bg-base-200/35"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <div className="flex items-center gap-2">
                          <span
                            className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full border text-xs font-semibold ${metaItem.pill}`}
                          >
                            <span className={`w-1.5 h-1.5 rounded-full ${metaItem.dot}`} />
                            {item.action}
                          </span>
                          <span className="text-sm font-semibold text-base-content">
                            {item.actorName || item.actor_name || item.username || "System"}
                          </span>
                        </div>
                        <span className="text-xs text-base-content/60 tabular-nums">
                          {itemTs.date} · {itemTs.time12} ({itemTs.time24})
                        </span>
                      </div>
                      {item.description && (
                        <p className="text-sm text-base-content/75 mt-1.5">{item.description}</p>
                      )}
                    </button>
                  );
                })
              )}
            </div>
          )}
        </div>
      </aside>
    </div>,
    document.body
  );
}
