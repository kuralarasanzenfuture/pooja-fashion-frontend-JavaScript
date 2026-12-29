import ReportPageShell from "../../../shared/components/ReportPageShell.jsx";
import ReportSummaryStrip from "../../../shared/components/ReportSummaryStrip.jsx";
import ReportDataTable from "../../../shared/components/ReportDataTable.jsx";
import { useReportWorkspace } from "../../../shared/hooks/useReportWorkspace.js";
import ReturnSettlementBreakdown from "../components/ReturnSettlementBreakdown.jsx";
import {
  PURCHASE_RETURNS_COLUMNS,
  PURCHASE_RETURNS_FILTER_META,
  buildPurchaseReturnsSummaryCards,
} from "../services/purchaseReturnsService.js";

/**
 * Standalone Purchase Returns & Debit Notes report page (/reports/purchases/returns).
 */
export default function PurchaseReturnsReportPage() {
  const workspace = useReportWorkspace({
    endpoint: "purchases/returns",
    filterMeta: PURCHASE_RETURNS_FILTER_META,
  });

  const { summary, rows, meta, isFetching, setPage, setLimit } = workspace;

  return (
    <ReportPageShell
      categoryId="purchases"
      reportId="returns"
      title="Purchase Returns & Debit Notes"
      subtitle="Supplier return vouchers, credit settlements & GST reversals"
      csvFilename="purchases-returns"
      exportColumns={PURCHASE_RETURNS_COLUMNS}
      filterMeta={PURCHASE_RETURNS_FILTER_META}
      workspace={workspace}
    >
      <ReportSummaryStrip cards={buildPurchaseReturnsSummaryCards(summary)} />

      <ReturnSettlementBreakdown rows={rows} />

      <ReportDataTable
        title="Debit Note & Return Vouchers"
        rows={rows}
        columns={PURCHASE_RETURNS_COLUMNS}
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
