import { useState, useMemo } from "react";
import { useSelector } from "react-redux";
import { X, Clock, Lock, Save, AlertCircle, Wallet, Loader2 } from "lucide-react";
import { Button } from "../../../common/components/ui/buttons/index.js";
import { useModalAnimation } from "../../../common/hooks/useModalAnimation.js";
import { CompanySelect } from "../../company/components/index.js";
import FormSelect from "../../product-masters/products/components/FormSelect.jsx";
import { StockNumberInput, StockTextInput } from "../../stock/components/StockFormInput.jsx";
import { useAllPosRegisters } from "../hooks/usePosRegisters.js";
import { usePosSessionSummary } from "../hooks/usePosSessions.js";
import PosStatusBadge, { PaymentMethodTypeBadge } from "./PosStatusBadge.jsx";
import {
  POS_CODE_BADGE_CLASS,
  extractEntity,
  extractList,
  formatCurrency,
  formatDateTime,
} from "../utils/posHelper.js";

export function OpenPosSessionModal(props) {
  const { isOpen = false, defaultRegisterId = "", onClose } = props;
  const { isRendered, handleClose, backdropClasses, cardClasses } = useModalAnimation(
    isOpen,
    onClose
  );
  if (!isRendered) return null;

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center p-4 ${backdropClasses}`}
      role="dialog"
      aria-modal="true"
    >
      <div
        className={`w-full max-w-lg bg-base-100 rounded-3xl shadow-2xl border border-base-300 overflow-hidden flex flex-col max-h-[90vh] ${cardClasses}`}
      >
        <OpenSessionBody
          key={`open-ses-${defaultRegisterId || ""}-${props.defaultCompanyId || ""}`}
          {...props}
          handleClose={handleClose}
        />
      </div>
    </div>
  );
}

function OpenSessionBody({
  defaultCompanyId = "",
  defaultRegisterId = "",
  saving = false,
  handleClose,
  onSubmit,
}) {
  const user = useSelector((state) => state.auth?.user);
  const roleCode = String(user?.roleCode || user?.role || "").toUpperCase();
  const userCompanyId = user?.companyId || user?.company_id || "";
  const canSelectCompany =
    (roleCode === "SUPERADMIN" || roleCode === "SUPER_ADMIN" || roleCode === "ADMIN") &&
    !userCompanyId;

  const [companyId, setCompanyId] = useState(
    String(defaultCompanyId || userCompanyId || "")
  );
  const [registerId, setRegisterId] = useState(defaultRegisterId ? String(defaultRegisterId) : "");
  const [openingCash, setOpeningCash] = useState("0");
  const [openingNotes, setOpeningNotes] = useState("");
  const [error, setError] = useState("");

  const activeCompanyId = companyId || userCompanyId || defaultCompanyId || "";
  const { data: regResp } = useAllPosRegisters({
    is_active: true,
    ...(activeCompanyId ? { company_id: Number(activeCompanyId) } : {}),
  });
  const registers = useMemo(() => extractList(regResp), [regResp]);
  const registerOptions = useMemo(
    () =>
      registers.map((r) => ({
        value: String(r.id),
        label: `${r.register_name} (${r.register_code})`,
        sub: r.active_session_id
          ? `Open Session: ${r.active_session_number}`
          : r.location_name || "Ready to open",
      })),
    [registers]
  );

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (!registerId) {
      setError("Please select a POS register counter to open a cashier shift.");
      return;
    }
    const cash = Number(openingCash || 0);
    if (Number.isNaN(cash) || cash < 0) {
      setError("Opening float cash cannot be negative.");
      return;
    }
    await onSubmit?.(
      {
        ...(canSelectCompany && companyId ? { company_id: Number(companyId) } : {}),
        pos_register_id: Number(registerId),
        opening_cash: cash,
        ...(openingNotes.trim() ? { opening_notes: openingNotes.trim() } : {}),
      },
      handleClose
    );
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col flex-1 min-h-0">
      <div className="px-6 py-4 bg-gradient-to-r from-emerald-500/10 via-teal-500/5 to-transparent border-b border-base-200 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-2xl bg-gradient-to-br from-emerald-600 to-teal-600 text-white shadow-md">
            <Clock className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-base font-black text-base-content">Open Cashier Shift</h3>
              <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200">
                <Lock className="w-3 h-3" /> Auto Session #
              </span>
            </div>
            <p className="text-xs text-base-content/60">
              Declare opening till float & bind your shift to a billing terminal
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleClose}
          className="p-2 rounded-xl hover:bg-base-200 text-base-content/60"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="p-6 space-y-4 overflow-y-auto">
        {error && (
          <div className="p-3 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-rose-600 text-xs font-semibold flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {canSelectCompany && (
          <CompanySelect
            label="Company"
            value={companyId}
            onChange={(val) => {
              setCompanyId(val);
              setRegisterId("");
            }}
          />
        )}

        <FormSelect
          label="POS Billing Counter"
          required
          value={registerId}
          onChange={setRegisterId}
          options={registerOptions}
          placeholder="Select billing counter..."
          searchable
          size="sm"
        />

        <StockNumberInput
          label="Opening Drawer Cash Float"
          prefix="₹"
          min={0}
          step="0.01"
          tone="emerald"
          size="sm"
          value={openingCash}
          onChange={setOpeningCash}
        />

        <StockTextInput
          label="Opening Shift Notes"
          size="sm"
          value={openingNotes}
          onChange={setOpeningNotes}
          placeholder="Morning shift handover / denomination count..."
        />
      </div>

      <div className="px-6 py-4 bg-base-200/40 border-t border-base-200 flex items-center justify-end gap-2">
        <Button type="button" variant="ghost" size="sm" onClick={handleClose} disabled={saving}>
          Cancel
        </Button>
        <Button type="submit" variant="clip-six" size="sm" icon={Save} loading={saving}>
          Open Shift Session
        </Button>
      </div>
    </form>
  );
}

export function ClosePosSessionModal({
  isOpen = false,
  session = null,
  readOnly = false,
  saving = false,
  onClose,
  onSubmit,
}) {
  const { isRendered, handleClose, backdropClasses, cardClasses } = useModalAnimation(
    isOpen,
    onClose
  );
  if (!isRendered || !session?.id) return null;

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center p-4 ${backdropClasses}`}
      role="dialog"
      aria-modal="true"
    >
      <div
        className={`w-full max-w-2xl bg-base-100 rounded-3xl shadow-2xl border border-base-300 overflow-hidden flex flex-col max-h-[90vh] ${cardClasses}`}
      >
        <CloseSessionBody
          key={`close-ses-${session.id}`}
          session={session}
          readOnly={readOnly}
          saving={saving}
          handleClose={handleClose}
          onSubmit={onSubmit}
        />
      </div>
    </div>
  );
}

function CloseSessionBody({ session, readOnly, saving, handleClose, onSubmit }) {
  const { data: sumResp, isLoading } = usePosSessionSummary(session.id);
  const payload = extractEntity(sumResp) || {};
  const sesDoc = payload.session || session;
  const summary = payload.summary || {};

  const expectedCash = Number(summary.expected_cash ?? sesDoc.expected_cash ?? 0);
  const [actualCash, setActualCash] = useState(
    sesDoc.actual_cash !== null && sesDoc.actual_cash !== undefined
      ? String(sesDoc.actual_cash)
      : ""
  );
  const [closingNotes, setClosingNotes] = useState(sesDoc.closing_notes || "");
  const [error, setError] = useState("");

  const displayedActual = actualCash !== "" ? Number(actualCash) : expectedCash;
  const variance = Number((displayedActual - expectedCash).toFixed(2));
  const breakdown = Array.isArray(summary.payment_breakdown) ? summary.payment_breakdown : [];

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (readOnly) {
      handleClose();
      return;
    }
    setError("");
    const parsed = Number(actualCash !== "" ? actualCash : expectedCash);
    if (Number.isNaN(parsed) || parsed < 0) {
      setError("Enter a valid non-negative counted drawer cash amount.");
      return;
    }
    await onSubmit?.(
      {
        id: session.id,
        data: {
          actual_cash: parsed,
          ...(closingNotes.trim() ? { closing_notes: closingNotes.trim() } : {}),
        },
      },
      handleClose
    );
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col flex-1 min-h-0">
      <div className="px-6 py-4 bg-gradient-to-r from-indigo-500/10 via-amber-500/5 to-transparent border-b border-base-200 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-2xl bg-indigo-600/15 text-indigo-600 border border-indigo-500/20">
            <Wallet className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-base font-black text-base-content">
                {readOnly ? "Shift X/Z Report & Drawer Summary" : "Close & Reconcile POS Shift"}
              </h3>
              <span className={POS_CODE_BADGE_CLASS}>{sesDoc.session_number}</span>
              <PosStatusBadge status={sesDoc.status} />
            </div>
            <p className="text-xs text-base-content/60">
              {sesDoc.register_name} • Opened {formatDateTime(sesDoc.opened_at)}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleClose}
          className="p-2 rounded-xl hover:bg-base-200 text-base-content/60"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="p-6 overflow-y-auto space-y-5 flex-1">
        {error && (
          <div className="p-3 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-rose-600 text-xs font-semibold flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {isLoading ? (
          <div className="py-10 flex items-center justify-center gap-2 text-sm text-base-content/60">
            <Loader2 className="w-5 h-5 animate-spin text-indigo-600" />
            <span>Calculating cash drawer summary...</span>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="p-3.5 rounded-2xl bg-base-200/50 border border-base-300">
                <span className="text-[10px] font-bold uppercase text-base-content/55 block">
                  Opening Cash
                </span>
                <span className="text-base font-extrabold tabular-nums">
                  {formatCurrency(summary.opening_cash ?? sesDoc.opening_cash ?? 0)}
                </span>
              </div>
              <div className="p-3.5 rounded-2xl bg-emerald-500/5 border border-emerald-500/20">
                <span className="text-[10px] font-bold uppercase text-emerald-700/80 block">
                  Cash Sales (+)
                </span>
                <span className="text-base font-extrabold text-emerald-700 tabular-nums">
                  {formatCurrency(summary.cash_sales ?? 0)}
                </span>
              </div>
              <div className="p-3.5 rounded-2xl bg-rose-500/5 border border-rose-500/20">
                <span className="text-[10px] font-bold uppercase text-rose-700/80 block">
                  Cash Refunds (-)
                </span>
                <span className="text-base font-extrabold text-rose-700 tabular-nums">
                  {formatCurrency(summary.cash_refunds ?? 0)}
                </span>
              </div>
              <div className="p-3.5 rounded-2xl bg-indigo-500/10 border border-indigo-500/25">
                <span className="text-[10px] font-bold uppercase text-indigo-700/80 block">
                  Expected Till
                </span>
                <span className="text-base font-black text-indigo-700 dark:text-indigo-300 tabular-nums">
                  {formatCurrency(expectedCash)}
                </span>
              </div>
            </div>

            {breakdown.length > 0 && (
              <div className="rounded-2xl border border-base-300 overflow-hidden">
                <div className="px-4 py-2.5 bg-base-200/60 border-b border-base-300 text-xs font-extrabold uppercase tracking-wider text-base-content/65">
                  Collection Breakdown by Tender ({summary.posted_sales_count ?? 0} Posted Bills •{" "}
                  {summary.held_sales_count ?? 0} Held)
                </div>
                <table className="w-full text-sm">
                  <tbody className="divide-y divide-base-200">
                    {breakdown.map((p) => (
                      <tr key={p.payment_method_id}>
                        <td className="px-4 py-2.5">
                          <span className="font-bold text-base-content">{p.method_name}</span>
                        </td>
                        <td className="px-4 py-2.5">
                          <PaymentMethodTypeBadge type={p.method_type} />
                        </td>
                        <td className="px-4 py-2.5 text-right text-xs text-base-content/60">
                          {p.payment_count} txns
                        </td>
                        <td className="px-4 py-2.5 text-right font-extrabold tabular-nums">
                          {formatCurrency(p.total_amount)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {!readOnly ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-base-200">
                <StockNumberInput
                  label="Actual Counted Cash"
                  required
                  prefix="₹"
                  min={0}
                  step="0.01"
                  hint={`Variance: ${variance >= 0 ? "+" : ""}${formatCurrency(variance)}`}
                  tone={variance < 0 ? "rose" : variance > 0 ? "emerald" : "primary"}
                  size="sm"
                  placeholder={String(expectedCash)}
                  value={actualCash}
                  onChange={setActualCash}
                />
                <StockTextInput
                  label="Closing Handover Notes"
                  size="sm"
                  value={closingNotes}
                  onChange={setClosingNotes}
                  placeholder="Cash dropped in safe / shift variance note..."
                />
              </div>
            ) : (
              <div className="p-4 rounded-2xl bg-base-200/50 border border-base-300 flex items-center justify-between text-sm">
                <span className="font-bold text-base-content/75">Counted Closing Cash:</span>
                <span className="font-black text-base-content tabular-nums">
                  {sesDoc.actual_cash !== null ? formatCurrency(sesDoc.actual_cash) : "—"} (Var:{" "}
                  {sesDoc.cash_difference !== null ? formatCurrency(sesDoc.cash_difference) : "—"})
                </span>
              </div>
            )}
          </>
        )}
      </div>

      <div className="px-6 py-4 bg-base-200/40 border-t border-base-200 flex items-center justify-end gap-2">
        <Button type="button" variant="ghost" size="sm" onClick={handleClose} disabled={saving}>
          {readOnly ? "Close" : "Cancel"}
        </Button>
        {!readOnly && (
          <Button type="submit" variant="clip-six" size="sm" icon={Save} loading={saving}>
            Close & Reconcile Shift
          </Button>
        )}
      </div>
    </form>
  );
}
