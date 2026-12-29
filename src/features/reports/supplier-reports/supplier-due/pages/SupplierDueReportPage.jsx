import ReportPageShell from "../../../shared/components/ReportPageShell.jsx";
import ReportSummaryStrip from "../../../shared/components/ReportSummaryStrip.jsx";
import ReportDataTable from "../../../shared/components/ReportDataTable.jsx";
import { useReportWorkspace } from "../../../shared/hooks/useReportWorkspace.js";
import PayablesExposurePanel from "../components/PayablesExposurePanel.jsx";
import {
  buildSupplierDueSummaryCards,
  SUPPLIER_DUE_COLUMNS,
  SUPPLIER_DUE_FILTER_META,
} from "../services/supplierDueService.js";

/**
 * Standalone Supplier Payables / Due page (/reports/suppliers/due).
 */
export default function SupplierDueReportPage() {
  const workspace = useReportWorkspace({
    endpoint: "suppliers/due",
    filterMeta: SUPPLIER_DUE_FILTER_META,
  });

  const { summary, rows, meta, isFetching, setPage, setLimit } = workspace;

  return (
    <ReportPageShell
      categoryId="suppliers"
      reportId="due"
      title="Supplier Payables / Due"
      subtitle="Outstanding payable balances, settled amounts & vendor credit limit status"
      csvFilename="suppliers-due"
      exportColumns={SUPPLIER_DUE_COLUMNS}
      filterMeta={SUPPLIER_DUE_FILTER_META}
      workspace={workspace}
    >
      <ReportSummaryStrip cards={buildSupplierDueSummaryCards(summary)} />

      <PayablesExposurePanel rows={rows} summary={summary} />

      <ReportDataTable
        title="Supplier Payable Accounts"
        rows={rows}
        columns={SUPPLIER_DUE_COLUMNS}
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
