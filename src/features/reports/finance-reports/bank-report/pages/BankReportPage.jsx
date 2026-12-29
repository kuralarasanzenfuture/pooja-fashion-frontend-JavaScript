import ReportPageShell from "../../../shared/components/ReportPageShell.jsx";
import ReportSummaryStrip from "../../../shared/components/ReportSummaryStrip.jsx";
import ReportDataTable from "../../../shared/components/ReportDataTable.jsx";
import { useReportWorkspace } from "../../../shared/hooks/useReportWorkspace.js";
import BankBalancesGrid from "../components/BankBalancesGrid.jsx";
import {
  BANK_REPORT_COLUMNS,
  BANK_REPORT_FILTER_META,
  buildBankSummaryCards,
} from "../services/bankReportService.js";

/**
 * Standalone Bank & Digital Tender Report page (/reports/finance/bank).
 */
export default function BankReportPage() {
  const workspace = useReportWorkspace({
    endpoint: "finance/bank",
    filterMeta: BANK_REPORT_FILTER_META,
  });

  const { payload, summary, rows, meta, isFetching, setPage, setLimit } = workspace;

  return (
    <ReportPageShell
      categoryId="finance"
      reportId="bank"
      title="Bank & Digital Tender Report"
      subtitle="Company bank balances with UPI, Card, NEFT/RTGS & Cheque digital inflows/outflows"
      csvFilename="finance-bank"
      exportColumns={BANK_REPORT_COLUMNS}
      filterMeta={BANK_REPORT_FILTER_META}
      workspace={workspace}
    >
      <ReportSummaryStrip cards={buildBankSummaryCards(summary)} />

      <BankBalancesGrid summary={summary} accounts={payload?.accounts} />

      <ReportDataTable
        title="Digital Tender Ledger"
        rows={rows}
        columns={BANK_REPORT_COLUMNS}
        meta={meta}
        supportsPagination
        isFetching={isFetching}
        onChangePage={setPage}
        onChangeLimit={(n) => {
          setLimit(n);
          setPage(1);
        }}
      />
    </ReportPageShell>
  );
}
