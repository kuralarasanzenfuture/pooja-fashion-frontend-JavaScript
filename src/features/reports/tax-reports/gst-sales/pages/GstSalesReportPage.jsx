import ReportPageShell from "../../../shared/components/ReportPageShell.jsx";
import ReportSummaryStrip from "../../../shared/components/ReportSummaryStrip.jsx";
import ReportDataTable from "../../../shared/components/ReportDataTable.jsx";
import { useReportWorkspace } from "../../../shared/hooks/useReportWorkspace.js";
import OutwardTaxSplitBar from "../components/OutwardTaxSplitBar.jsx";
import {
  buildGstSalesSummaryCards,
  GST_SALES_COLUMNS,
  GST_SALES_FILTER_META,
} from "../services/gstSalesService.js";

/**
 * Standalone GSTR-1 GST Sales Register page (/reports/tax/gst-sales).
 */
export default function GstSalesReportPage() {
  const workspace = useReportWorkspace({
    endpoint: "tax/gst-sales",
    filterMeta: GST_SALES_FILTER_META,
  });

  const { summary, rows, meta, isFetching, setPage, setLimit } = workspace;

  return (
    <ReportPageShell
      categoryId="tax"
      reportId="gst-sales"
      title="GSTR-1 GST Sales Register"
      subtitle="B2B (GSTIN) and B2C customer tax invoices with CGST, SGST, IGST & CESS split"
      csvFilename="tax-gst-sales"
      exportColumns={GST_SALES_COLUMNS}
      filterMeta={GST_SALES_FILTER_META}
      workspace={workspace}
    >
      <ReportSummaryStrip cards={buildGstSalesSummaryCards(summary)} />

      <OutwardTaxSplitBar summary={summary} />

      <ReportDataTable
        title="Outward GST Invoices"
        rows={rows}
        columns={GST_SALES_COLUMNS}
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
