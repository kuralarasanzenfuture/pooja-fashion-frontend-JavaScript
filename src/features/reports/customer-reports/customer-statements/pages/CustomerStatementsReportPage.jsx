import ReportPageShell from "../../../shared/components/ReportPageShell.jsx";
import ReportSummaryStrip from "../../../shared/components/ReportSummaryStrip.jsx";
import ReportDataTable from "../../../shared/components/ReportDataTable.jsx";
import { useReportWorkspace } from "../../../shared/hooks/useReportWorkspace.js";
import CustomerStatementAccountCard from "../components/CustomerStatementAccountCard.jsx";
import {
  buildCustomerStatementSummaryCards,
  CUSTOMER_STATEMENTS_FILTER_META,
  getCustomerStatementColumns,
} from "../services/customerStatementsService.js";

/**
 * Standalone Customer Ledger Statements page (/reports/customers/statements).
 */
export default function CustomerStatementsReportPage() {
  const workspace = useReportWorkspace({
    endpoint: "customers/statements",
    filterMeta: CUSTOMER_STATEMENTS_FILTER_META,
  });

  const { payload, summary, rows, meta, isFetching, setPage, setLimit } = workspace;
  const columns = getCustomerStatementColumns(payload);

  return (
    <ReportPageShell
      categoryId="customers"
      reportId="statements"
      title="Customer Ledger Statements"
      subtitle="Pick a customer for opening-to-closing running statement or browse directory ledger"
      csvFilename="customers-statements"
      exportColumns={columns}
      filterMeta={CUSTOMER_STATEMENTS_FILTER_META}
      workspace={workspace}
    >
      <ReportSummaryStrip cards={buildCustomerStatementSummaryCards(summary)} />

      <CustomerStatementAccountCard customer={payload?.customer} summary={summary} />

      <ReportDataTable
        title={payload?.customer ? "Customer Running Statement" : "Directory Ledger Postings"}
        rows={rows}
        columns={columns}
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
