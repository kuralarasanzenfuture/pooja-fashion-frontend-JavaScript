import { useState, useMemo } from "react";
import { useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import {
  Monitor,
  Clock,
  Plus,
  RefreshCw,
  Building,
  Star,
  Pencil,
  Trash2,
  Eye,
  LockKeyhole,
  Play,
  XCircle,
  Receipt,
  X,
} from "lucide-react";
import PageHeader from "../../../common/components/PageHeader.jsx";
import { Button } from "../../../common/components/ui/buttons/index.js";
import { SlidingTabs, AnimatedTabContent } from "../../../common/components/tabs/index.js";
import Pagination from "../../../common/components/ui/pagination/Pagination.jsx";
import MasterFilterDropdown from "../../../common/components/ui/dropdown/MasterFilterDropdown.jsx";
import { toast } from "../../../common/components/toast/index.js";
import { useCompanies } from "../../company/hooks/useCompanies.js";
import {
  usePosRegisters,
  useAllPosRegisters,
  usePosRegisterStats,
  useCreatePosRegister,
  useUpdatePosRegister,
  useUpdatePosRegisterStatus,
  useSetDefaultPosRegister,
  useDeletePosRegister,
} from "../hooks/usePosRegisters.js";
import {
  usePosSessions,
  usePosSessionStats,
  useOpenPosSession,
  useClosePosSession,
  useCancelPosSession,
} from "../hooks/usePosSessions.js";
import PosSearchBar from "../components/PosSearchBar.jsx";
import PosStatusBadge from "../components/PosStatusBadge.jsx";
import PosRegisterModal from "../components/PosRegisterModal.jsx";
import { OpenPosSessionModal, ClosePosSessionModal } from "../components/PosSessionModal.jsx";
import PosConfirmActionModal from "../components/PosConfirmActionModal.jsx";
import {
  POS_CODE_BADGE_CLASS,
  POS_SESSION_STATUSES,
  buildCompanyFilterOptions,
  extractEntity,
  extractList,
  extractMeta,
  extractPosError,
  formatCurrency,
  formatDateTime,
} from "../utils/posHelper.js";
import { ROUTES } from "../../../constants/routes.js";

export default function POSRegistersSessionsPage({ defaultTab = "sessions" }) {
  const navigate = useNavigate();
  const user = useSelector((state) => state.auth?.user);
  const roleCode = String(user?.roleCode || user?.role || "").toUpperCase();
  const userCompanyId = user?.companyId || user?.company_id || "";
  const canSelectCompany =
    (roleCode === "SUPERADMIN" || roleCode === "SUPER_ADMIN" || roleCode === "ADMIN") &&
    !userCompanyId;

  const [activeTab, setActiveTab] = useState(defaultTab); // sessions | registers
  const [companyFilter, setCompanyFilter] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(15);
  const [sessionStatusFilter, setSessionStatusFilter] = useState("");
  const [sessionRegisterFilter, setSessionRegisterFilter] = useState("");
  const [regStatusFilter, setRegStatusFilter] = useState("");

  const [regModal, setRegModal] = useState({ open: false, data: null });
  const [openShiftModal, setOpenShiftModal] = useState({ open: false, registerId: "" });
  const [closeShiftTarget, setCloseShiftTarget] = useState({ session: null, readOnly: false });
  const [confirmAction, setConfirmAction] = useState(null);

  const activeCompanyScope = canSelectCompany
    ? companyFilter
      ? Number(companyFilter)
      : undefined
    : userCompanyId
    ? Number(userCompanyId)
    : undefined;

  const { data: companiesResp } = useCompanies(
    { limit: 100, status: "active" },
    { enabled: canSelectCompany }
  );
  const companyOptions = useMemo(
    () => buildCompanyFilterOptions(companiesResp),
    [companiesResp]
  );

  const { data: allRegResp } = useAllPosRegisters({
    ...(activeCompanyScope ? { company_id: activeCompanyScope } : {}),
  });
  const registerFilterOptions = useMemo(
    () => [
      { value: "", label: "All Counters" },
      ...extractList(allRegResp).map((r) => ({
        value: String(r.id),
        label: `${r.register_name} (${r.register_code})`,
      })),
    ],
    [allRegResp]
  );

  const regParams = useMemo(
    () => ({
      page,
      limit,
      ...(search ? { search } : {}),
      ...(activeCompanyScope ? { company_id: activeCompanyScope } : {}),
      ...(regStatusFilter === "active"
        ? { is_active: true }
        : regStatusFilter === "inactive"
        ? { is_active: false }
        : {}),
    }),
    [page, limit, search, activeCompanyScope, regStatusFilter]
  );

  const sesParams = useMemo(
    () => ({
      page,
      limit,
      ...(search ? { search } : {}),
      ...(activeCompanyScope ? { company_id: activeCompanyScope } : {}),
      ...(sessionStatusFilter ? { status: sessionStatusFilter } : {}),
      ...(sessionRegisterFilter ? { pos_register_id: Number(sessionRegisterFilter) } : {}),
    }),
    [page, limit, search, activeCompanyScope, sessionStatusFilter, sessionRegisterFilter]
  );

  const regQuery = usePosRegisters(regParams, { enabled: activeTab === "registers" });
  const sesQuery = usePosSessions(sesParams, { enabled: activeTab === "sessions" });
  const { data: regStatsResp, refetch: refetchRegStats } = usePosRegisterStats({
    ...(activeCompanyScope ? { company_id: activeCompanyScope } : {}),
  });
  const { data: sesStatsResp, refetch: refetchSesStats } = usePosSessionStats({
    ...(activeCompanyScope ? { company_id: activeCompanyScope } : {}),
  });

  const regStats = extractEntity(regStatsResp) || {};
  const sesStats = extractEntity(sesStatsResp) || {};

  const registers = useMemo(() => extractList(regQuery.data, ["registers"]), [regQuery.data]);
  const regMeta = extractMeta(regQuery.data, page, limit, registers.length);

  const sessions = useMemo(() => extractList(sesQuery.data, ["sessions"]), [sesQuery.data]);
  const sesMeta = extractMeta(sesQuery.data, page, limit, sessions.length);

  const createReg = useCreatePosRegister();
  const updateReg = useUpdatePosRegister();
  const updateRegStatus = useUpdatePosRegisterStatus();
  const setDefaultReg = useSetDefaultPosRegister();
  const deleteReg = useDeletePosRegister();

  const openSession = useOpenPosSession();
  const closeSession = useClosePosSession();
  const cancelSession = useCancelPosSession();

  const handleSaveRegister = async (payload, done) => {
    try {
      if (regModal.data?.id) {
        await updateReg.mutateAsync({ id: regModal.data.id, data: payload });
        toast.success("POS counter updated");
      } else {
        await createReg.mutateAsync(payload);
        toast.success("POS counter created");
      }
      setRegModal({ open: false, data: null });
      done?.();
      refetchRegStats();
    } catch (err) {
      toast.error(extractPosError(err, "Failed to save counter"));
    }
  };

  const handleOpenShift = async (payload, done) => {
    try {
      const res = await openSession.mutateAsync(payload);
      toast.success(res?.message || "Cashier shift opened");
      setOpenShiftModal({ open: false, registerId: "" });
      done?.();
      refetchRegStats();
      refetchSesStats();
    } catch (err) {
      toast.error(extractPosError(err, "Failed to open shift"));
    }
  };

  const handleCloseShift = async ({ id, data }, done) => {
    try {
      const res = await closeSession.mutateAsync({ id, data });
      toast.success(res?.message || "Cashier shift closed & reconciled");
      setCloseShiftTarget({ session: null, readOnly: false });
      done?.();
      refetchRegStats();
      refetchSesStats();
    } catch (err) {
      toast.error(extractPosError(err, "Failed to close shift"));
    }
  };

  const handleConfirmExecute = async () => {
    if (!confirmAction) return;
    try {
      if (confirmAction.type === "delete_reg") {
        await deleteReg.mutateAsync(confirmAction.item.id);
        toast.success("POS counter deleted");
      } else if (confirmAction.type === "cancel_ses") {
        await cancelSession.mutateAsync({ id: confirmAction.item.id, data: {} });
        toast.success("Unused shift session cancelled");
      }
      setConfirmAction(null);
      refetchRegStats();
      refetchSesStats();
    } catch (err) {
      toast.error(extractPosError(err, "Action failed"));
    }
  };

  const activeMeta = activeTab === "sessions" ? sesMeta : regMeta;
  const isFetching = activeTab === "sessions" ? sesQuery.isFetching : regQuery.isFetching;

  return (
    <div className="space-y-5 pb-10">
      <PageHeader
        title="POS Counters & Cashier Shifts"
        subtitle="Manage showroom billing registers, open till floats & reconcile drawer cash at shift closing"
        icon={Monitor}
        accent="indigo"
        actions={
          <div className="flex flex-wrap items-center justify-start xl:justify-end gap-2">
            <Button
              variant="ghost"
              size="sm"
              icon={RefreshCw}
              loading={isFetching}
              onClick={() => {
                regQuery.refetch();
                sesQuery.refetch();
                refetchRegStats();
                refetchSesStats();
              }}
            />
            <Button
              variant="outline"
              size="sm"
              icon={Receipt}
              onClick={() => navigate(`${ROUTES.BILLING}?view=new`)}
            >
              Open POS Terminal
            </Button>
            <Button
              variant="outline"
              size="sm"
              icon={Plus}
              onClick={() => setRegModal({ open: true, data: null })}
            >
              New Counter
            </Button>
            <Button
              variant="clip-six"
              size="sm"
              icon={Play}
              onClick={() => setOpenShiftModal({ open: true, registerId: "" })}
            >
              Open Shift
            </Button>
          </div>
        }
      />

      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="rounded-3xl border border-base-300 bg-base-100 p-4 shadow-sm">
          <span className="text-[11px] font-bold uppercase tracking-wider text-base-content/55">
            POS Counters
          </span>
          <div className="text-2xl font-black mt-1 tabular-nums">{regStats.total_registers ?? 0}</div>
          <span className="text-xs text-base-content/50">
            {regStats.active_registers ?? 0} active counters
          </span>
        </div>

        <div className="rounded-3xl border border-base-300 bg-base-100 p-4 shadow-sm">
          <span className="text-[11px] font-bold uppercase tracking-wider text-base-content/55">
            Open Live Shifts
          </span>
          <div className="text-2xl font-black text-emerald-600 mt-1 tabular-nums">
            {sesStats.open_sessions ?? regStats.open_sessions_count ?? 0}
          </div>
          <span className="text-xs text-base-content/50">
            {sesStats.closed_sessions ?? 0} closed shifts total
          </span>
        </div>

        <div className="rounded-3xl border border-base-300 bg-base-100 p-4 shadow-sm">
          <span className="text-[11px] font-bold uppercase tracking-wider text-base-content/55">
            Closed Expected Cash
          </span>
          <div className="text-2xl font-black text-indigo-600 mt-1 tabular-nums">
            {formatCurrency(sesStats.total_closed_expected_cash ?? 0, false)}
          </div>
          <span className="text-xs text-base-content/50">System calculated drawer total</span>
        </div>

        <div className="rounded-3xl border border-base-300 bg-base-100 p-4 shadow-sm">
          <span className="text-[11px] font-bold uppercase tracking-wider text-base-content/55">
            Closed Actual Cash
          </span>
          <div className="text-2xl font-black text-primary mt-1 tabular-nums">
            {formatCurrency(sesStats.total_closed_actual_cash ?? 0, false)}
          </div>
          <span className="text-xs text-base-content/50">Counted drawer total</span>
        </div>
      </div>

      {/* Mode Switcher Tabs + Filter Toolbar */}
      <div className="rounded-3xl border border-base-300 bg-base-100 p-4 shadow-sm space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <SlidingTabs
            variant="pill"
            size="sm"
            activeTab={activeTab}
            onChange={(nextTab) => {
              setActiveTab(nextTab);
              setPage(1);
            }}
            tabs={[
              {
                id: "sessions",
                label: "Cashier Shifts",
                icon: Clock,
                badge: sesStats.total_sessions ?? 0,
              },
              {
                id: "registers",
                label: "POS Counters",
                icon: Monitor,
                badge: regStats.total_registers ?? 0,
              },
            ]}
          />

          <PosSearchBar
            value={search}
            onChange={(val) => {
              setSearch(val);
              setPage(1);
            }}
            onClear={() => {
              setSearch("");
              setPage(1);
            }}
            placeholder={
              activeTab === "sessions"
                ? "Search session number, counter or cashier... (/)"
                : "Search counter name, code or stock location... (/)"
            }
            className="w-full lg:max-w-md"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-base-200">
          {activeTab === "sessions" ? (
            <>
              <MasterFilterDropdown
                label="Shift Status"
                value={sessionStatusFilter}
                onChange={(val) => {
                  setSessionStatusFilter(val);
                  setPage(1);
                }}
                options={[
                  { value: "", label: "All Statuses" },
                  { value: POS_SESSION_STATUSES.OPEN, label: "Open Shifts" },
                  { value: POS_SESSION_STATUSES.CLOSED, label: "Closed Shifts" },
                  { value: POS_SESSION_STATUSES.CANCELLED, label: "Cancelled" },
                ]}
              />
              <MasterFilterDropdown
                label="Counter"
                icon={Monitor}
                value={sessionRegisterFilter}
                onChange={(val) => {
                  setSessionRegisterFilter(val);
                  setPage(1);
                }}
                options={registerFilterOptions}
                searchable
              />
            </>
          ) : (
            <MasterFilterDropdown
              label="Status"
              value={regStatusFilter}
              onChange={(val) => {
                setRegStatusFilter(val);
                setPage(1);
              }}
              options={[
                { value: "", label: "All Counters" },
                { value: "active", label: "Active Only" },
                { value: "inactive", label: "Inactive Only" },
              ]}
            />
          )}

          {canSelectCompany && (
            <MasterFilterDropdown
              label="Company"
              icon={Building}
              value={companyFilter}
              onChange={(val) => {
                setCompanyFilter(val);
                setPage(1);
              }}
              options={companyOptions}
            />
          )}

          {(search || sessionStatusFilter || sessionRegisterFilter || regStatusFilter || companyFilter) && (
            <button
              type="button"
              onClick={() => {
                setSearch("");
                setSessionStatusFilter("");
                setSessionRegisterFilter("");
                setRegStatusFilter("");
                setCompanyFilter("");
                setPage(1);
              }}
              className="px-3 py-1.5 rounded-xl text-xs font-bold text-rose-500 hover:bg-rose-500/10 flex items-center gap-1 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" /> Clear
            </button>
          )}
        </div>
      </div>

      {/* Table Area with Smooth Animated Tab Content */}
      <AnimatedTabContent activeKey={activeTab}>
        {activeTab === "sessions" ? (
        sessions.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-base-300 bg-base-100 p-12 text-center">
            <Clock className="w-10 h-10 text-base-content/25 mx-auto mb-3" />
            <h4 className="text-base font-bold text-base-content">No cashier shift sessions yet</h4>
            <p className="text-xs text-base-content/60 mt-1 max-w-md mx-auto">
              Create a POS counter first (if needed) and open your cashier shift with opening cash float.
            </p>
            <Button
              className="mt-4"
              variant="clip-six"
              size="sm"
              icon={Play}
              onClick={() => setOpenShiftModal({ open: true, registerId: "" })}
            >
              Open First Shift
            </Button>
          </div>
        ) : (
          <div className="rounded-3xl border border-base-300 bg-base-100 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-base-200/50 border-b border-base-300 text-[11px] font-bold uppercase tracking-wider text-base-content/60">
                  <tr>
                    <th className="px-4 py-3 text-left">Session #</th>
                    <th className="px-4 py-3 text-left">Counter & Cashier</th>
                    <th className="px-4 py-3 text-right">Opening Cash</th>
                    <th className="px-4 py-3 text-right">Expected / Actual</th>
                    <th className="px-4 py-3 text-right">Variance</th>
                    <th className="px-4 py-3 text-left">Status</th>
                    <th className="px-4 py-3 text-right">Shift Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-base-200">
                  {sessions.map((s) => {
                    const isOpen = s.status === POS_SESSION_STATUSES.OPEN;
                    const diff = s.cash_difference;
                    return (
                      <tr key={s.id} className="hover:bg-base-200/35 transition-colors">
                        <td className="px-4 py-3 whitespace-nowrap">
                          <span className={POS_CODE_BADGE_CLASS}>{s.session_number}</span>
                          <div className="text-[11px] text-base-content/55 mt-1">
                            Opened: {formatDateTime(s.opened_at)}
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="font-bold text-base-content">
                            {s.register_name || `Register #${s.pos_register_id}`}
                          </div>
                          <div className="text-xs text-base-content/60">
                            {s.cashier_username || `User #${s.cashier_user_id}`}
                            {s.branch_name ? ` • ${s.branch_name}` : ""}
                          </div>
                        </td>
                        <td className="px-4 py-3 text-right font-semibold tabular-nums">
                          {formatCurrency(s.opening_cash)}
                        </td>
                        <td className="px-4 py-3 text-right tabular-nums text-xs">
                          <div className="font-bold text-base-content">
                            Exp: {formatCurrency(s.expected_cash)}
                          </div>
                          <div className="text-base-content/60">
                            Act: {s.actual_cash !== null ? formatCurrency(s.actual_cash) : "Pending"}
                          </div>
                        </td>
                        <td className="px-4 py-3 text-right font-extrabold tabular-nums">
                          {diff === null || diff === undefined ? (
                            "—"
                          ) : (
                            <span
                              className={
                                diff < 0
                                  ? "text-rose-600"
                                  : diff > 0
                                  ? "text-emerald-600"
                                  : "text-base-content/75"
                              }
                            >
                              {diff > 0 ? "+" : ""}
                              {formatCurrency(diff)}
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <PosStatusBadge status={s.status} />
                        </td>
                        <td className="px-4 py-3 text-right whitespace-nowrap">
                          <div className="flex items-center justify-end gap-1.5">
                            <div className="tooltip tooltip-left" data-tip="View X/Z Cash Summary">
                              <button
                                type="button"
                                onClick={() => setCloseShiftTarget({ session: s, readOnly: true })}
                                className="p-2 rounded-xl hover:bg-base-200 text-base-content/75 cursor-pointer"
                                aria-label="View Summary"
                              >
                                <Eye className="w-4 h-4" />
                              </button>
                            </div>
                            {isOpen && (
                              <>
                                <div
                                  className="tooltip tooltip-left tooltip-primary"
                                  data-tip="Close & Reconcile Till"
                                >
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setCloseShiftTarget({ session: s, readOnly: false })
                                    }
                                    className="px-2.5 py-1.5 rounded-xl bg-indigo-500/10 text-indigo-700 hover:bg-indigo-500/20 text-xs font-bold flex items-center gap-1 cursor-pointer"
                                    aria-label="Close & Reconcile Till"
                                  >
                                    <LockKeyhole className="w-3.5 h-3.5" />
                                    Close Shift
                                  </button>
                                </div>
                                <div
                                  className="tooltip tooltip-left tooltip-error"
                                  data-tip="Cancel Unused Shift"
                                >
                                  <button
                                    type="button"
                                    onClick={() => setConfirmAction({ type: "cancel_ses", item: s })}
                                    className="p-2 rounded-xl hover:bg-rose-500/10 text-rose-500 cursor-pointer"
                                    aria-label="Cancel Unused Shift"
                                  >
                                    <XCircle className="w-4 h-4" />
                                  </button>
                                </div>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )
      ) : registers.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-base-300 bg-base-100 p-12 text-center">
          <Monitor className="w-10 h-10 text-base-content/25 mx-auto mb-3" />
          <h4 className="text-base font-bold text-base-content">No POS billing counters configured</h4>
          <Button
            className="mt-4"
            variant="clip-six"
            size="sm"
            icon={Plus}
            onClick={() => setRegModal({ open: true, data: null })}
          >
            Create POS Counter
          </Button>
        </div>
      ) : (
        <div className="rounded-3xl border border-base-300 bg-base-100 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-base-200/50 border-b border-base-300 text-[11px] font-bold uppercase tracking-wider text-base-content/60">
                <tr>
                  <th className="px-4 py-3 text-left">Code</th>
                  <th className="px-4 py-3 text-left">Counter Name</th>
                  <th className="px-4 py-3 text-left">Stock Location / Branch</th>
                  <th className="px-4 py-3 text-left">Live Shift</th>
                  <th className="px-4 py-3 text-left">Status / Default</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-base-200">
                {registers.map((r) => (
                  <tr key={r.id} className="hover:bg-base-200/35 transition-colors">
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span className={POS_CODE_BADGE_CLASS}>{r.register_code}</span>
                    </td>
                    <td className="px-4 py-3 font-bold text-base-content">{r.register_name}</td>
                    <td className="px-4 py-3 text-xs">
                      <div className="font-semibold text-base-content">{r.location_name || "—"}</div>
                      <div className="text-base-content/55">{r.branch_name || "Default Branch"}</div>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      {r.active_session_id ? (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                          {r.active_session_number}
                        </span>
                      ) : (
                        <span className="text-xs text-base-content/50">No open shift</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <div className="tooltip tooltip-right" data-tip="Toggle Active / Inactive">
                          <button
                            type="button"
                            onClick={async () => {
                              try {
                                await updateRegStatus.mutateAsync({
                                  id: r.id,
                                  is_active: !r.is_active,
                                });
                                toast.success("Counter status updated");
                                refetchRegStats();
                              } catch (err) {
                                toast.error(extractPosError(err));
                              }
                            }}
                            className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border cursor-pointer ${
                              r.is_active
                                ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                : "bg-slate-100 text-slate-600 border-slate-200"
                            }`}
                          >
                            {r.is_active ? "Active" : "Inactive"}
                          </button>
                        </div>
                        {r.is_default ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/15 text-amber-700 border border-amber-500/25">
                            <Star className="w-3 h-3 fill-current" /> Default
                          </span>
                        ) : (
                          r.is_active && (
                            <button
                              type="button"
                              onClick={async () => {
                                try {
                                  await setDefaultReg.mutateAsync(r.id);
                                  toast.success(`${r.register_name} set as default counter`);
                                } catch (err) {
                                  toast.error(extractPosError(err));
                                }
                              }}
                              className="text-[11px] font-semibold text-base-content/55 hover:text-amber-600 cursor-pointer"
                            >
                              Set Default
                            </button>
                          )
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <div className="flex items-center justify-end gap-1.5">
                        {!r.active_session_id && r.is_active && (
                          <div className="tooltip tooltip-left tooltip-primary" data-tip="Open Cashier Shift">
                            <button
                              type="button"
                              onClick={() =>
                                setOpenShiftModal({ open: true, registerId: String(r.id) })
                              }
                              className="px-2.5 py-1.5 rounded-xl bg-emerald-500/10 text-emerald-700 hover:bg-emerald-500/20 text-xs font-bold flex items-center gap-1 cursor-pointer"
                              aria-label="Open Cashier Shift"
                            >
                              <Play className="w-3.5 h-3.5" />
                              Open
                            </button>
                          </div>
                        )}
                        <div className="tooltip tooltip-left tooltip-primary" data-tip="Edit Counter">
                          <button
                            type="button"
                            onClick={() => setRegModal({ open: true, data: r })}
                            className="p-2 rounded-xl hover:bg-base-200 text-base-content/75 cursor-pointer"
                            aria-label="Edit Counter"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                        </div>
                        {!r.is_default && (
                          <div className="tooltip tooltip-left tooltip-error" data-tip="Delete Counter">
                            <button
                              type="button"
                              onClick={() => setConfirmAction({ type: "delete_reg", item: r })}
                              className="p-2 rounded-xl hover:bg-rose-500/10 text-rose-500 cursor-pointer"
                              aria-label="Delete Counter"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
        )}
      </AnimatedTabContent>

      <Pagination
        page={activeMeta.page}
        limit={activeMeta.limit}
        total={activeMeta.total}
        totalPages={activeMeta.totalPages}
        onPageChange={setPage}
        onLimitChange={(next) => {
          setLimit(next);
          setPage(1);
        }}
      />

      <PosRegisterModal
        isOpen={regModal.open}
        initialData={regModal.data}
        defaultCompanyId={activeCompanyScope ? String(activeCompanyScope) : ""}
        saving={createReg.isPending || updateReg.isPending}
        onClose={() => setRegModal({ open: false, data: null })}
        onSubmit={handleSaveRegister}
      />

      <OpenPosSessionModal
        isOpen={openShiftModal.open}
        defaultRegisterId={openShiftModal.registerId}
        defaultCompanyId={activeCompanyScope ? String(activeCompanyScope) : ""}
        saving={openSession.isPending}
        onClose={() => setOpenShiftModal({ open: false, registerId: "" })}
        onSubmit={handleOpenShift}
      />

      <ClosePosSessionModal
        isOpen={Boolean(closeShiftTarget.session)}
        session={closeShiftTarget.session}
        readOnly={closeShiftTarget.readOnly}
        saving={closeSession.isPending}
        onClose={() => setCloseShiftTarget({ session: null, readOnly: false })}
        onSubmit={handleCloseShift}
      />

      <PosConfirmActionModal
        isOpen={Boolean(confirmAction)}
        title={
          confirmAction?.type === "delete_reg"
            ? "Delete POS Counter"
            : "Cancel Open Shift Session"
        }
        description={
          confirmAction?.type === "delete_reg"
            ? `Delete counter ${confirmAction?.item?.register_name}? Counters with shift or sale history cannot be removed.`
            : `Cancel shift ${confirmAction?.item?.session_number}? Only sessions with zero bills can be cancelled.`
        }
        highlightCode={confirmAction?.item?.register_code || confirmAction?.item?.session_number}
        confirmLabel={confirmAction?.type === "delete_reg" ? "Delete Counter" : "Cancel Shift"}
        tone="danger"
        loading={deleteReg.isPending || cancelSession.isPending}
        onClose={() => setConfirmAction(null)}
        onConfirm={handleConfirmExecute}
      />
    </div>
  );
}
