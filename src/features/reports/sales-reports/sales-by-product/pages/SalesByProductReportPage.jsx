import ReportPageShell from "../../../shared/components/ReportPageShell.jsx";
import ReportSummaryStrip from "../../../shared/components/ReportSummaryStrip.jsx";
import ReportBarVisualizer from "../../../shared/components/ReportBarVisualizer.jsx";
import ReportDataTable from "../../../shared/components/ReportDataTable.jsx";
import { useReportWorkspace } from "../../../shared/hooks/useReportWorkspace.js";
import ProductMarginSplitCard from "../components/ProductMarginSplitCard.jsx";
import {
  PRODUCT_SALES_COLUMNS,
  PRODUCT_SALES_FILTER_META,
  buildProductSalesInsight,
  buildProductSalesSummaryCards,
} from "../services/salesByProductService.js";

/**
 * Standalone Sales by Product report page (/reports/sales/product).
 */
export default function SalesByProductReportPage() {
  const workspace = useReportWorkspace({
    endpoint: "sales/product",
    filterMeta: PRODUCT_SALES_FILTER_META,
  });

  const { summary, rows, meta, isFetching, setPage, setLimit } = workspace;

  return (
    <ReportPageShell
      categoryId="sales"
      reportId="product"
      title="Sales by Product"
      subtitle="Style-wise units sold, return deductions, COGS & gross profit margin"
      csvFilename="sales-by-product"
      exportColumns={PRODUCT_SALES_COLUMNS}
      filterMeta={PRODUCT_SALES_FILTER_META}
      workspace={workspace}
    >
      <ReportSummaryStrip
        cards={buildProductSalesSummaryCards(summary)}
        insight={buildProductSalesInsight(summary)}
      />

      <ProductMarginSplitCard rows={rows} />

      {rows.length > 0 && (
        <ReportBarVisualizer
          title="Top Products Revenue"
          kind="categorical"
          metricLabel="Revenue"
          rows={rows}
          labelKey="product_name"
          valueKey="total_sales"
        />
      )}

      <ReportDataTable
        title="Product Sales Ranking"
        rows={rows}
        columns={PRODUCT_SALES_COLUMNS}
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
