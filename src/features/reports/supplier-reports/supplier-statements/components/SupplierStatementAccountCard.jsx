import { FileText } from "lucide-react";
import SupplierStatementBanner from "../../components/SupplierStatementBanner.jsx";

/**
 * Supplier account banner with directory ledger guidance when no single vendor is selected.
 */
export default function SupplierStatementAccountCard({ supplier, summary = {} }) {
  if (supplier) {
    return <SupplierStatementBanner supplier={supplier} summary={summary} />;
  }

  return (
    <div className="rounded-3xl border border-dashed border-base-300 bg-base-100/70 px-5 py-3.5 flex items-center gap-3 text-xs text-base-content/70">
      <span className="p-2 rounded-xl bg-amber-500/12 text-amber-600 shrink-0">
        <FileText className="w-4 h-4" />
      </span>
      <p>
        Showing consolidated supplier ledger postings. Choose a specific <strong>Supplier</strong> above
        for an opening-to-closing payable balance statement.
      </p>
    </div>
  );
}
