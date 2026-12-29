import ReportPageShell from "../../../shared/components/ReportPageShell.jsx";
import ReportSummaryStrip from "../../../shared/components/ReportSummaryStrip.jsx";
import ReportDataTable from "../../../shared/components/ReportDataTable.jsx";
import { useReportWorkspace } from "../../../shared/hooks/useReportWorkspace.js";
import InputTaxCreditPanel from "../components/InputTaxCreditPanel.jsx";
import {
  buildGstPurchasesSummaryCards,
  GST_PURCHASES_COLUMNS,
  GST_PURCHASES_FILTER_META,
} from "../services/gstPurchasesService.js";

/**
 * Standalone GSTR-2/3B GST Purchases (ITC) page (/reports/tax/gst-purchases).
 */
export default function GstPurchasesReportPage() {
  const workspace = useReportWorkspace({
    endpoint: "tax/gst-purchases",
    filterMeta: GST_PURCHASES_FILTER_META,
  });

  const { summary, rows, meta, isFetching, setPage, setLimit } = workspace;

  return (
    <ReportPageShell
      categoryId="tax"
      reportId="gst-purchases"
      title="GSTR-2/3B GST Purchases (ITC)"
      subtitle="Supplier tax invoices eligible for Input Tax Credit with GSTIN verification"
      csvFilename="tax-gst-purchases"
      exportColumns={GST_PURCHASES_COLUMNS}
      filterMeta={GST_PURCHASES_FILTER_META}
      workspace={workspace}
    >
      <ReportSummaryStrip cards={buildGstPurchasesSummaryCards(summary)} />

      <InputTaxCreditPanel summary={summary} />

      <ReportDataTable
        title="Input Tax Credit Invoices"
        rows={rows}
        columns={GST_PURCHASES_COLUMNS}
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
