import { useState, useMemo } from "react";
import { useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import {
  TrendingUp,
  Receipt,
  Plus,
  RefreshCw,
  PauseCircle,
  Wallet,
  RotateCcw,
  Monitor,
  CreditCard,
  Repeat,
} from "lucide-react";
import PageHeader from "../../../common/components/PageHeader.jsx";
import { Button } from "../../../common/components/ui/buttons/index.js";
import { usePosRegisterStats } from "../hooks/usePosRegisters.js";
import { useSaleStats } from "../hooks/useSales.js";
import SalesOperationsLedger from "../components/dashboard/SalesOperationsLedger.jsx";
import {
  SALE_STATUSES,
  extractEntity,
  formatCompactCurrency,
} from "../utils/posHelper.js";
import { ROUTES } from "../../../constants/routes.js";

const MODE_HEADER = {
  dashboard: {
    title: "POS & Sales Operations",
    subtitle: "Monitor counter revenue, cash collections, customer dues, held carts & billing history",
  },
  all: {
    title: "Sales Bills & Tax Invoices",
    subtitle: "Inspect POS receipts & GST invoices, print customer copies, collect dues or trigger returns",
  },
  hold: {
    title: "Held POS Bills Queue",
    subtitle: "Parked customer carts ready to resume back into the billing counter or post immediately",
  },
  draft: {
    title: "Draft Bills & Estimates",
    subtitle: "Unposted draft quotations and pending counter bills before inventory deduction",
  },
  payments: {
    title: "Sales Due & Collection Desk",
    subtitle: "Collect balance payments via Cash, UPI, Card or Bank Transfer against customer invoices",
  },
  cancelled: {
    title: "Cancelled Sales Ledger",
    subtitle: "Voided POS bills & invoices with stock reversal and audit reasons",
  },
};

export default function POSSalesPage({ presetMode = "dashboard" }) {
  const navigate = useNavigate();
  const user = useSelector((state) => state.auth?.user);
  const userCompanyId = user?.companyId || user?.company_id || "";
  const [statusFilter, setStatusFilter] = useState(
    presetMode === "hold"
      ? SALE_STATUSES.HELD
      : presetMode === "draft"
      ? SALE_STATUSES.DRAFT
      : presetMode === "cancelled"
      ? SALE_STATUSES.CANCELLED
      : ""
  );

  const headerCfg = MODE_HEADER[presetMode] || MODE_HEADER.all;
  const activeCompanyScope = userCompanyId ? Number(userCompanyId) : undefined;

  const { data: statsResp, isFetching, refetch: refetchStats } = useSaleStats({
    ...(activeCompanyScope ? { company_id: activeCompanyScope } : {}),
  });
  const { data: regStatsResp, refetch: refetchRegStats } = usePosRegisterStats({
    ...(activeCompanyScope ? { company_id: activeCompanyScope } : {}),
  });

  const stats = useMemo(() => extractEntity(statsResp) || {}, [statsResp]);
  const regStats = useMemo(() => extractEntity(regStatsResp) || {}, [regStatsResp]);

  return (
    <div className="space-y-5 pb-10">
      <PageHeader
        title={headerCfg.title}
        subtitle={headerCfg.subtitle}
        actions={
          <div className="flex flex-wrap items-center justify-start xl:justify-end gap-2">
            <Button
              variant="ghost"
              size="sm"
              icon={RefreshCw}
              loading={isFetching}
              onClick={() => {
                refetchStats();
                refetchRegStats();
              }}
            />
            <Button
              variant="outline"
              size="sm"
              icon={Monitor}
              onClick={() => navigate(ROUTES.POS_SESSIONS)}
            >
              Counters &amp; Shifts
            </Button>
            <Button
              variant="outline"
              size="sm"
              icon={CreditCard}
              onClick={() => navigate(ROUTES.POS_PAYMENT_METHODS)}
            >
              Payment Methods
            </Button>
            <Button
              variant="clip-six"
              size="sm"
              icon={Plus}
              onClick={() => navigate(`${ROUTES.BILLING}?view=new`)}
            >
              New POS Sale
            </Button>
          </div>
        }
      />

      {/* Quick Operations Navigation Pills */}
      <div className="flex flex-wrap items-center gap-2">
        {[
          { label: "Sales Dashboard", path: ROUTES.SALES, icon: TrendingUp },
          { label: "Fast POS Counter", path: `${ROUTES.BILLING}?view=new`, icon: Receipt },
          { label: "All Bills", path: `${ROUTES.BILLING}?view=invoices`, key: "all", icon: Receipt },
          {
            label: `Held Queue (${stats.held_count ?? 0})`,
            path: `${ROUTES.BILLING}?view=hold`,
            key: "hold",
            icon: PauseCircle,
          },
          {
            label: `Drafts (${stats.draft_count ?? 0})`,
            path: `${ROUTES.BILLING}?view=quotations`,
            key: "draft",
            icon: Receipt,
          },
          { label: "Due Collection", path: ROUTES.SALES_PAYMENTS, key: "payments", icon: Wallet },
          { label: "Returns", path: ROUTES.SALES_RETURNS, icon: RotateCcw },
          { label: "Exchanges", path: ROUTES.SALES_EXCHANGES, icon: Repeat },
        ].map((chip) => {
          const active = chip.key && chip.key === presetMode;
          const IconComp = chip.icon;
          return (
            <button
              key={chip.path}
              type="button"
              onClick={() => navigate(chip.path)}
              className={`px-3.5 py-2 rounded-2xl text-xs font-bold border flex items-center gap-1.5 cursor-pointer transition-all ${
                active
                  ? "bg-primary text-primary-content border-primary shadow-sm"
                  : "bg-base-100 text-base-content/75 border-base-300 hover:border-indigo-400/60"
              }`}
            >
              <IconComp className="w-3.5 h-3.5" />
              {chip.label}
            </button>
          );
        })}
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="rounded-3xl border border-base-300 bg-base-100 p-4 shadow-sm">
          <span className="text-[11px] font-bold uppercase tracking-wider text-base-content/55">
            Total Billed Volume
          </span>
          <div className="text-2xl font-black text-primary mt-1 tabular-nums">
            {formatCompactCurrency(stats.total_billed_amount ?? 0)}
          </div>
          <span className="text-xs text-base-content/50">
            {stats.posted_count ?? 0} posted • {stats.total_sales ?? 0} total bills
          </span>
        </div>

        <div className="rounded-3xl border border-base-300 bg-base-100 p-4 shadow-sm">
          <span className="text-[11px] font-bold uppercase tracking-wider text-base-content/55">
            Collected Amount
          </span>
          <div className="text-2xl font-black text-emerald-600 mt-1 tabular-nums">
            {formatCompactCurrency(stats.total_collected_amount ?? 0)}
          </div>
          <span className="text-xs text-base-content/50">Received across all tenders</span>
        </div>

        <div className="rounded-3xl border border-base-300 bg-base-100 p-4 shadow-sm">
          <span className="text-[11px] font-bold uppercase tracking-wider text-base-content/55">
            Customer Balance Due
          </span>
          <div className="text-2xl font-black text-rose-600 mt-1 tabular-nums">
            {formatCompactCurrency(stats.total_due_amount ?? 0)}
          </div>
          <span className="text-xs text-base-content/50">Pending credit receivables</span>
        </div>

        <div className="rounded-3xl border border-base-300 bg-base-100 p-4 shadow-sm">
          <span className="text-[11px] font-bold uppercase tracking-wider text-base-content/55">
            Counters &amp; Held Carts
          </span>
          <div className="text-2xl font-black text-indigo-600 mt-1 tabular-nums">
            {regStats.open_sessions_count ?? 0} Open / {stats.held_count ?? 0} Held
          </div>
          <span className="text-xs text-base-content/50">
            {stats.partially_returned_count ?? 0} partial ret • {stats.returned_count ?? 0} returned
          </span>
        </div>
      </div>

      <SalesOperationsLedger
        title={headerCfg.title}
        subtitle={headerCfg.subtitle}
        controlledStatusFilter={statusFilter}
        onControlledStatusChange={setStatusFilter}
        defaultOnlyDue={presetMode === "payments"}
        onMutated={refetchStats}
      />
    </div>
  );
}
