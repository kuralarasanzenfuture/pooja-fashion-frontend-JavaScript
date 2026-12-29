import ReportPageShell from "../../../shared/components/ReportPageShell.jsx";
import ReportSummaryStrip from "../../../shared/components/ReportSummaryStrip.jsx";
import ReportBarVisualizer from "../../../shared/components/ReportBarVisualizer.jsx";
import ReportDataTable from "../../../shared/components/ReportDataTable.jsx";
import { useReportWorkspace } from "../../../shared/hooks/useReportWorkspace.js";
import PurchasedStyleCostCards from "../components/PurchasedStyleCostCards.jsx";
import {
  PURCHASE_PRODUCT_COLUMNS,
  PURCHASE_PRODUCT_FILTER_META,
  buildPurchaseProductSummaryCards,
} from "../services/purchaseByProductService.js";

/**
 * Standalone Purchase by Product report page (/reports/purchases/product).
 */
export default function PurchaseByProductReportPage() {
  const workspace = useReportWorkspace({
    endpoint: "purchases/product",
    filterMeta: PURCHASE_PRODUCT_FILTER_META,
  });

  const { summary, rows, meta, isFetching, setPage, setLimit } = workspace;

  return (
    <ReportPageShell
      categoryId="purchases"
      reportId="product"
      title="Purchase by Product"
      subtitle="Product procurement quantity, weighted unit cost & inward tax totals"
      csvFilename="purchases-product"
      exportColumns={PURCHASE_PRODUCT_COLUMNS}
      filterMeta={PURCHASE_PRODUCT_FILTER_META}
      workspace={workspace}
    >
      <ReportSummaryStrip cards={buildPurchaseProductSummaryCards(summary)} />

      <PurchasedStyleCostCards rows={rows} />

      {rows.length > 0 && (
        <ReportBarVisualizer
          title="Top Purchased Styles"
          kind="categorical"
          metricLabel="Total spend"
          rows={rows}
          labelKey="product_name"
          valueKey="total_amount"
        />
      )}

      <ReportDataTable
        title="Procured Products List"
        rows={rows}
        columns={PURCHASE_PRODUCT_COLUMNS}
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
