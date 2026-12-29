import TaxPositionPanel from "../../components/TaxPositionPanel.jsx";

/**
 * Output vs ITC net liability overview panel for /reports/tax/summary.
 */
export default function GstLiabilitySummaryPanel({ summary = {} }) {
  return <TaxPositionPanel summary={summary} />;
}
