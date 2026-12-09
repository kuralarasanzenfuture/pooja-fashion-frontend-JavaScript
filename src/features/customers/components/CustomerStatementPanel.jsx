import { useState, useMemo } from "react";
import {
  FileSpreadsheet,
  Plus,
  CreditCard,
  RotateCcw,
  Download,
  Printer,
  FilterX,
} from "lucide-react";
import { Button } from "../../../common/components/ui/buttons/index.js";
import MasterFilterDropdown from "../../../common/components/ui/dropdown/MasterFilterDropdown.jsx";
import { toast } from "../../../common/components/toast/index.js";
import {
  useCustomerStatement,
  useReverseCustomerTransaction,
} from "../hooks/useCustomerTransactions.js";
import CustomerTransactionReverseModal from "./CustomerTransactionReverseModal.jsx";
import {
  TRANSACTION_TYPE_META,
  formatCurrency,
  formatDateTime,
  extractCustomerError,
} from "../utils/customerHelper.js";

export default function CustomerStatementPanel({
  customerId,
  onPostTransaction,
  onCollectReceipt,
}) {
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [txType, setTxType] = useState("");
  const [reverseTarget, setReverseTarget] = useState(null);

  const queryParams = useMemo(() => {
    const p = {};
    if (fromDate) p.from_date = fromDate;
    if (toDate) p.to_date = `${toDate}T23:59:59.999Z`;
    if (txType) p.transaction_type = txType;
    return p;
  }, [fromDate, toDate, txType]);

  const { data: stmtResp, isLoading, refetch } = useCustomerStatement(customerId, queryParams, {
    enabled: Boolean(customerId),
  });
  const reverseMut = useReverseCustomerTransaction();

  const stmt = stmtResp?.data || stmtResp || null;
  const entries = Array.isArray(stmt?.entries) ? stmt.entries : [];

  const handleExportCsv = () => {
    if (!stmt) return;
    const headers = [
      "Date",
      "Txn No",
      "Type",
      "Ref No",
      "Description",
      "Debit",
      "Credit",
      "Running Balance",
    ];
    const rows = entries.map((e) => [
      e.transaction_date || "",
      e.transaction_no || "",
      e.transaction_type || "",
      e.reference_no || "",
      `"${String(e.description || "").replace(/"/g, '""')}"`,
      Number(e.debit_amount || 0).toFixed(2),
      Number(e.credit_amount || 0).toFixed(2),
      Number(e.running_balance ?? 0).toFixed(2),
    ]);
    const csv = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `statement-${stmt.customer?.customer_code || customerId}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleConfirmReverse = async (data) => {
    if (!reverseTarget) return;
    try {
      await reverseMut.mutateAsync({ id: reverseTarget.id, data });
      toast.success(`Posted reversal for ${reverseTarget.transaction_no}.`);
      setReverseTarget(null);
      refetch();
    } catch (err) {
      toast.error(extractCustomerError(err, "Failed to reverse transaction."));
    }
  };

  if (!customerId) {
    return (
      <div className="p-12 rounded-3xl border border-base-300 bg-base-100 text-center text-base-content/55">
        <FileSpreadsheet className="w-10 h-10 mx-auto mb-2 opacity-35" />
        <p className="text-sm font-bold">Select a customer to view chronological khata statement.</p>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Actions & Filters */}
      <div className="rounded-2xl border border-base-300 bg-base-200/35 p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <div>
            <label className="block text-[10px] font-bold uppercase text-base-content/50 mb-0.5">
              From Date
            </label>
            <input
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              className="px-3 py-1.5 rounded-xl bg-base-100 border border-base-300 text-xs font-medium"
            />
          </div>
          <div>
            <label className="block text-[10px] font-bold uppercase text-base-content/50 mb-0.5">
              To Date
            </label>
            <input
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              className="px-3 py-1.5 rounded-xl bg-base-100 border border-base-300 text-xs font-medium"
            />
          </div>
          <div className="pt-3.5">
            <MasterFilterDropdown
              label="Type"
              value={txType}
              options={[
                { value: "", label: "All Entry Types" },
                ...Object.entries(TRANSACTION_TYPE_META).map(([k, v]) => ({
                  value: k,
                  label: v.label,
                })),
              ]}
              onChange={setTxType}
              minWidth="min-w-[140px]"
            />
          </div>
          {(fromDate || toDate || txType) && (
            <button
              type="button"
              onClick={() => {
                setFromDate("");
                setToDate("");
                setTxType("");
              }}
              className="mt-3.5 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-semibold bg-base-100 border border-base-300 hover:bg-base-200 cursor-pointer"
            >
              <FilterX className="w-3.5 h-3.5" /> Reset
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            icon={Download}
            onClick={handleExportCsv}
            disabled={!stmt || entries.length === 0}
          >
            CSV
          </Button>
          <Button
            variant="outline"
            size="sm"
            icon={Printer}
            onClick={() => window.print()}
            disabled={!stmt}
          >
            Print
          </Button>
          {onPostTransaction && (
            <Button variant="outline" size="sm" icon={Plus} onClick={onPostTransaction}>
              Post Entry
            </Button>
          )}
          {onCollectReceipt && (
            <Button variant="clip-six" size="sm" icon={CreditCard} onClick={onCollectReceipt}>
              Collect Payment
            </Button>
          )}
        </div>
      </div>

      {/* Period Summary KPIs */}
      {stmt && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="p-4 rounded-2xl bg-base-100 border border-base-300">
            <span className="text-[11px] font-bold uppercase text-base-content/55 block">
              Opening Balance
            </span>
            <span className="text-lg font-black font-mono text-base-content mt-1 block">
              {formatCurrency(stmt.opening_balance)}
            </span>
          </div>
          <div className="p-4 rounded-2xl bg-base-100 border border-base-300">
            <span className="text-[11px] font-bold uppercase text-base-content/55 block">
              Period Debits (+)
            </span>
            <span className="text-lg font-black font-mono text-rose-600 mt-1 block">
              {formatCurrency(stmt.period_debit)}
            </span>
          </div>
          <div className="p-4 rounded-2xl bg-base-100 border border-base-300">
            <span className="text-[11px] font-bold uppercase text-base-content/55 block">
              Period Credits (-)
            </span>
            <span className="text-lg font-black font-mono text-emerald-600 mt-1 block">
              {formatCurrency(stmt.period_credit)}
            </span>
          </div>
          <div className="p-4 rounded-2xl bg-primary/5 border border-primary/25">
            <span className="text-[11px] font-bold uppercase text-primary block">
              Closing Balance
            </span>
            <span
              className={`text-lg font-black font-mono mt-1 block ${
                Number(stmt.closing_balance) > 0
                  ? "text-rose-600"
                  : Number(stmt.closing_balance) < 0
                  ? "text-emerald-600"
                  : "text-base-content"
              }`}
            >
              {formatCurrency(Math.abs(stmt.closing_balance))}{" "}
              <span className="text-xs">
                {Number(stmt.closing_balance) > 0
                  ? "Dr"
                  : Number(stmt.closing_balance) < 0
                  ? "Cr"
                  : ""}
              </span>
            </span>
          </div>
        </div>
      )}

      {/* Statement Table */}
      <div className="bg-base-100 rounded-2xl border border-base-200 overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-base-200 bg-base-200/50 text-[11px] font-bold uppercase tracking-wider text-base-content/60">
                <th className="py-3 px-4">Date</th>
                <th className="py-3 px-4">Txn No</th>
                <th className="py-3 px-4">Type & Narration</th>
                <th className="py-3 px-4 text-right">Debit (+)</th>
                <th className="py-3 px-4 text-right">Credit (-)</th>
                <th className="py-3 px-4 text-right">Running Balance</th>
                <th className="py-3 px-4 text-right w-20">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-base-200/80 text-xs">
              {isLoading ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center">
                    <span className="loading loading-spinner loading-md text-primary" />
                  </td>
                </tr>
              ) : entries.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-base-content/50">
                    No ledger entries posted in this period.
                  </td>
                </tr>
              ) : (
                entries.map((entry) => {
                  const typeCfg = TRANSACTION_TYPE_META[entry.transaction_type] || {
                    label: entry.transaction_type,
                    badge: "bg-base-200 text-base-content",
                  };
                  const rb = Number(entry.running_balance ?? 0);
                  const isReversal = entry.reference_type === "customer_transaction_reversal";

                  return (
                    <tr key={entry.id} className="hover:bg-base-200/40">
                      <td className="py-3 px-4 whitespace-nowrap text-base-content/75">
                        {formatDateTime(entry.transaction_date)}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span className="font-mono font-bold text-primary">
                          {entry.transaction_no}
                        </span>
                        {entry.reference_no && (
                          <span className="block text-[10px] font-mono text-base-content/50">
                            Ref: {entry.reference_no}
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`inline-block px-2 py-0.5 rounded-md text-[10px] font-bold border ${typeCfg.badge}`}
                        >
                          {typeCfg.label}
                        </span>
                        {entry.description && (
                          <p className="text-xs text-base-content/75 mt-1">{entry.description}</p>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-bold text-rose-600 whitespace-nowrap">
                        {Number(entry.debit_amount) > 0 ? formatCurrency(entry.debit_amount) : "—"}
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-bold text-emerald-600 whitespace-nowrap">
                        {Number(entry.credit_amount) > 0 ? formatCurrency(entry.credit_amount) : "—"}
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-black whitespace-nowrap">
                        <span className={rb > 0 ? "text-rose-600" : rb < 0 ? "text-emerald-600" : ""}>
                          {formatCurrency(Math.abs(rb))} {rb > 0 ? "Dr" : rb < 0 ? "Cr" : ""}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right">
                        {!isReversal && (
                          <div className="tooltip tooltip-left" data-tip="Reverse Entry">
                            <button
                              type="button"
                              onClick={() => setReverseTarget(entry)}
                              className="p-1.5 rounded-lg hover:bg-amber-500/10 text-base-content/55 hover:text-amber-600 cursor-pointer"
                              aria-label="Reverse entry"
                            >
                              <RotateCcw className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      <CustomerTransactionReverseModal
        isOpen={Boolean(reverseTarget)}
        transaction={reverseTarget}
        isReversing={reverseMut.isPending}
        onClose={() => setReverseTarget(null)}
        onConfirm={handleConfirmReverse}
      />
    </div>
  );
}

