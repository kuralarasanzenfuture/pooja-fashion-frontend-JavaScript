import ReportPageShell from "../../../shared/components/ReportPageShell.jsx";
import ReportSummaryStrip from "../../../shared/components/ReportSummaryStrip.jsx";
import ReportBarVisualizer from "../../../shared/components/ReportBarVisualizer.jsx";
import ReportDataTable from "../../../shared/components/ReportDataTable.jsx";
import { useReportWorkspace } from "../../../shared/hooks/useReportWorkspace.js";
import ProcurementSettlementBar from "../components/ProcurementSettlementBar.jsx";
import {
  PURCHASE_SUMMARY_COLUMNS,
  PURCHASE_SUMMARY_FILTER_META,
  buildPurchaseSummaryCards,
  buildPurchaseSummaryInsight,
} from "../services/purchaseSummaryService.js";

/**
 * Standalone Purchase Summary Register page (/reports/purchases/summary).
 */
export default function PurchaseSummaryReportPage() {
  const workspace = useReportWorkspace({
    endpoint: "purchases/summary",
    filterMeta: PURCHASE_SUMMARY_FILTER_META,
  });

  const { summary, rows, filters, reportResp, meta, isFetching, setPage, setLimit } = workspace;

  return (
    <ReportPageShell
      categoryId="purchases"
      reportId="summary"
      title="Purchase Summary Register"
      subtitle="Procurement overview covering POs, GRNs, supplier invoices, returns & payables"
      csvFilename="purchases-summary"
      exportColumns={PURCHASE_SUMMARY_COLUMNS}
      filterMeta={PURCHASE_SUMMARY_FILTER_META}
      workspace={workspace}
    >
      <ReportSummaryStrip
        cards={buildPurchaseSummaryCards(summary)}
        insight={buildPurchaseSummaryInsight(summary)}
      />

      <ProcurementSettlementBar summary={summary} />

      {(rows.length > 0 || reportResp) && (
        <ReportBarVisualizer
          title="Daily Purchase Billed"
          kind="daily"
          metricLabel="Gross purchase"
          rows={rows}
          labelKey="date"
          valueKey="gross_purchases"
          fromDate={filters.fromDate}
          toDate={filters.toDate}
        />
      )}

      <ReportDataTable
        title="Supplier Invoice Dates"
        rows={rows}
        columns={PURCHASE_SUMMARY_COLUMNS}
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
