import ReportPageShell from "../../../shared/components/ReportPageShell.jsx";
import ReportSummaryStrip from "../../../shared/components/ReportSummaryStrip.jsx";
import ReportDataTable from "../../../shared/components/ReportDataTable.jsx";
import { useReportWorkspace } from "../../../shared/hooks/useReportWorkspace.js";
import ReceivablesRiskPanel from "../components/ReceivablesRiskPanel.jsx";
import {
  CUSTOMER_DUE_COLUMNS,
  CUSTOMER_DUE_FILTER_META,
  buildCustomerDueSummaryCards,
} from "../services/customerDueService.js";

/**
 * Standalone Customer Receivables / Due page (/reports/customers/due).
 */
export default function CustomerDueReportPage() {
  const workspace = useReportWorkspace({
    endpoint: "customers/due",
    filterMeta: CUSTOMER_DUE_FILTER_META,
  });

  const { summary, rows, meta, isFetching, setPage, setLimit } = workspace;

  return (
    <ReportPageShell
      categoryId="customers"
      reportId="due"
      title="Customer Receivables / Due"
      subtitle="Outstanding credit balances, credit limits & over-limit customer accounts"
      csvFilename="customers-due"
      exportColumns={CUSTOMER_DUE_COLUMNS}
      filterMeta={CUSTOMER_DUE_FILTER_META}
      workspace={workspace}
    >
      <ReportSummaryStrip cards={buildCustomerDueSummaryCards(summary)} />

      <ReceivablesRiskPanel rows={rows} summary={summary} />

      <ReportDataTable
        title="Customer Credit Balances"
        rows={rows}
        columns={CUSTOMER_DUE_COLUMNS}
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
