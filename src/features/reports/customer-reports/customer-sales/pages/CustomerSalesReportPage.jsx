import ReportPageShell from "../../../shared/components/ReportPageShell.jsx";
import ReportSummaryStrip from "../../../shared/components/ReportSummaryStrip.jsx";
import ReportBarVisualizer from "../../../shared/components/ReportBarVisualizer.jsx";
import ReportDataTable from "../../../shared/components/ReportDataTable.jsx";
import { useReportWorkspace } from "../../../shared/hooks/useReportWorkspace.js";
import TopBuyersSpotlight from "../components/TopBuyersSpotlight.jsx";
import {
  CUSTOMER_SALES_COLUMNS,
  CUSTOMER_SALES_FILTER_META,
  buildCustomerSalesInsight,
  buildCustomerSalesSummaryCards,
} from "../services/customerSalesService.js";

/**
 * Standalone Customer Sales Ranking page (/reports/customers/sales).
 */
export default function CustomerSalesReportPage() {
  const workspace = useReportWorkspace({
    endpoint: "customers/sales",
    filterMeta: CUSTOMER_SALES_FILTER_META,
  });

  const { summary, rows, meta, isFetching, setPage, setLimit } = workspace;

  return (
    <ReportPageShell
      categoryId="customers"
      reportId="sales"
      title="Customer Sales Ranking"
      subtitle="Top buyers by net revenue, bill frequency, average basket size & dues"
      csvFilename="customers-sales"
      exportColumns={CUSTOMER_SALES_COLUMNS}
      filterMeta={CUSTOMER_SALES_FILTER_META}
      workspace={workspace}
    >
      <ReportSummaryStrip
        cards={buildCustomerSalesSummaryCards(summary)}
        insight={buildCustomerSalesInsight(summary)}
      />

      <TopBuyersSpotlight rows={rows} />

      {rows.length > 0 && (
        <ReportBarVisualizer
          title="Top Customers Net Sales"
          kind="categorical"
          metricLabel="Net sales"
          rows={rows}
          labelKey="display_name"
          valueKey="net_sales"
        />
      )}

      <ReportDataTable
        title="Customer Revenue Register"
        rows={rows}
        columns={CUSTOMER_SALES_COLUMNS}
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
