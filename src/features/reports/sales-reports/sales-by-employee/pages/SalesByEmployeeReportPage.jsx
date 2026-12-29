import ReportPageShell from "../../../shared/components/ReportPageShell.jsx";
import ReportSummaryStrip from "../../../shared/components/ReportSummaryStrip.jsx";
import ReportBarVisualizer from "../../../shared/components/ReportBarVisualizer.jsx";
import ReportDataTable from "../../../shared/components/ReportDataTable.jsx";
import { useReportWorkspace } from "../../../shared/hooks/useReportWorkspace.js";
import CashierPodiumCards from "../components/CashierPodiumCards.jsx";
import {
  EMPLOYEE_SALES_COLUMNS,
  EMPLOYEE_SALES_FILTER_META,
  buildEmployeeSalesSummaryCards,
} from "../services/salesByEmployeeService.js";

/**
 * Standalone Sales by Employee / Cashier report page (/reports/sales/employee).
 */
export default function SalesByEmployeeReportPage() {
  const workspace = useReportWorkspace({
    endpoint: "sales/employee",
    filterMeta: EMPLOYEE_SALES_FILTER_META,
  });

  const { summary, rows, isFetching } = workspace;

  return (
    <ReportPageShell
      categoryId="sales"
      reportId="employee"
      title="Sales by Cashier / Staff"
      subtitle="Staff billing volume, average ticket size & share of store sales"
      csvFilename="sales-by-employee"
      exportColumns={EMPLOYEE_SALES_COLUMNS}
      filterMeta={EMPLOYEE_SALES_FILTER_META}
      workspace={workspace}
    >
      <ReportSummaryStrip cards={buildEmployeeSalesSummaryCards(summary)} />

      <CashierPodiumCards rows={rows} />

      {rows.length > 0 && (
        <ReportBarVisualizer
          title="Cashier Revenue Split"
          kind="categorical"
          metricLabel="Sales"
          rows={rows}
          labelKey="employee_name"
          valueKey="total_sales"
        />
      )}

      <ReportDataTable
        title="Staff Sales Leaderboard"
        rows={rows}
        columns={EMPLOYEE_SALES_COLUMNS}
        isFetching={isFetching}
      />
    </ReportPageShell>
  );
}
