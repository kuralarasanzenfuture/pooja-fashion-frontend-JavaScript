import { useState, useMemo } from "react";
import {
  FileSpreadsheet,
  Plus,
  Banknote,
  RotateCcw,
  Download,
  Printer,
  FilterX,
} from "lucide-react";
import { Button } from "../../../common/components/ui/buttons/index.js";
import MasterFilterDropdown from "../../../common/components/ui/dropdown/MasterFilterDropdown.jsx";
import { toast } from "../../../common/components/toast/index.js";
import {
  useSupplierStatement,
  useReverseSupplierTransaction,
} from "../hooks/useSupplierTransactions.js";
import SupplierTransactionReverseModal from "./SupplierTransactionReverseModal.jsx";
import {
  SUPPLIER_TX_META,
  formatCurrency,
  formatDateTime,
  extractSupplierError,
} from "../utils/supplierHelper.js";

export default function SupplierStatementPanel({
  supplierId,
  onPostTransaction,
  onPaySupplier,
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

  const { data: stmtResp, isLoading, refetch } = useSupplierStatement(supplierId, queryParams, {
    enabled: Boolean(supplierId),
  });
  const reverseMut = useReverseSupplierTransaction();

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
      "Credit (Payable +)",
      "Debit (Paid -)",
      "Running Payable",
    ];
    const rows = entries.map((e) => [
      e.transaction_date || "",
      e.transaction_no || "",
      e.transaction_type || "",
      e.reference_no || "",
      `"${String(e.description || "").replace(/"/g, '""')}"`,
      Number(e.credit_amount || 0).toFixed(2),
      Number(e.debit_amount || 0).toFixed(2),
      Number(e.running_balance ?? 0).toFixed(2),
    ]);
    const csv = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `supplier-statement-${stmt.supplier?.supplier_code || supplierId}.csv`;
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
      toast.error(extractSupplierError(err, "Failed to reverse transaction."));
    }
  };

  if (!supplierId) {
    return (
      <div className="p-12 rounded-3xl border border-base-300 bg-base-100 text-center text-base-content/55">
        <FileSpreadsheet className="w-10 h-10 mx-auto mb-2 opacity-35" />
        <p className="text-sm font-bold">
          Select a supplier to view chronological payables statement.
        </p>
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
              label="Entry Type"
              value={txType}
              options={[
                { value: "", label: "All Types" },
                ...Object.entries(SUPPLIER_TX_META).map(([k, v]) => ({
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
              className="mt-3.5 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-semibold text-rose-600 hover:bg-rose-500/10 cursor-pointer"
            >
              <FilterX className="w-3.5 h-3.5" /> Reset
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" icon={Download} onClick={handleExportCsv}>
            Export CSV
          </Button>
          <Button variant="outline" size="sm" icon={Printer} onClick={() => window.print()}>
            Print
          </Button>
          {onPostTransaction && (
            <Button variant="outline" size="sm" icon={Plus} onClick={onPostTransaction}>
              Post Bill / Entry
            </Button>
          )}
          {onPaySupplier && (
            <Button variant="clip-six" size="sm" icon={Banknote} onClick={onPaySupplier}>
              Pay Supplier
            </Button>
          )}
        </div>
      </div>

      {/* Period KPI Strip (Credit - Debit Payable Convention) */}
      {stmt && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="p-4 rounded-2xl bg-base-100 border border-base-300">
            <span className="text-[11px] font-bold uppercase text-base-content/50 block">
              Opening Brought Forward
            </span>
            <span className="font-mono font-black text-base text-base-content mt-1 block">
              {formatCurrency(Math.abs(stmt.opening_balance || 0))}{" "}
              <span className="text-xs font-semibold">
                {stmt.opening_balance > 0 ? "Cr" : stmt.opening_balance < 0 ? "Adv" : ""}
              </span>
            </span>
          </div>
          <div className="p-4 rounded-2xl bg-base-100 border border-base-300">
            <span className="text-[11px] font-bold uppercase text-base-content/50 block">
              Period Purchases (Cr)
            </span>
            <span className="font-mono font-black text-base text-rose-600 dark:text-rose-400 mt-1 block">
              + {formatCurrency(stmt.period_credit || 0)}
            </span>
          </div>
          <div className="p-4 rounded-2xl bg-base-100 border border-base-300">
            <span className="text-[11px] font-bold uppercase text-base-content/50 block">
              Period Paid / Ret (Dr)
            </span>
            <span className="font-mono font-black text-base text-emerald-600 dark:text-emerald-400 mt-1 block">
              - {formatCurrency(stmt.period_debit || 0)}
            </span>
          </div>
          <div className="p-4 rounded-2xl bg-primary/5 border border-primary/25">
            <span className="text-[11px] font-bold uppercase text-primary block">
              Closing Net Payable
            </span>
            <span
              className={`font-mono font-black text-lg mt-1 block ${
                Number(stmt.closing_balance || 0) > 0
                  ? "text-rose-600 dark:text-rose-400"
                  : Number(stmt.closing_balance || 0) < 0
                  ? "text-emerald-600 dark:text-emerald-400"
                  : "text-base-content"
              }`}
            >
              {formatCurrency(Math.abs(stmt.closing_balance || 0))}{" "}
              <span className="text-xs">
                {Number(stmt.closing_balance || 0) > 0
                  ? "Cr (Pay)"
                  : Number(stmt.closing_balance || 0) < 0
                  ? "Dr (Adv)"
                  : "Settled"}
              </span>
            </span>
          </div>
        </div>
      )}

      {/* Statement Table */}
      <div className="bg-base-100 rounded-2xl border border-base-300 overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-base-200 bg-base-200/50 text-[11px] font-bold uppercase tracking-wider text-base-content/60">
                <th className="py-3 px-4">Date</th>
                <th className="py-3 px-4">Txn No</th>
                <th className="py-3 px-4">Type</th>
                <th className="py-3 px-4">Reference / Description</th>
                <th className="py-3 px-4 text-right">Credit (Payable +)</th>
                <th className="py-3 px-4 text-right">Debit (Paid -)</th>
                <th className="py-3 px-4 text-right">Running Payable</th>
                <th className="py-3 px-4 text-right">Reverse</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-base-200/75 text-xs">
              {isLoading ? (
                <tr>
                  <td colSpan={8} className="py-10 text-center">
                    <span className="loading loading-spinner loading-md text-primary" />
                  </td>
                </tr>
              ) : entries.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-10 text-center text-base-content/50">
                    No supplier ledger entries match the selected filters.
                  </td>
                </tr>
              ) : (
                entries.map((entry) => {
                  const meta = SUPPLIER_TX_META[entry.transaction_type] || {
                    label: entry.transaction_type,
                    badge: "bg-base-200 text-base-content",
                  };
                  const isReversal = entry.reference_type === "transaction_reversal";
                  const runBal = Number(entry.running_balance ?? 0);
                  return (
                    <tr key={entry.id} className="hover:bg-base-200/45 transition-colors">
                      <td className="py-3 px-4 whitespace-nowrap font-medium text-base-content/80">
                        {formatDateTime(entry.transaction_date || entry.created_at)}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap font-mono font-bold text-primary">
                        {entry.transaction_no}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${meta.badge}`}
                        >
                          {meta.label}
                        </span>
                      </td>
                      <td className="py-3 px-4 max-w-[260px]">
                        {entry.reference_no && (
                          <span className="font-mono text-[11px] font-bold text-base-content block">
                            Ref: {entry.reference_no}
                          </span>
                        )}
                        <span className="text-base-content/70 line-clamp-2">
                          {entry.description || "—"}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-bold text-rose-600 dark:text-rose-400 whitespace-nowrap">
                        {Number(entry.credit_amount || 0) > 0
                          ? formatCurrency(entry.credit_amount)
                          : "—"}
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-bold text-emerald-600 dark:text-emerald-400 whitespace-nowrap">
                        {Number(entry.debit_amount || 0) > 0
                          ? formatCurrency(entry.debit_amount)
                          : "—"}
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-black whitespace-nowrap">
                        <span
                          className={
                            runBal > 0
                              ? "text-rose-600"
                              : runBal < 0
                              ? "text-emerald-600"
                              : "text-base-content"
                          }
                        >
                          {formatCurrency(Math.abs(runBal))}{" "}
                          <span className="text-[10px]">
                            {runBal > 0 ? "Cr" : runBal < 0 ? "Adv" : ""}
                          </span>
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        {!isReversal && (
                          <div className="tooltip tooltip-left" data-tip="Reverse Entry">
                            <button
                              type="button"
                              onClick={() => setReverseTarget(entry)}
                              className="p-1.5 rounded-lg hover:bg-amber-500/15 text-base-content/50 hover:text-amber-600 cursor-pointer"
                              aria-label="Reverse transaction"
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

      <SupplierTransactionReverseModal
        isOpen={Boolean(reverseTarget)}
        transaction={reverseTarget}
        reversing={reverseMut.isPending}
        onClose={() => setReverseTarget(null)}
        onConfirm={handleConfirmReverse}
      />
    </div>
  );
}

