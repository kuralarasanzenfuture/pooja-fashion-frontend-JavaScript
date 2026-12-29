import ReportPageShell from "../../../shared/components/ReportPageShell.jsx";
import ReportSummaryStrip from "../../../shared/components/ReportSummaryStrip.jsx";
import ReportDataTable from "../../../shared/components/ReportDataTable.jsx";
import { useReportWorkspace } from "../../../shared/hooks/useReportWorkspace.js";
import SupplierStatementAccountCard from "../components/SupplierStatementAccountCard.jsx";
import {
  buildSupplierStatementSummaryCards,
  getSupplierStatementColumns,
  SUPPLIER_STATEMENTS_FILTER_META,
} from "../services/supplierStatementsService.js";

/**
 * Standalone Supplier Account Statements page (/reports/suppliers/statements).
 */
export default function SupplierStatementsReportPage() {
  const workspace = useReportWorkspace({
    endpoint: "suppliers/statements",
    filterMeta: SUPPLIER_STATEMENTS_FILTER_META,
  });

  const { payload, summary, rows, meta, isFetching, setPage, setLimit } = workspace;
  const columns = getSupplierStatementColumns(payload);

  return (
    <ReportPageShell
      categoryId="suppliers"
      reportId="statements"
      title="Supplier Account Statements"
      subtitle="Select a supplier for opening-to-closing payable statement or browse vendor postings"
      csvFilename="suppliers-statements"
      exportColumns={columns}
      filterMeta={SUPPLIER_STATEMENTS_FILTER_META}
      workspace={workspace}
    >
      <ReportSummaryStrip cards={buildSupplierStatementSummaryCards(summary)} />

      <SupplierStatementAccountCard supplier={payload?.supplier} summary={summary} />

      <ReportDataTable
        title={payload?.supplier ? "Vendor Running Statement" : "Vendor Ledger Postings"}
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
