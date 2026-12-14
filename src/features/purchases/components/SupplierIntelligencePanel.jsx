import { useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import {
  Award,
  Wallet,
  Coins,
  History,
  RotateCcw,
  ArrowUpRight,
  GitMerge,
  Banknote,
} from "lucide-react";
import { Button } from "../../../common/components/ui/buttons/index.js";
import { SlidingTabs, AnimatedTabContent } from "../../../common/components/tabs/index.js";
import { formatQty } from "../../pos/utils/posHelper.js";
import {
  PAYMENT_METHOD_LABELS,
  formatCompactCurrency,
  formatCurrency,
  formatDate,
} from "../utils/purchaseHelper.js";

const SUPPLIER_TABS = [
  { id: "top10", label: "Top 10 Suppliers", icon: Award },
  { id: "outstanding", label: "Outstanding", icon: Wallet },
  { id: "advances", label: "Advances", icon: Coins },
  { id: "payments", label: "Payment History", icon: History },
  { id: "returns", label: "Returns", icon: RotateCcw },
];

export default function SupplierIntelligencePanel({
  topSuppliers = [],
  supplierOutstanding = [],
  highestOutstanding = null,
  advancePayments = [],
  advanceBalanceSuppliers = [],
  advancesSummary = {},
  paymentHistory = [],
  paymentsSummary = {},
  supplierReturns = [],
  returnsSummary = {},
  onPaySupplier,
  onAllocatePayment,
}) {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState("top10");

  const maxPurchaseValue = useMemo(() => {
    let peak = 0;
    for (const s of topSuppliers) {
      peak = Math.max(peak, Number(s.total_purchase_value || 0));
    }
    return peak || 1;
  }, [topSuppliers]);

  const tabMeta = useMemo(
    () =>
      SUPPLIER_TABS.map((t) => {
        let count = 0;
        if (t.id === "top10") count = topSuppliers.length;
        else if (t.id === "outstanding") count = supplierOutstanding.length;
        else if (t.id === "advances")
          count = advancePayments.length + advanceBalanceSuppliers.length;
        else if (t.id === "payments") count = paymentHistory.length;
        else if (t.id === "returns") count = supplierReturns.length;
        return {
          ...t,
          label: count > 0 ? `${t.label} (${count})` : t.label,
        };
      }),
    [
      topSuppliers.length,
      supplierOutstanding.length,
      advancePayments.length,
      advanceBalanceSuppliers.length,
      paymentHistory.length,
      supplierReturns.length,
    ]
  );

  return (
    <div className="bg-base-100 rounded-xl border border-base-300/80 overflow-hidden">
      <div className="px-5 py-4 border-b border-base-200 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-base-content">Supplier &amp; payable reports</h2>
          <p className="text-xs text-base-content/55 mt-0.5">
            Top 10 vendors, payables, advance credits, payment history, and purchase returns
          </p>
        </div>

        <SlidingTabs
          variant="pill"
          size="xs"
          activeTab={activeTab}
          onChange={setActiveTab}
          tabs={tabMeta}
        />
      </div>

      <AnimatedTabContent activeKey={activeTab} className="p-5">
        {activeTab === "top10" && (
          <div>
            {topSuppliers.length === 0 ? (
              <EmptyState message="No posted purchase invoices recorded to rank top suppliers." />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-base-200 bg-base-200/35 text-xs font-medium text-base-content/60">
                      <th className="py-2.5 px-3 w-12 font-medium">#</th>
                      <th className="py-2.5 px-3 font-medium">Supplier</th>
                      <th className="py-2.5 px-3 text-right font-medium">Bills</th>
                      <th className="py-2.5 px-3 min-w-[180px] font-medium">Purchase value</th>
                      <th className="py-2.5 px-3 text-right font-medium">GST</th>
                      <th className="py-2.5 px-3 text-right font-medium">Balance owed</th>
                      <th className="py-2.5 px-3 text-right font-medium">Last bill</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-base-200/70">
                    {topSuppliers.map((sup) => {
                      const pct = Math.min(
                        100,
                        Math.round((Number(sup.total_purchase_value || 0) / maxPurchaseValue) * 100)
                      );
                      return (
                        <tr
                          key={sup.supplier_id}
                          onClick={() => navigate(`/suppliers/${sup.supplier_id}`)}
                          className="hover:bg-base-200/35 cursor-pointer transition-colors"
                        >
                          <td className="py-3 px-3 font-mono text-xs text-base-content/50 tabular-nums">
                            {sup.rank}
                          </td>
                          <td className="py-3 px-3">
                            <div className="font-medium text-base-content">{sup.supplier_name}</div>
                            <div className="text-xs text-base-content/50 font-mono mt-0.5">
                              {sup.supplier_code}
                              {sup.phone ? ` · ${sup.phone}` : ""}
                            </div>
                          </td>
                          <td className="py-3 px-3 text-right tabular-nums text-xs text-base-content/75">
                            {sup.invoice_count}
                          </td>
                          <td className="py-3 px-3">
                            <div className="flex items-center justify-between gap-2 text-xs font-semibold tabular-nums">
                              <span>{formatCurrency(sup.total_purchase_value)}</span>
                              <span className="text-base-content/45 font-normal">{pct}%</span>
                            </div>
                            <div className="w-full h-1 rounded-full bg-base-200 mt-1 overflow-hidden">
                              <div
                                className="h-full rounded-full bg-primary/75"
                                style={{ width: `${Math.max(3, pct)}%` }}
                              />
                            </div>
                          </td>
                          <td className="py-3 px-3 text-right text-xs text-base-content/65 tabular-nums">
                            {formatCurrency(sup.total_tax_amount, false)}
                          </td>
                          <td className="py-3 px-3 text-right text-xs font-semibold tabular-nums">
                            <span
                              className={
                                Number(sup.outstanding_balance || 0) > 0
                                  ? "text-rose-600"
                                  : "text-emerald-600"
                              }
                            >
                              {formatCurrency(sup.outstanding_balance)}
                            </span>
                          </td>
                          <td className="py-3 px-3 text-right text-xs text-base-content/60 whitespace-nowrap">
                            {formatDate(sup.last_purchase_date)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {activeTab === "outstanding" && (
          <div className="space-y-4">
            {highestOutstanding && (
              <div className="rounded-lg border border-base-300 bg-base-200/35 px-4 py-3 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <div className="text-[11px] font-medium text-base-content/55">
                    Highest outstanding supplier
                  </div>
                  <div className="text-sm font-semibold text-base-content mt-0.5">
                    {highestOutstanding.supplier_name}{" "}
                    <span className="font-mono text-xs font-normal text-base-content/55">
                      ({highestOutstanding.supplier_code})
                    </span>
                  </div>
                  <div className="text-xs text-base-content/60 tabular-nums mt-0.5">
                    {highestOutstanding.unpaid_invoice_count} unpaid bill(s) ·{" "}
                    <span className="text-rose-600 font-medium">
                      {highestOutstanding.overdue_invoice_count} overdue (
                      {formatCompactCurrency(highestOutstanding.overdue_amount)})
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="text-right tabular-nums">
                    <div className="text-lg font-semibold text-rose-600">
                      {formatCurrency(highestOutstanding.outstanding_balance)}
                    </div>
                    <div className="text-[11px] text-base-content/50">
                      Credit limit {formatCurrency(highestOutstanding.credit_limit, false)}
                    </div>
                  </div>
                  {onPaySupplier && (
                    <Button
                      variant="clip-six"
                      size="xs"
                      icon={Banknote}
                      onClick={() => onPaySupplier(highestOutstanding.supplier_id)}
                    >
                      Pay now
                    </Button>
                  )}
                </div>
              </div>
            )}

            {supplierOutstanding.length === 0 ? (
              <EmptyState message="No suppliers currently have an outstanding payable balance." />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-base-200 bg-base-200/35 text-xs font-medium text-base-content/60">
                      <th className="py-2.5 px-3 font-medium">Supplier</th>
                      <th className="py-2.5 px-3 text-right font-medium">Billed (Cr)</th>
                      <th className="py-2.5 px-3 text-right font-medium">Paid &amp; Returns (Dr)</th>
                      <th className="py-2.5 px-3 text-right font-medium">Open bills</th>
                      <th className="py-2.5 px-3 text-right font-medium">Credit limit</th>
                      <th className="py-2.5 px-3 text-right font-medium">Net payable</th>
                      <th className="py-2.5 px-3 text-right font-medium">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-base-200/70">
                    {supplierOutstanding.map((row) => (
                      <tr key={row.supplier_id} className="hover:bg-base-200/35">
                        <td className="py-3 px-3">
                          <button
                            type="button"
                            onClick={() => navigate(`/suppliers/${row.supplier_id}`)}
                            className="text-left cursor-pointer hover:text-primary transition-colors"
                          >
                            <div className="font-medium text-base-content">{row.supplier_name}</div>
                            <div className="text-xs text-base-content/50 mt-0.5">
                              <span className="font-mono">{row.supplier_code}</span> ·{" "}
                              {row.contact_person || row.phone || "—"} · {row.credit_days}d terms
                            </div>
                          </button>
                        </td>
                        <td className="py-3 px-3 text-right text-xs tabular-nums">
                          {formatCurrency(row.total_credit, false)}
                        </td>
                        <td className="py-3 px-3 text-right text-xs text-emerald-600 tabular-nums">
                          {formatCurrency(row.total_debit, false)}
                        </td>
                        <td className="py-3 px-3 text-right text-xs tabular-nums">
                          <span>{row.unpaid_invoice_count} unpaid</span>
                          {row.overdue_invoice_count > 0 && (
                            <span className="block text-[11px] text-rose-600 font-medium">
                              {row.overdue_invoice_count} overdue
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-3 text-right text-xs text-base-content/60 tabular-nums">
                          {Number(row.credit_limit || 0) > 0
                            ? formatCurrency(row.credit_limit, false)
                            : "None"}
                        </td>
                        <td className="py-3 px-3 text-right text-sm font-semibold text-rose-600 tabular-nums">
                          {formatCurrency(row.outstanding_balance)}
                        </td>
                        <td className="py-3 px-3 text-right">
                          {onPaySupplier && (
                            <Button
                              variant="outline"
                              size="xs"
                              onClick={() => onPaySupplier(row.supplier_id)}
                            >
                              Pay
                            </Button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {activeTab === "advances" && (
          <div className="space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <MiniStat
                label="Unallocated payments"
                value={formatCurrency(advancesSummary.unallocated_payments_total || 0)}
                sub={`${advancesSummary.unallocated_vouchers_count || 0} open vouchers`}
                tone="text-amber-600"
              />
              <MiniStat
                label="Net advance suppliers"
                value={formatCurrency(advancesSummary.net_advance_suppliers_total || 0)}
                sub={`${advancesSummary.suppliers_with_advance_count || 0} vendors with credit`}
              />
              <MiniStat
                label="Vendors w/ unallocated"
                value={String(advancesSummary.suppliers_with_unallocated_count || 0)}
                sub="Pending bill adjustment"
              />
              <MiniStat
                label="Advance ledger accounts"
                value={String(advanceBalanceSuppliers.length)}
                sub="Net debit supplier accounts"
              />
            </div>

            <div>
              <h4 className="text-xs font-medium text-base-content/60 mb-2">
                Unallocated supplier payment vouchers
              </h4>
              {advancePayments.length === 0 ? (
                <EmptyState message="All posted supplier payments are allocated to invoices." />
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-sm">
                    <thead>
                      <tr className="border-b border-base-200 bg-base-200/35 text-xs font-medium text-base-content/60">
                        <th className="py-2.5 px-3 font-medium">Payment #</th>
                        <th className="py-2.5 px-3 font-medium">Date</th>
                        <th className="py-2.5 px-3 font-medium">Supplier</th>
                        <th className="py-2.5 px-3 font-medium">Method</th>
                        <th className="py-2.5 px-3 text-right font-medium">Paid</th>
                        <th className="py-2.5 px-3 text-right font-medium">Allocated</th>
                        <th className="py-2.5 px-3 text-right font-medium">Unallocated</th>
                        <th className="py-2.5 px-3 text-right font-medium">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-base-200/70">
                      {advancePayments.map((pay) => (
                        <tr key={pay.id} className="hover:bg-base-200/35">
                          <td className="py-3 px-3 font-mono text-xs text-base-content/80">
                            {pay.payment_number}
                          </td>
                          <td className="py-3 px-3 text-xs whitespace-nowrap">
                            {formatDate(pay.payment_date)}
                          </td>
                          <td className="py-3 px-3">
                            <div className="font-medium text-xs">{pay.supplier_name}</div>
                            <div className="text-[11px] font-mono text-base-content/50">
                              {pay.supplier_code}
                            </div>
                          </td>
                          <td className="py-3 px-3 text-xs text-base-content/75">
                            {PAYMENT_METHOD_LABELS[pay.payment_method] || pay.payment_method}
                          </td>
                          <td className="py-3 px-3 text-right text-xs tabular-nums">
                            {formatCurrency(pay.amount)}
                          </td>
                          <td className="py-3 px-3 text-right text-xs text-base-content/60 tabular-nums">
                            {formatCurrency(pay.allocated_amount)}
                          </td>
                          <td className="py-3 px-3 text-right text-xs font-semibold text-amber-600 tabular-nums">
                            {formatCurrency(pay.unallocated_amount)}
                          </td>
                          <td className="py-3 px-3 text-right">
                            {onAllocatePayment && (
                              <Button
                                variant="outline"
                                size="xs"
                                icon={GitMerge}
                                onClick={() => onAllocatePayment(pay)}
                              >
                                Allocate
                              </Button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {advanceBalanceSuppliers.length > 0 && (
              <div>
                <h4 className="text-xs font-medium text-base-content/60 mb-2">
                  Suppliers with net advance credit
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {advanceBalanceSuppliers.map((sup) => (
                    <button
                      key={sup.supplier_id}
                      type="button"
                      onClick={() => navigate(`/suppliers/${sup.supplier_id}`)}
                      className="text-left rounded-lg border border-base-200 hover:bg-base-200/40 p-3 flex items-center justify-between gap-2 cursor-pointer transition-colors"
                    >
                      <div className="min-w-0">
                        <div className="font-medium text-xs truncate">{sup.supplier_name}</div>
                        <div className="text-[11px] font-mono text-base-content/50 mt-0.5">
                          {sup.supplier_code} · {formatDate(sup.last_transaction_date)}
                        </div>
                      </div>
                      <span className="text-xs font-semibold text-emerald-600 tabular-nums shrink-0">
                        {formatCurrency(sup.advance_balance)} Cr
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {activeTab === "payments" && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <MiniStat
                label="Paid today"
                value={formatCurrency(paymentsSummary.today_paid_amount || 0)}
                sub="Disbursed today"
              />
              <MiniStat
                label="Paid this month"
                value={formatCurrency(paymentsSummary.this_month_paid_amount || 0)}
                sub="Current month total"
              />
              <MiniStat
                label="Total posted payments"
                value={formatCurrency(paymentsSummary.total_paid_amount || 0)}
                sub={`${paymentsSummary.posted_payment_count || 0} vouchers`}
              />
            </div>

            {paymentHistory.length === 0 ? (
              <EmptyState message="No supplier payments recorded in this period." />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-base-200 bg-base-200/35 text-xs font-medium text-base-content/60">
                      <th className="py-2.5 px-3 font-medium">Payment #</th>
                      <th className="py-2.5 px-3 font-medium">Date</th>
                      <th className="py-2.5 px-3 font-medium">Supplier</th>
                      <th className="py-2.5 px-3 font-medium">Method / Ref</th>
                      <th className="py-2.5 px-3 text-right font-medium">Allocated</th>
                      <th className="py-2.5 px-3 text-right font-medium">Amount</th>
                      <th className="py-2.5 px-3 text-right font-medium">Ledger</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-base-200/70">
                    {paymentHistory.map((p) => (
                      <tr key={p.id} className="hover:bg-base-200/35">
                        <td className="py-3 px-3 font-mono text-xs text-base-content/80">
                          {p.payment_number}
                          {p.status === "draft" && (
                            <span className="ml-1.5 text-[11px] font-sans text-base-content/50">
                              (Draft)
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-3 text-xs whitespace-nowrap">
                          {formatDate(p.payment_date)}
                        </td>
                        <td className="py-3 px-3">
                          <div className="font-medium text-xs">{p.supplier_name}</div>
                          <div className="text-[11px] font-mono text-base-content/50">
                            {p.supplier_code} · {p.branch_name}
                          </div>
                        </td>
                        <td className="py-3 px-3 text-xs">
                          <div className="text-base-content/80">
                            {PAYMENT_METHOD_LABELS[p.payment_method] || p.payment_method}
                          </div>
                          {p.reference_number && (
                            <div className="text-[11px] font-mono text-base-content/50 mt-0.5">
                              {p.reference_number}
                            </div>
                          )}
                        </td>
                        <td className="py-3 px-3 text-right text-xs tabular-nums">
                          <span>{formatCurrency(p.allocated_amount, false)}</span>
                          {Number(p.unallocated_amount || 0) > 0 && (
                            <div className="text-[11px] text-amber-600">
                              +{formatCurrency(p.unallocated_amount, false)} adv
                            </div>
                          )}
                        </td>
                        <td className="py-3 px-3 text-right text-xs font-semibold text-emerald-600 tabular-nums">
                          {formatCurrency(p.amount)}
                        </td>
                        <td className="py-3 px-3 text-right">
                          <button
                            type="button"
                            onClick={() => navigate(`/suppliers/${p.supplier_id}`)}
                            className="p-1.5 rounded-lg hover:bg-base-200 text-base-content/55 cursor-pointer"
                            title="Open supplier ledger"
                          >
                            <ArrowUpRight className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {activeTab === "returns" && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <MiniStat
                label="Total returned"
                value={formatCurrency(returnsSummary.total_returned_amount || 0)}
                sub={`${returnsSummary.total_returns_count || 0} notes · ${formatQty(
                  returnsSummary.total_returned_qty || 0
                )} qty`}
                tone="text-rose-600"
              />
              <MiniStat
                label="Credit notes"
                value={formatCurrency(returnsSummary.supplier_credit_amount || 0)}
                sub="Adjusted in payables"
              />
              <MiniStat
                label="Refunds"
                value={formatCurrency(returnsSummary.refund_amount || 0)}
                sub="Cash / bank recovered"
              />
              <MiniStat
                label="Replacements"
                value={formatCurrency(returnsSummary.replacement_amount || 0)}
                sub="Stock replaced"
              />
            </div>

            {supplierReturns.length === 0 ? (
              <EmptyState message="No posted supplier purchase returns found in this period." />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-base-200 bg-base-200/35 text-xs font-medium text-base-content/60">
                      <th className="py-2.5 px-3 font-medium">Supplier</th>
                      <th className="py-2.5 px-3 text-right font-medium">Notes</th>
                      <th className="py-2.5 px-3 text-right font-medium">Qty</th>
                      <th className="py-2.5 px-3 text-right font-medium">Credit note</th>
                      <th className="py-2.5 px-3 text-right font-medium">Refund</th>
                      <th className="py-2.5 px-3 text-right font-medium">Replacement</th>
                      <th className="py-2.5 px-3 text-right font-medium">Return value</th>
                      <th className="py-2.5 px-3 text-right font-medium">Last return</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-base-200/70">
                    {supplierReturns.map((r) => (
                      <tr
                        key={r.supplier_id}
                        onClick={() => navigate(`/suppliers/${r.supplier_id}`)}
                        className="hover:bg-base-200/35 cursor-pointer"
                      >
                        <td className="py-3 px-3">
                          <div className="font-medium text-xs">{r.supplier_name}</div>
                          <div className="text-[11px] font-mono text-base-content/50">
                            {r.supplier_code}
                          </div>
                        </td>
                        <td className="py-3 px-3 text-right text-xs tabular-nums">
                          {r.return_count}
                        </td>
                        <td className="py-3 px-3 text-right text-xs tabular-nums">
                          {formatQty(r.returned_qty)}
                        </td>
                        <td className="py-3 px-3 text-right text-xs text-base-content/75 tabular-nums">
                          {formatCurrency(r.supplier_credit_amount, false)}
                        </td>
                        <td className="py-3 px-3 text-right text-xs text-base-content/75 tabular-nums">
                          {formatCurrency(r.refund_amount, false)}
                        </td>
                        <td className="py-3 px-3 text-right text-xs text-base-content/75 tabular-nums">
                          {formatCurrency(r.replacement_amount, false)}
                        </td>
                        <td className="py-3 px-3 text-right text-xs font-semibold text-rose-600 tabular-nums">
                          {formatCurrency(r.total_return_amount)}
                        </td>
                        <td className="py-3 px-3 text-right text-xs text-base-content/60 whitespace-nowrap">
                          {formatDate(r.last_return_date)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </AnimatedTabContent>
    </div>
  );
}

function MiniStat({ label, value, sub, tone = "text-base-content" }) {
  return (
    <div className="rounded-lg border border-base-200 bg-base-200/30 px-3.5 py-2.5">
      <div className="text-xs font-medium text-base-content/55">{label}</div>
      <div className={`text-lg font-semibold tabular-nums mt-0.5 ${tone}`}>{value}</div>
      {sub && <div className="text-[11px] text-base-content/50 mt-0.5 truncate">{sub}</div>}
    </div>
  );
}

function EmptyState({ message }) {
  return (
    <div className="py-10 text-center text-xs text-base-content/55 border border-dashed border-base-300 rounded-lg">
      {message}
    </div>
  );
}
