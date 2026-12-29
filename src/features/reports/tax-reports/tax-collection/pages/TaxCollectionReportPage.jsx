import ReportPageShell from "../../../shared/components/ReportPageShell.jsx";
import ReportSummaryStrip from "../../../shared/components/ReportSummaryStrip.jsx";
import ReportBarVisualizer from "../../../shared/components/ReportBarVisualizer.jsx";
import ReportDataTable from "../../../shared/components/ReportDataTable.jsx";
import { useReportWorkspace } from "../../../shared/hooks/useReportWorkspace.js";
import CollectionSlabOverview from "../components/CollectionSlabOverview.jsx";
import {
  buildTaxCollectionSummaryCards,
  TAX_COLLECTION_COLUMNS,
  TAX_COLLECTION_FILTER_META,
} from "../services/taxCollectionService.js";

/**
 * Standalone Tax Collection Timeline & Slabs page (/reports/tax/collection).
 */
export default function TaxCollectionReportPage() {
  const workspace = useReportWorkspace({
    endpoint: "tax/collection",
    itemsKey: "daily_collection",
    filterMeta: TAX_COLLECTION_FILTER_META,
  });

  const { payload, summary, rows, filters, reportResp, meta, isFetching, setPage, setLimit } = workspace;

  return (
    <ReportPageShell
      categoryId="tax"
      reportId="collection"
      title="Tax Collection Timeline & Slabs"
      subtitle="Rate-wise GST slab totals alongside daily net output tax after return reversals"
      csvFilename="tax-collection"
      exportColumns={TAX_COLLECTION_COLUMNS}
      filterMeta={TAX_COLLECTION_FILTER_META}
      workspace={workspace}
    >
      <ReportSummaryStrip cards={buildTaxCollectionSummaryCards(summary)} />

      <CollectionSlabOverview slabs={payload?.slabs} />

      {(rows.length > 0 || reportResp) && (
        <ReportBarVisualizer
          title="Daily Net Output GST"
          kind="daily"
          metricLabel="Net output tax"
          rows={rows}
          labelKey="date"
          valueKey="net_tax_collected"
          fromDate={filters.fromDate}
          toDate={filters.toDate}
        />
      )}

      <ReportDataTable
        title="Daily Tax Collection & Reversals"
        rows={rows}
        columns={TAX_COLLECTION_COLUMNS}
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
