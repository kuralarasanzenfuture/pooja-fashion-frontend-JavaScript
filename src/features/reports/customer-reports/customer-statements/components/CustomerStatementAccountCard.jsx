import { FileText } from "lucide-react";
import CustomerStatementBanner from "../../components/CustomerStatementBanner.jsx";

/**
 * Customer account header card with opening/closing statement mode hint when viewing all customers.
 */
export default function CustomerStatementAccountCard({ customer, summary = {} }) {
  if (customer) {
    return <CustomerStatementBanner customer={customer} summary={summary} />;
  }

  return (
    <div className="rounded-3xl border border-dashed border-base-300 bg-base-100/70 px-5 py-3.5 flex items-center gap-3 text-xs text-base-content/70">
      <span className="p-2 rounded-xl bg-primary/10 text-primary shrink-0">
        <FileText className="w-4 h-4" />
      </span>
      <p>
        Showing consolidated directory ledger entries. Pick a specific <strong>Customer</strong> above
        to generate an opening-to-closing running balance statement.
      </p>
    </div>
  );
}
