import ReportPageShell from "../../../shared/components/ReportPageShell.jsx";
import ReportSummaryStrip from "../../../shared/components/ReportSummaryStrip.jsx";
import ReportBarVisualizer from "../../../shared/components/ReportBarVisualizer.jsx";
import ReportDataTable from "../../../shared/components/ReportDataTable.jsx";
import { useReportWorkspace } from "../../../shared/hooks/useReportWorkspace.js";
import TopVendorsSpotlight from "../components/TopVendorsSpotlight.jsx";
import {
  buildSupplierPurchasesInsight,
  buildSupplierPurchasesSummaryCards,
  SUPPLIER_PURCHASES_COLUMNS,
  SUPPLIER_PURCHASES_FILTER_META,
} from "../services/supplierPurchasesService.js";

/**
 * Standalone Supplier Purchases Volume page (/reports/suppliers/purchases).
 */
export default function SupplierPurchasesReportPage() {
  const workspace = useReportWorkspace({
    endpoint: "suppliers/purchases",
    filterMeta: SUPPLIER_PURCHASES_FILTER_META,
  });

  const { summary, rows, meta, isFetching, setPage, setLimit } = workspace;

  return (
    <ReportPageShell
      categoryId="suppliers"
      reportId="purchases"
      title="Supplier Purchases Volume"
      subtitle="Procurement performance, GST input bills, purchase returns & net vendor spend"
      csvFilename="suppliers-purchases"
      exportColumns={SUPPLIER_PURCHASES_COLUMNS}
      filterMeta={SUPPLIER_PURCHASES_FILTER_META}
      workspace={workspace}
    >
      <ReportSummaryStrip
        cards={buildSupplierPurchasesSummaryCards(summary)}
        insight={buildSupplierPurchasesInsight(summary)}
      />

      <TopVendorsSpotlight rows={rows} />

      {rows.length > 0 && (
        <ReportBarVisualizer
          title="Top Suppliers Purchases"
          kind="categorical"
          metricLabel="Net spend"
          rows={rows}
          labelKey="supplier_name"
          valueKey="net_purchases"
        />
      )}

      <ReportDataTable
        title="Vendor Purchase Breakdown"
        rows={rows}
        columns={SUPPLIER_PURCHASES_COLUMNS}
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
