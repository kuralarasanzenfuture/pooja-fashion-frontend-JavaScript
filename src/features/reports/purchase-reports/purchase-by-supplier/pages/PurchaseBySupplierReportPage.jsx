import ReportPageShell from "../../../shared/components/ReportPageShell.jsx";
import ReportSummaryStrip from "../../../shared/components/ReportSummaryStrip.jsx";
import ReportBarVisualizer from "../../../shared/components/ReportBarVisualizer.jsx";
import ReportDataTable from "../../../shared/components/ReportDataTable.jsx";
import { useReportWorkspace } from "../../../shared/hooks/useReportWorkspace.js";
import VendorSpendMixPanel from "../components/VendorSpendMixPanel.jsx";
import {
  PURCHASE_SUPPLIER_COLUMNS,
  PURCHASE_SUPPLIER_FILTER_META,
  buildPurchaseSupplierSummaryCards,
} from "../services/purchaseBySupplierService.js";

/**
 * Standalone Purchase by Supplier report page (/reports/purchases/supplier).
 */
export default function PurchaseBySupplierReportPage() {
  const workspace = useReportWorkspace({
    endpoint: "purchases/supplier",
    filterMeta: PURCHASE_SUPPLIER_FILTER_META,
  });

  const { summary, rows, meta, isFetching, setPage, setLimit } = workspace;

  return (
    <ReportPageShell
      categoryId="purchases"
      reportId="supplier"
      title="Purchase by Supplier"
      subtitle="Vendor-wise procurement spend, GST credits, return notes & payments settled"
      csvFilename="purchases-supplier"
      exportColumns={PURCHASE_SUPPLIER_COLUMNS}
      filterMeta={PURCHASE_SUPPLIER_FILTER_META}
      workspace={workspace}
    >
      <ReportSummaryStrip cards={buildPurchaseSupplierSummaryCards(summary)} />

      <VendorSpendMixPanel rows={rows} />

      {rows.length > 0 && (
        <ReportBarVisualizer
          title="Top Suppliers Spend"
          kind="categorical"
          metricLabel="Net spend"
          rows={rows}
          labelKey="supplier_name"
          valueKey="net_purchases"
        />
      )}

      <ReportDataTable
        title="Supplier Procurement Ranking"
        rows={rows}
        columns={PURCHASE_SUPPLIER_COLUMNS}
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
