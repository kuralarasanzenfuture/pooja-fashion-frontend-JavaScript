import ReportPageShell from "../../../shared/components/ReportPageShell.jsx";
import ReportSummaryStrip from "../../../shared/components/ReportSummaryStrip.jsx";
import ReportDataTable from "../../../shared/components/ReportDataTable.jsx";
import { useReportWorkspace } from "../../../shared/hooks/useReportWorkspace.js";
import GstLiabilitySummaryPanel from "../components/GstLiabilitySummaryPanel.jsx";
import {
  buildTaxSummaryCards,
  buildTaxSummaryInsight,
  TAX_SUMMARY_COLUMNS,
  TAX_SUMMARY_FILTER_META,
} from "../services/taxSummaryService.js";

/**
 * Standalone GST Tax Summary page (/reports/tax/summary).
 */
export default function TaxSummaryReportPage() {
  const workspace = useReportWorkspace({
    endpoint: "tax/summary",
    itemsKey: "slabs",
    filterMeta: TAX_SUMMARY_FILTER_META,
  });

  const { summary, rows, isFetching } = workspace;

  return (
    <ReportPageShell
      categoryId="tax"
      reportId="summary"
      title="GST Tax Summary (Output vs ITC)"
      subtitle="Net GST output tax vs input tax credit, return adjustments & net payable position"
      csvFilename="tax-summary"
      exportColumns={TAX_SUMMARY_COLUMNS}
      filterMeta={TAX_SUMMARY_FILTER_META}
      workspace={workspace}
    >
      <ReportSummaryStrip
        cards={buildTaxSummaryCards(summary)}
        insight={buildTaxSummaryInsight(summary)}
      />

      <GstLiabilitySummaryPanel summary={summary} />

      <ReportDataTable
        title="GST Slab Summary"
        rows={rows}
        columns={TAX_SUMMARY_COLUMNS}
        isFetching={isFetching}
      />
    </ReportPageShell>
  );
}
