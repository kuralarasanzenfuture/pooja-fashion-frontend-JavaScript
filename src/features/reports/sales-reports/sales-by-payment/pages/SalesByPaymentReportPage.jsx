import ReportPageShell from "../../../shared/components/ReportPageShell.jsx";
import ReportSummaryStrip from "../../../shared/components/ReportSummaryStrip.jsx";
import ReportBarVisualizer from "../../../shared/components/ReportBarVisualizer.jsx";
import ReportDataTable from "../../../shared/components/ReportDataTable.jsx";
import { useReportWorkspace } from "../../../shared/hooks/useReportWorkspace.js";
import TenderSettlementMixPanel from "../components/TenderSettlementMixPanel.jsx";
import {
  PAYMENT_SALES_COLUMNS,
  PAYMENT_SALES_FILTER_META,
  buildPaymentSalesSummaryCards,
} from "../services/salesByPaymentService.js";

/**
 * Standalone Sales by Payment Method report page (/reports/sales/payment).
 */
export default function SalesByPaymentReportPage() {
  const workspace = useReportWorkspace({
    endpoint: "sales/payment",
    filterMeta: PAYMENT_SALES_FILTER_META,
  });

  const { summary, rows, isFetching } = workspace;

  return (
    <ReportPageShell
      categoryId="sales"
      reportId="payment"
      title="Sales by Payment Method"
      subtitle="Tender-wise collections, return refunds & net realized cash/digital receipts"
      csvFilename="sales-by-payment"
      exportColumns={PAYMENT_SALES_COLUMNS}
      filterMeta={PAYMENT_SALES_FILTER_META}
      workspace={workspace}
    >
      <ReportSummaryStrip cards={buildPaymentSalesSummaryCards(summary)} />

      <TenderSettlementMixPanel rows={rows} />

      {rows.length > 0 && (
        <ReportBarVisualizer
          title="Collections by Tender"
          kind="categorical"
          metricLabel="Collected"
          rows={rows}
          labelKey="method_name"
          valueKey="collected_amount"
        />
      )}

      <ReportDataTable
        title="Payment Method Ledger"
        rows={rows}
        columns={PAYMENT_SALES_COLUMNS}
        isFetching={isFetching}
      />
    </ReportPageShell>
  );
}
